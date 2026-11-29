"use strict";
/* Ruso A1 · v2 — núcleo: utilidades, datos, audio, repaso espaciado, cuenta y navegación */
const APP_V = window.APP_V || "2";
const AUDIO_V = "2";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const sample = (a, n) => shuffle(a).slice(0, n);
const uniqBy = (a, f) => { const s = new Set(); return a.filter(x => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
const nowSec = () => Math.floor(Date.now() / 1000);
const ACC = "́";
const stripAcc = s => String(s).normalize("NFD").replace(/́/g, "").normalize("NFC");
const normRu = s => stripAcc(String(s).toLowerCase()).replace(/ё/g, "е").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
const normEs = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¿?¡!().,…;:"'«»]/g, "").replace(/\s+/g, " ").trim();
const plural = (n, one, many) => n === 1 ? one : many;
function lev(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) { const tmp = dp[j]; dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] !== b[j - 1] ? 1 : 0)); prev = tmp; }
  }
  return dp[b.length];
}
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const ICON = {
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>`,
  slow: `<svg viewBox="0 0 24 24"><path d="M4 15c0-4 3.5-7 7.5-7S19 11 19 15H4zm1 1h13l2 2H3z"/></svg>`,
  mic: `<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
};
const playBtn = (attrs, big) => `<button class="play${big ? " big" : ""}" ${attrs} aria-label="Escuchar">${ICON.play}</button>`;

/* ---------------- estado ---------------- */
const S = {
  user: null, data: {}, byKey: {}, lessons: [], lessonById: {}, secLesson: {},
  srs: {}, sessions: [], prefs: null, serverOffset: 0, loaded: false,
};
const DEFAULT_PREFS = { voice: "irina", speed: 1, tr: true, sfx: true, goal: 20, theme: "auto", my: {}, ex: [], oral: {} };
function loadLocalPrefs() {
  const p = Object.assign({}, DEFAULT_PREFS, store.get("prefs2", {}));
  const old = store.get("cfg", null);
  if (old && !store.get("prefs2", null)) { if (old.voice === "dmitri") p.voice = "ruslan"; }
  if (p.voice !== "irina" && p.voice !== "ruslan") p.voice = "irina";
  return p;
}
let _prefsTimer = null;
function savePrefs(sync = true) {
  store.set("prefs2", S.prefs);
  applyTheme();
  if (sync && S.user) {
    clearTimeout(_prefsTimer);
    _prefsTimer = setTimeout(() => api("/api/prefs", { prefs: S.prefs }).catch(() => {}), 600);
  }
}
function applyTheme() {
  const t = S.prefs.theme === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : S.prefs.theme;
  document.documentElement.dataset.theme = t;
  const m = $('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#0b1020" : "#2f55d4";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => S.prefs && applyTheme());

/* ---------------- API ---------------- */
async function api(path, body) {
  const opt = body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const r = await fetch(path, { credentials: "same-origin", ...opt });
  let data = {}; try { data = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error(data.error || "Error de conexión"), { status: r.status });
  return data;
}

/* ---------------- audio ---------------- */
const player = new Audio();
player.preload = "auto";
let _seq = null;
function audioUrl(dir, id) { return `/audio/${S.prefs.voice}/${dir}/${id}.mp3?v=${AUDIO_V}`; }
function play(url, rate, onend) {
  try {
    stopSeq(false);
    player.pause();
    player.src = url;
    player.playbackRate = rate || S.prefs.speed || 1;
    player.preservesPitch = true; player.webkitPreservesPitch = true;
    player.onended = onend || null;
    player.onerror = () => { if (onend) onend(); };
    const p = player.play(); if (p && p.catch) p.catch(() => {});
  } catch (e) { if (onend) onend(); }
}
function stopAudio() { stopSeq(true); try { player.pause(); } catch (e) {} }
function itemClip(it) {
  if (!it) return null;
  if (it.t === "v") return it.a ? ["w", it.id] : null;
  if (it.t === "s") return ["s", it.id];
  if (it.a) return ["x", it.a];
  return null;
}
function say(it, slow) { const c = itemClip(it); if (c) play(audioUrl(c[0], c[1]), slow ? 0.7 : null); }
function sayClip(id, slow, onend) { if (id) play(audioUrl("x", id), slow ? 0.7 : null, onend); }
function playSeq(ids, onStep, onDone, gap = 450) {
  stopAudio();
  const seq = { ids, i: 0, stopped: false };
  _seq = seq;
  const next = () => {
    if (seq.stopped || _seq !== seq) return;
    if (seq.i >= ids.length) { _seq = null; onDone && onDone(); return; }
    onStep && onStep(seq.i);
    const cur = seq.i++;
    try {
      const id = ids[cur]; player.pause(); player.src = Array.isArray(id) ? audioUrl(id[0], id[1]) : audioUrl("x", id); player.playbackRate = S.prefs.speed || 1;
      player.onended = () => setTimeout(next, gap); player.onerror = () => setTimeout(next, 50);
      const p = player.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { next(); }
  };
  next();
  return seq;
}
function stopSeq(notify) { if (_seq) { _seq.stopped = true; _seq = null; } }

/* efectos de sonido (sin archivos) */
let _ac = null;
function sfx(kind) {
  if (!S.prefs || !S.prefs.sfx) return;
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [[660, 0], [880, .09]], bad: [[220, 0], [180, .1]], done: [[523, 0], [659, .1], [784, .2], [1047, .3]] }[kind];
    notes.forEach(([f, d]) => {
      const o = _ac.createOscillator(), g = _ac.createGain(), t = _ac.currentTime + d;
      o.type = kind === "bad" ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === "bad" ? 0.12 : 0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(_ac.destination); o.start(t); o.stop(t + 0.18);
    });
  } catch (e) {}
}
function confetti() {
  const box = document.createElement("div"); box.className = "confetti";
  const colors = ["#2f55d4", "#7c5cff", "#e5484d", "#15a34a", "#f5a524", "#0ea5a4"];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "vw"; c.style.background = pick(colors);
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * .4 + "s";
    c.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(c);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3800);
}

/* ---------------- texto ruso ---------------- */
function ruHTML(st) {
  // resalta la vocal tónica (marcada con ´ o la letra ё)
  const s = String(st || "").normalize("NFD").replace(/ё/g, "ё").replace(/Ё/g, "Ё").replace(/й/g, "й").replace(/Й/g, "Й");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (s[i + 1] === ACC) { out += `<span class="st${c !== c.toLowerCase() ? " up" : ""}">${esc(c)}</span>`; i++; }
    else if (c === "ё" || c === "Ё") out += `<span class="st yo">${c}</span>`;
    else out += esc(c);
  }
  return out;
}
const trHTML = it => S.prefs.tr && it.tr ? `<div class="tr">${esc(it.tr)}</div>` : "";

/* ---------------- repaso espaciado ---------------- */
const INTERVALS = [0, 1, 3, 7, 14, 30, 60];
const MAXBOX = INTERVALS.length - 1;
const srs = k => S.srs[k];
const seen = k => { const r = S.srs[k]; return !!r && r[2] + r[3] > 0; };
const mastered = k => { const r = S.srs[k]; return !!r && r[0] >= 3; };
const isDue = (k, t = nowSec()) => { const r = S.srs[k]; return !!r && r[2] + r[3] > 0 && r[1] <= t; };
function srsApply(k, ok, t = nowSec()) {
  const r = (S.srs[k] || [0, 0, 0, 0]).slice();
  if (ok) {
    r[2]++;
    const early = r[1] && r[0] > 0 && r[1] > t + 12 * 3600;
    if (!early) { r[0] = Math.min(r[0] + 1, MAXBOX); r[1] = t + INTERVALS[r[0]] * 86400; }
  } else { r[3]++; r[0] = 0; r[1] = t; }
  S.srs[k] = r;
}
function dueKeys(filter) {
  const t = nowSec();
  return Object.keys(S.srs).filter(k => isDue(k, t) && itemByKey(k) && (!filter || filter(k))).sort((a, b) => S.srs[a][1] - S.srs[b][1]);
}
function saveLocalProgress() { if (!S.user) { store.set("srs2", S.srs); store.set("sess2", S.sessions.slice(0, 800)); } }

/* ---------------- sesiones, racha y meta ---------------- */
const dayKey = sec => { const d = new Date(sec * 1000); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
function todayCount() { const k = dayKey(nowSec()); return S.sessions.filter(s => dayKey(s[0]) === k).reduce((a, s) => a + s[2], 0); }
function streak() {
  const days = new Set(S.sessions.map(s => dayKey(s[0])));
  let n = 0; const d = new Date();
  if (!days.has(dayKey(d.getTime() / 1000))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d.getTime() / 1000))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function lastDays(n) {
  const out = []; const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d); x.setDate(d.getDate() - i); const k = dayKey(x.getTime() / 1000);
    out.push({ d: x, n: S.sessions.filter(s => dayKey(s[0]) === k).reduce((a, s) => a + s[2], 0) });
  }
  return out;
}
async function saveResults(results, mode) {
  if (!results.length) return { ok: true };
  const t = nowSec();
  const groups = {};
  results.forEach(r => (groups[r.kind] = groups[r.kind] || []).push(r));
  Object.keys(groups).forEach(k => S.sessions.unshift([t, k, groups[k].length, groups[k].filter(x => x.ok).length]));
  if (!S.user) { saveLocalProgress(); return { ok: true, local: true }; }
  try {
    for (const k in groups) {
      const r = await api("/api/session", { kind: k, mode: String(mode || "").slice(0, 16), results: groups[k].map(x => ({ key: x.key, section: x.section, ok: x.ok })) });
      (r.items || []).forEach(([key, box, due, right, wrong]) => { S.srs[key] = [box, due, right, wrong]; });
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
}
async function loadProgress() {
  if (S.user) {
    try {
      const st = await api("/api/stats");
      S.srs = {}; st.items.forEach(([k, b, d, r, w]) => { S.srs[k] = [b, d, r, w]; });
      S.sessions = st.sessions;
    } catch (e) { S.srs = {}; S.sessions = []; }
  } else { S.srs = store.get("srs2", {}); S.sessions = store.get("sess2", []); }
}

/* ---------------- datos ---------------- */
function itemByKey(k) {
  if (S.byKey[k]) return S.byKey[k];
  if (k.startsWith("c:")) return conjItem(k.slice(2, 12), +k.slice(12));
  return null;
}
const PRON = ["я", "ты", "он / она", "мы", "вы", "они"];
const PRON_PAST = ["он", "она", "они"];
function conjItem(vid, p) {
  const v = S.verbById && S.verbById[vid]; if (!v || isNaN(p) || p < 0 || p > 8) return null;
  return { t: "c", id: vid + p, v, p, key: "c:" + vid + p, section: ("Verbos: " + stripAcc(v.inf)).slice(0, 80), lesson: "" };
}
const keyOf = it => it.key || ({ v: "v:", g: "g:", s: "s:" }[it.t] + it.id);
const kindOf = it => ({ v: "vocab", g: "gram", s: "sent", c: "gram" }[it.t]);
function indexData() {
  const D = S.data;
  S.byKey = {}; S.secLesson = {};
  D.vocab.forEach(sec => sec.items.forEach(i => { S.byKey["v:" + i.id] = { t: "v", ...i, section: sec.section, lesson: sec.lesson }; S.secLesson["v|" + sec.section] = sec.lesson; }));
  D.gram.forEach(sec => sec.items.forEach(i => { S.byKey["g:" + i.id] = { t: "g", ...i, section: sec.section, lesson: sec.lesson }; S.secLesson["g|" + sec.section] = sec.lesson; }));
  D.sent.forEach(x => { S.byKey["s:" + x.id] = { t: "s", id: x.id, es: x.es, tpl: x.t, s: x.s, section: "Oraciones", lesson: "" }; });
  S.verbById = {}; D.verbs.forEach(v => S.verbById[v.id] = v);
  S.lessons = []; S.lessonById = {};
  D.lessons.units.forEach(u => u.lessons.forEach(l => { l.unit = u.n; S.lessons.push(l); S.lessonById[l.id] = l; }));
}
const vocabOfLesson = id => S.data.vocab.filter(s => s.lesson === id).flatMap(s => s.items.map(i => S.byKey["v:" + i.id]));
const gramOfLesson = id => S.data.gram.filter(s => s.lesson === id).flatMap(s => s.items.map(i => S.byKey["g:" + i.id]));
const gramOfSection = sec => (S.data.gram.find(s => s.section === sec) || { items: [] }).items.map(i => S.byKey["g:" + i.id]);
function lessonStats(id) {
  const v = vocabOfLesson(id), g = gramOfLesson(id);
  const all = v.concat(g).map(keyOf);
  return { words: v.length, gram: g.length, total: all.length, seen: all.filter(seen).length, mastered: all.filter(mastered).length,
    wSeen: v.filter(i => seen(keyOf(i))).length, wMast: v.filter(i => mastered(keyOf(i))).length, due: all.filter(k => isDue(k)).length };
}
function nextLesson() {
  // primera lección con palabras nuevas (empezando por las últimas que se estudian en clase)
  const order = S.lessons.slice().reverse();
  for (const l of order) { const v = vocabOfLesson(l.id); if (v.some(i => !seen(keyOf(i)))) return l; }
  return S.lessons[S.lessons.length - 1];
}

/* ---------------- UI ---------------- */
function toast(msg, ms = 2600) { const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add("hidden"), ms); }
function modal(html, onOpen) { $("#modalcard").innerHTML = html; $("#modal").classList.remove("hidden"); const f = $("input, textarea", $("#modalcard")); if (f) setTimeout(() => f.focus(), 30); onOpen && onOpen($("#modalcard")); }
function closeModal() { $("#modal").classList.add("hidden"); }
function confirmBox(title, text, okLabel, danger) {
  return new Promise(res => {
    modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="row nowrap mt"><button class="btn line grow" id="cbn">Cancelar</button><button class="btn ${danger ? "danger" : ""} grow" id="cby">${esc(okLabel || "Aceptar")}</button></div>`);
    $("#cbn").onclick = () => { closeModal(); res(false); }; $("#cby").onclick = () => { closeModal(); res(true); };
  });
}
function ringSVG(pct, size = 84, label = "", sub = "") {
  const r = 36, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 84 84"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#2f55d4"/><stop offset="1" stop-color="#7c5cff"/></linearGradient></defs><circle class="bg" cx="42" cy="42" r="${r}"/><circle class="fg" cx="42" cy="42" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg><div class="val">${label}<small>${sub}</small></div></div>`;
}
const pctBar = (p, cls = "") => `<div class="bar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></div>`;
function bindPlays(root = document) {
  $$("[data-clip]", root).forEach(b => b.onclick = e => { e.stopPropagation(); const [d, id] = b.dataset.clip.split(":"); play(audioUrl(d, id), b.dataset.slow ? 0.7 : null); });
}
document.addEventListener("click", e => { if (e.target.id === "modal") closeModal(); const dd = $("#dd"); if (dd && !e.target.closest("#dd")) dd.classList.add("hidden"); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ---------------- cuenta ---------------- */
function renderTop() {
  const box = $("#userbox"); if (!box) return;
  const st = streak();
  const chip = `<span class="streak-chip ${st ? "" : "off"}" title="Racha de días">🔥 ${st}</span>`;
  const gear = `<a class="iconbtn" href="#/ajustes" aria-label="Ajustes">${ICON.gear}</a>`;
  if (!S.user) { box.innerHTML = `${chip}${gear}<button class="btn sm" id="loginbtn">Entrar</button>`; $("#loginbtn").onclick = () => authModal("login"); return; }
  const ini = (S.user.name || S.user.username).trim().slice(0, 1).toUpperCase();
  box.innerHTML = `${chip}<div class="menu"><button class="avatar" id="av" aria-label="Menú de usuario">${esc(ini)}</button>
    <div class="dropdown hidden" id="dd"><div class="small muted" style="padding:8px 12px">${esc(S.user.name)}<br>@${esc(S.user.username)}</div>
    <a href="#/progreso">📈 Mi progreso</a><a href="#/ajustes">⚙️ Ajustes</a><button id="pwbtn">🔑 Cambiar contraseña</button><button id="outbtn">↩️ Cerrar sesión</button></div></div>`;
  $("#av").onclick = e => { e.stopPropagation(); $("#dd").classList.toggle("hidden"); };
  $("#outbtn").onclick = logout;
  $("#pwbtn").onclick = passwordModal;
}
async function logout() {
  try { await api("/api/logout", {}); } catch (e) {}
  S.user = null; S.prefs = loadLocalPrefs(); await loadProgress(); renderTop(); route(); toast("Sesión cerrada");
}
function authModal(which, after) {
  const reg = which === "register";
  modal(`<h2>${reg ? "Crear cuenta" : "Entrar"}</h2><p class="muted small" style="margin-top:-4px">${reg ? "Gratis. Tu progreso y tus textos se guardan en la nube y los ves desde cualquier dispositivo." : "Bienvenido de nuevo."}</p>
  <form id="af">
    ${reg ? `<div class="field"><label for="an">Tu nombre</label><input class="in" id="an" autocomplete="name" maxlength="60" placeholder="Jonathan"></div>` : ""}
    <div class="field"><label for="au">Usuario</label><input class="in" id="au" autocomplete="username" autocapitalize="off" maxlength="32" placeholder="jonathan"></div>
    <div class="field"><label for="ap">Contraseña</label><input class="in" id="ap" type="password" autocomplete="${reg ? "new-password" : "current-password"}" placeholder="${reg ? "Mínimo 8 caracteres" : ""}"></div>
    <div class="err" id="aerr"></div>
    <button class="btn wide" id="asub">${reg ? "Crear cuenta" : "Entrar"}</button>
  </form>
  <p class="small muted center" style="margin:14px 0 0">${reg ? "¿Ya tienes cuenta?" : "¿No tienes cuenta?"} <a href="#" id="aswitch">${reg ? "Entrar" : "Crear una"}</a></p>`);
  $("#aswitch").onclick = e => { e.preventDefault(); authModal(reg ? "login" : "register", after); };
  $("#af").onsubmit = async e => {
    e.preventDefault(); $("#asub").disabled = true; $("#aerr").textContent = "";
    try {
      const body = { username: $("#au").value, password: $("#ap").value }; if (reg) body.name = $("#an").value;
      const r = await api(reg ? "/api/register" : "/api/login", body);
      S.user = r.user; closeModal();
      await afterLogin(reg);
      toast(reg ? `¡Bienvenido, ${S.user.name}!` : `Hola, ${S.user.name}`);
      if (after) after(); else route();
    } catch (err) { $("#aerr").textContent = err.message; $("#asub").disabled = false; }
  };
}
async function afterLogin(isNew) {
  const local = S.prefs;
  try {
    const r = await api("/api/prefs");
    if (r.prefs && Object.keys(r.prefs).length) S.prefs = Object.assign({}, DEFAULT_PREFS, r.prefs);
    else if (isNew || !r.prefs || !Object.keys(r.prefs).length) { S.prefs = Object.assign({}, DEFAULT_PREFS, local); api("/api/prefs", { prefs: S.prefs }).catch(() => {}); }
  } catch (e) {}
  store.set("prefs2", S.prefs); applyTheme();
  // progreso hecho sin cuenta en este dispositivo: se sube a la cuenta si está vacía
  const localSrs = store.get("srs2", {}), ls = store.get("sess2", []);
  const keys = Object.keys(localSrs).filter(k => itemByKey(k));
  if (keys.length) {
    try {
      const items = keys.map(k => { const it = itemByKey(k), r = localSrs[k]; return [k, kindOf(it), it.section, r[0], r[1], r[2], r[3]]; });
      const r = await api("/api/import", { items, sessions: ls.slice(0, 1000) });
      store.del("srs2"); store.del("sess2");
      if (r.imported) toast(`Subimos a tu cuenta tu progreso de este dispositivo (${r.imported}).`, 3500);
    } catch (e) {}
  }
  await loadProgress(); renderTop();
}
function passwordModal() {
  modal(`<h2>Cambiar contraseña</h2><form id="pf"><div class="field"><label>Contraseña actual</label><input class="in" type="password" id="po" autocomplete="current-password"></div>
  <div class="field"><label>Nueva contraseña</label><input class="in" type="password" id="pn" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></div><div class="err" id="perr"></div>
  <button class="btn wide">Guardar</button></form>`);
  $("#pf").onsubmit = async e => { e.preventDefault(); try { await api("/api/password", { old: $("#po").value, new: $("#pn").value }); closeModal(); toast("Contraseña cambiada"); } catch (err) { $("#perr").textContent = err.message; } };
}

/* ---------------- navegación ---------------- */
const view = () => $("#view");
const PAGES = {};
const TAB_OF = { "": "", curso: "curso", leccion: "curso", practicar: "practicar", examen: "practicar", hablar: "hablar", teoria: "teoria" };
function route() {
  if (!S.loaded) return;
  if (typeof R !== "undefined" && R && R.active) {
    R.active = false;
    if (R.results.length && !R.opts.noSrs && !R.opts.onFinish) saveResults(R.results, R.opts.mode);
  }
  document.body.classList.remove("focus");
  stopAudio();
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const r = parts[0] || "";
  const tab = TAB_OF[r] !== undefined ? TAB_OF[r] : "-";
  $$("#nav a, #tabbar a").forEach(a => a.classList.toggle("on", a.dataset.r === tab));
  (PAGES[r] || PAGES[""])(parts.slice(1));
  window.scrollTo(0, 0);
  renderTop();
}
window.addEventListener("hashchange", route);
document.addEventListener("click", e => {
  const a = e.target.closest("a[href^='#/']");
  if (a && a.getAttribute("href") === (location.hash || "#/")) { e.preventDefault(); route(); }
});
const go = h => { if (location.hash === h) route(); else location.hash = h; };

/* ---------------- arranque ---------------- */
async function boot() {
  S.prefs = loadLocalPrefs(); applyTheme();
  view().innerHTML = `<div class="loader">Cargando…</div>`;
  try {
    const get = f => fetch(`/data/${f}?v=${APP_V}`).then(r => { if (!r.ok) throw new Error(f); return f.endsWith(".html") ? r.text() : r.json(); });
    const [vocab, gram, sent, lessons, verbs, speak, texts, alpha, tabla, me] = await Promise.all([
      get("vocab.json"), get("gram.json"), get("sent.json"), get("lessons.json"), get("verbs.json"), get("speak.json"), get("texts.json"), get("alphabet.json"), get("tabla.html"),
      api("/api/me").catch(() => ({ user: null }))]);
    S.data = { vocab, gram, sent, lessons, verbs, speak, texts, alpha, tabla };
    indexData();
    S.user = me.user;
    if (S.user) await afterLogin(false); else await loadProgress();
  } catch (e) {
    view().innerHTML = `<div class="card empty"><div style="font-size:40px">📡</div><h2>No se pudo cargar</h2><p class="muted">Revisa tu conexión y vuelve a intentarlo.</p><button class="btn" onclick="location.reload()">Reintentar</button></div>`;
    return;
  }
  S.loaded = true;
  renderTop(); route();
}
