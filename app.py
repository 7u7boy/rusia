"""Ruso A1 · Práctica — aplicación Flask con cuentas, progreso y repaso espaciado."""
import gzip
import json
import mimetypes
import os
import re
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from flask import Flask, jsonify, make_response, request, send_from_directory, session
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import UniqueConstraint, func, inspect, text
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import safe_join

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def database_url():
    url = os.environ.get("DATABASE_URL", "sqlite:///" + os.path.join(BASE_DIR, "local.db"))
    # Usar siempre el driver psycopg (v3), venga la URL como "postgres://" o "postgresql://"
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            url = "postgresql+psycopg://" + url[len(prefix):]
    return url


app = Flask(__name__, static_folder="static", static_url_path="")
if os.environ.get("DATABASE_URL") and not os.environ.get("SECRET_KEY"):
    raise RuntimeError("Falta la variable SECRET_KEY en producción.")
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY", "dev-solo-local-cambiar"),
    SQLALCHEMY_DATABASE_URI=database_url(),
    SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True},
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SECURE", "1" if os.environ.get("DATABASE_URL") else "0") == "1",
    PERMANENT_SESSION_LIFETIME=timedelta(days=60),
    MAX_CONTENT_LENGTH=512 * 1024,
)
db = SQLAlchemy(app)


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ---------------------------------------------------------------- modelos
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(32), unique=True, nullable=False, index=True)
    name = db.Column(db.String(60), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    prefs = db.Column(db.Text, nullable=True)                # JSON: voz, meta diaria, textos propios…


class ItemStat(db.Model):
    """Resultado acumulado de un usuario en una pregunta o palabra concreta."""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id", ondelete="CASCADE"), nullable=False, index=True)
    key = db.Column(db.String(24), nullable=False)          # p. ej. "v:ab12cd34ef"
    kind = db.Column(db.String(8), nullable=False)          # vocab | gram | sent
    section = db.Column(db.String(80), nullable=False)
    right = db.Column(db.Integer, default=0, nullable=False)
    wrong = db.Column(db.Integer, default=0, nullable=False)
    last_ok = db.Column(db.Boolean, default=False, nullable=False)
    box = db.Column(db.Integer, default=0, nullable=False)  # caja del repaso espaciado (0 = aprendiendo)
    due = db.Column(db.DateTime, nullable=True)             # cuándo toca repasarla
    updated_at = db.Column(db.DateTime, default=now, onupdate=now, nullable=False)
    __table_args__ = (UniqueConstraint("user_id", "key", name="uq_user_key"),)


class StudySession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = db.Column(db.String(8), nullable=False)
    mode = db.Column(db.String(16), nullable=False, default="")
    total = db.Column(db.Integer, nullable=False)
    correct = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=now, nullable=False, index=True)


# Días hasta el próximo repaso según la caja (0 = hoy mismo)
INTERVALS = [0, 1, 3, 7, 14, 30, 60]
MAX_BOX = len(INTERVALS) - 1


def migrate():
    """Crea las tablas y añade columnas nuevas a bases de datos que ya existían."""
    db.create_all()
    insp = inspect(db.engine)
    added_box = False
    with db.engine.begin() as conn:
        cols = {c["name"] for c in insp.get_columns("item_stat")}
        if "box" not in cols:
            conn.execute(text("ALTER TABLE item_stat ADD COLUMN box INTEGER NOT NULL DEFAULT 0"))
            added_box = True
        if "due" not in cols:
            conn.execute(text("ALTER TABLE item_stat ADD COLUMN due TIMESTAMP NULL"))
        ucols = {c["name"] for c in insp.get_columns("user")}
        if "prefs" not in ucols:
            conn.execute(text('ALTER TABLE "user" ADD COLUMN prefs TEXT NULL'))
    if added_box:
        # Repartir lo ya practicado en cajas según el historial
        for s in ItemStat.query.all():
            if s.last_ok and s.right > s.wrong:
                s.box = min(1 + (s.right - s.wrong) // 2, 3)
            else:
                s.box = 0
            s.due = (s.updated_at or now()) + timedelta(days=INTERVALS[s.box])
        db.session.commit()


with app.app_context():
    migrate()


# ---------------------------------------------------------------- utilidades
USERNAME_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,32}$")
KINDS = {"vocab", "gram", "sent"}
_login_attempts = defaultdict(list)  # ip -> [timestamps]
_gz_cache = {}
TEXT_EXT = (".json", ".js", ".css", ".html", ".webmanifest", ".svg")


def too_many_attempts(ip, limit=10, window=600):
    t = time.time()
    _login_attempts[ip] = [x for x in _login_attempts[ip] if t - x < window]
    return len(_login_attempts[ip]) >= limit


def current_user():
    uid = session.get("uid")
    return db.session.get(User, uid) if uid else None


def user_json(u):
    return {"username": u.username, "name": u.name}


def err(msg, code=400):
    return jsonify({"error": msg}), code


def epoch(dt):
    return int(dt.replace(tzinfo=timezone.utc).timestamp()) if dt else 0


@app.before_request
def json_only_for_writes():
    # Las escrituras solo aceptan JSON: un formulario de otro sitio no puede enviarlo sin CORS.
    if request.method == "POST" and request.path.startswith("/api/") and not request.is_json:
        return err("Se esperaba JSON.", 415)


@app.before_request
def gzip_static():
    """Sirve los archivos de texto comprimidos (mucho más rápido en el celular)."""
    if request.method != "GET":
        return None
    path = request.path
    if path == "/":
        path = "/index.html"
    if not path.endswith(TEXT_EXT) or "gzip" not in request.headers.get("Accept-Encoding", ""):
        return None
    fp = safe_join(app.static_folder, path.lstrip("/"))
    if not fp or not os.path.isfile(fp):
        return None
    st = os.stat(fp)
    key = (fp, st.st_mtime_ns, st.st_size)
    data = _gz_cache.get(key)
    if data is None:
        with open(fp, "rb") as f:
            data = gzip.compress(f.read(), 6)
        _gz_cache[key] = data
    resp = make_response(data)
    mt = mimetypes.guess_type(fp)[0] or "application/octet-stream"
    if path.endswith(".webmanifest"):
        mt = "application/manifest+json"
    if mt.startswith("text/") or mt in ("application/javascript", "application/json"):
        mt += "; charset=utf-8"
    resp.headers["Content-Type"] = mt
    resp.headers["Content-Encoding"] = "gzip"
    resp.headers["Vary"] = "Accept-Encoding"
    return resp


@app.after_request
def security_headers(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "same-origin")
    resp.headers.setdefault("X-Frame-Options", "DENY")
    resp.headers.setdefault("Permissions-Policy", "microphone=(self)")
    p = request.path
    if p.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    elif request.args.get("v"):
        resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif p in ("/", "/index.html"):
        resp.headers["Cache-Control"] = "no-cache"
    elif p.startswith(("/audio/", "/data/")):
        resp.headers["Cache-Control"] = "public, max-age=3600"
    return resp


# ---------------------------------------------------------------- páginas
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/health")
def health():
    return {"ok": True}


# ---------------------------------------------------------------- autenticación
@app.post("/api/register")
def register():
    d = request.get_json(silent=True) or {}
    username = (d.get("username") or "").strip().lower()
    name = (d.get("name") or "").strip()[:60]
    password = d.get("password") or ""
    if not USERNAME_RE.match(username):
        return err("El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo.")
    if len(password) < 8:
        return err("La contraseña debe tener al menos 8 caracteres.")
    if not name:
        name = username
    if User.query.filter_by(username=username).first():
        return err("Ese nombre de usuario ya existe.", 409)
    u = User(username=username, name=name, password_hash=generate_password_hash(password))
    db.session.add(u)
    db.session.commit()
    session.clear()
    session.permanent = True
    session["uid"] = u.id
    return jsonify({"user": user_json(u)}), 201


@app.post("/api/login")
def login():
    ip = request.headers.get("X-Forwarded-For", request.remote_addr or "").split(",")[0].strip()
    if too_many_attempts(ip):
        return err("Demasiados intentos. Espera unos minutos.", 429)
    d = request.get_json(silent=True) or {}
    username = (d.get("username") or "").strip().lower()
    u = User.query.filter_by(username=username).first()
    if not u or not check_password_hash(u.password_hash, d.get("password") or ""):
        _login_attempts[ip].append(time.time())
        return err("Usuario o contraseña incorrectos.", 401)
    session.clear()
    session.permanent = True
    session["uid"] = u.id
    return jsonify({"user": user_json(u)})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@app.get("/api/me")
def me():
    u = current_user()
    return jsonify({"user": user_json(u) if u else None})


@app.post("/api/password")
def change_password():
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    d = request.get_json(silent=True) or {}
    if not check_password_hash(u.password_hash, d.get("old") or ""):
        return err("La contraseña actual no es correcta.", 401)
    new = d.get("new") or ""
    if len(new) < 8:
        return err("La nueva contraseña debe tener al menos 8 caracteres.")
    u.password_hash = generate_password_hash(new)
    db.session.commit()
    return jsonify({"ok": True})


# ---------------------------------------------------------------- preferencias
@app.get("/api/prefs")
def get_prefs():
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    try:
        prefs = json.loads(u.prefs) if u.prefs else {}
    except ValueError:
        prefs = {}
    return jsonify({"prefs": prefs})


@app.post("/api/prefs")
def save_prefs():
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    d = request.get_json(silent=True) or {}
    prefs = d.get("prefs")
    if not isinstance(prefs, dict):
        return err("Preferencias no válidas.")
    raw = json.dumps(prefs, ensure_ascii=False)
    if len(raw) > 60000:
        return err("Tus textos guardados son demasiado largos.")
    u.prefs = raw
    db.session.commit()
    return jsonify({"ok": True})


# ---------------------------------------------------------------- progreso
def schedule(s, ok, t):
    """Repaso espaciado tipo Leitner."""
    if ok:
        early = s.due is not None and s.box > 0 and s.due > t + timedelta(hours=12)
        if not early:
            s.box = min(s.box + 1, MAX_BOX)
            s.due = t + timedelta(days=INTERVALS[s.box])
    else:
        s.box = 0
        s.due = t


@app.post("/api/session")
def save_session():
    u = current_user()
    if not u:
        return err("Inicia sesión para guardar tu progreso.", 401)
    d = request.get_json(silent=True) or {}
    kind = d.get("kind")
    results = d.get("results") or []
    if kind not in KINDS or not isinstance(results, list) or not results or len(results) > 1000:
        return err("Datos de sesión no válidos.")
    clean = []
    for r in results:
        if not isinstance(r, dict):
            continue
        key, section, ok = str(r.get("key", ""))[:24], str(r.get("section", ""))[:80], bool(r.get("ok"))
        if key and section:
            clean.append((key, section, ok))
    if not clean:
        return err("Datos de sesión no válidos.")
    existing = {s.key: s for s in ItemStat.query.filter(ItemStat.user_id == u.id, ItemStat.key.in_({c[0] for c in clean}))}
    t = now()
    for key, section, ok in clean:
        s = existing.get(key)
        if not s:
            s = ItemStat(user_id=u.id, key=key, kind=kind, section=section, right=0, wrong=0, box=0, due=None)
            db.session.add(s)
            existing[key] = s
        if ok:
            s.right += 1
        else:
            s.wrong += 1
        s.last_ok = ok
        s.section = section
        schedule(s, ok, t)
        s.updated_at = t
    db.session.add(StudySession(user_id=u.id, kind=kind, mode=str(d.get("mode", ""))[:16],
                                total=len(clean), correct=sum(1 for c in clean if c[2])))
    db.session.commit()
    return jsonify({"ok": True, "items": [[k, existing[k].box, epoch(existing[k].due), existing[k].right, existing[k].wrong]
                                          for k in {c[0] for c in clean}]})


@app.get("/api/stats")
def stats():
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    items = ItemStat.query.filter_by(user_id=u.id).all()
    since = now() - timedelta(days=120)
    sessions = (StudySession.query.filter(StudySession.user_id == u.id, StudySession.created_at >= since)
                .order_by(StudySession.created_at.desc()).limit(1500).all())
    total_sessions = StudySession.query.filter_by(user_id=u.id).count()
    return jsonify({
        "items": [[s.key, s.box, epoch(s.due), s.right, s.wrong] for s in items],
        "sessions": [[epoch(s.created_at), s.kind, s.total, s.correct] for s in sessions],
        "total_sessions": total_sessions,
        "server_time": epoch(now()),
    })


@app.post("/api/import")
def import_progress():
    """Sube el progreso que el usuario hizo sin cuenta (solo si su cuenta aún no tiene progreso)."""
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    if ItemStat.query.filter_by(user_id=u.id).first():
        return jsonify({"ok": True, "imported": 0})
    d = request.get_json(silent=True) or {}
    items, sessions = d.get("items") or [], d.get("sessions") or []
    if not isinstance(items, list) or not isinstance(sessions, list) or len(items) > 5000 or len(sessions) > 1000:
        return err("Datos no válidos.")
    n = 0
    seen_keys = set()
    for it in items:
        try:
            key, kind, section, box, due, right, wrong = it
            key, section = str(key)[:24], str(section)[:80]
            box, due, right, wrong = int(box), int(due), int(right), int(wrong)
        except (TypeError, ValueError):
            continue
        if kind not in KINDS or not key or key in seen_keys or not (0 <= box <= MAX_BOX) or not (0 <= right <= 100000) or not (0 <= wrong <= 100000):
            continue
        seen_keys.add(key)
        due_dt = datetime.fromtimestamp(max(0, min(due, 4102444800)), timezone.utc).replace(tzinfo=None) if due else None
        db.session.add(ItemStat(user_id=u.id, key=key, kind=kind, section=section or "-", right=right, wrong=wrong,
                                last_ok=box > 0, box=box, due=due_dt))
        n += 1
    for se in sessions:
        try:
            at, kind, total, correct = int(se[0]), se[1], int(se[2]), int(se[3])
        except (TypeError, ValueError, IndexError):
            continue
        if kind not in KINDS or not (0 < total <= 1000) or not (0 <= correct <= total):
            continue
        created = datetime.fromtimestamp(max(0, min(at, 4102444800)), timezone.utc).replace(tzinfo=None)
        db.session.add(StudySession(user_id=u.id, kind=kind, mode="import", total=total, correct=correct, created_at=created))
    db.session.commit()
    return jsonify({"ok": True, "imported": n})


@app.post("/api/reset")
def reset_progress():
    u = current_user()
    if not u:
        return err("Inicia sesión.", 401)
    ItemStat.query.filter_by(user_id=u.id).delete()
    StudySession.query.filter_by(user_id=u.id).delete()
    db.session.commit()
    return jsonify({"ok": True})


@app.get("/api/leaderboard")
def leaderboard():
    """Ranking semanal (solo nombre visible y número de respuestas correctas)."""
    week_ago = now() - timedelta(days=7)
    rows = (db.session.query(User.name, func.sum(StudySession.correct).label("pts"))
            .join(StudySession, StudySession.user_id == User.id)
            .filter(StudySession.created_at >= week_ago)
            .group_by(User.id, User.name).order_by(func.sum(StudySession.correct).desc()).limit(10).all())
    return jsonify({"top": [{"name": n, "points": int(p or 0)} for n, p in rows]})


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", 5000)))
