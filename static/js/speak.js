"use strict";
/* Ruso A1 · v2 — hablar: examen oral, monólogos y pronunciación */
PAGES.hablar = ([sub, id]) => {
  if (sub === "oral") return pageOral();
  if (sub === "monologos") return pageMonos();
  if (sub === "monologo") return pageMono(id);
  if (sub === "pronunciar") return pagePron();
  const nq = S.data.speak.oral.length;
  view().innerHTML = `<h1>Hablar</h1><p class="muted">En el examen oral te harán 5 preguntas al azar y tendrás que contar uno de tus monólogos. Aquí lo entrenas.</p>
    <div class="grid g2 mt">
      <a class="card link tile" href="#/hablar/oral"><div class="ic">🗣️</div><b>Preguntas del examen oral</b><span class="small muted">${nq} preguntas con audio y respuesta modelo. Respondes en voz alta y te grabas.</span></a>
      <a class="card link tile" href="#/hablar/monologos"><div class="ic">📜</div><b>Monólogos</b><span class="small muted">Мой день, Моя семья, Моя профессия… Escucha, memoriza con huecos y grábate. Puedes añadir los tuyos.</span></a>
      <a class="card link tile" href="#/hablar/pronunciar"><div class="ic">🎤</div><b>Pronunciación con micrófono</b><span class="small muted">Dices la palabra y el reconocedor de voz te dice si se entiende.</span></a>
      <div class="card link tile" id="shadow"><div class="ic">👂</div><b>Escucha y repite frases</b><span class="small muted">Imita la entonación de frases completas.</span></div>
    </div>
    <div class="card mt"><h3>Consejos para el oral</h3><ul class="small muted" style="margin:0;padding-left:18px">
      <li>Responde con frases completas: «Я из Эквадора», no solo «Эквадор».</li>
      <li>Usa los verbos en la persona correcta: la pregunta con <b>ты</b> se responde con <b>я</b>.</li>
      <li>Si no entiendes, pide: «Повтори́те, пожа́луйста» (repita, por favor).</li>
      <li>Habla despacio y marca bien el acento de cada palabra.</li></ul></div>`;
  $("#shadow").onclick = () => startRun(sample(S.data.sent, 10).map(x => ({ type: "pron", it: S.byKey["s:" + x.id], sent: true })), { mode: "pron", noSrs: true, back: "#/hablar" });
};

/* ---------------- preguntas del oral ---------------- */
function pageOral() {
  const cfg = Object.assign({ units: ["1", "2", "3", "4", "5", "6"], n: 5, hide: false }, store.get("oralcfg", {}));
  const save = () => store.set("oralcfg", cfg);
  const pool = () => S.data.speak.oral.filter(q => cfg.units.includes(q.l[0]));
  const stats = S.prefs.oral || {};
  view().innerHTML = `<button class="back" onclick="go('#/hablar')">← Hablar</button><h1>Preguntas del examen oral</h1>
    <p class="muted">Escuchas la pregunta, respondes en voz alta (si quieres, te grabas) y comparas con una respuesta modelo.</p>
    <div class="label">Unidades</div><div class="chips">${S.data.lessons.units.map(x => x.n).map(u => `<button class="chip ${cfg.units.includes(u) ? "on" : ""}" data-u="${u}">Unidad ${u}</button>`).join("")}</div>
    <div class="label">Número de preguntas</div><div class="chips">${[5, 10, 20].map(n => `<button class="chip ${cfg.n === n ? "on" : ""}" data-n="${n}">${n === 5 ? "5 (como en el examen)" : n}</button>`).join("")}</div>
    <div class="label">Dificultad</div><div class="chips"><button class="chip ${cfg.hide ? "" : "on"}" data-h="0">Ver el texto de la pregunta</button><button class="chip ${cfg.hide ? "on" : ""}" data-h="1">Solo escuchar (más difícil)</button></div>
    <button class="btn wide mt2" id="ogo">Empezar (${Math.min(cfg.n, pool().length)} preguntas)</button>
    <h2 class="mt2">Todas las preguntas</h2>
    <div class="card list">${S.data.speak.oral.map(q => { const s = stats[q.id]; return `<div class="li"><span class="pill gray" style="flex:none">${q.l}</span><div class="grow"><div class="ru">${ruHTML(q.q)}</div><div class="small muted">${esc(q.qes)}</div></div>${s ? `<span class="pill ${s[0] >= s[1] ? "ok" : "bad"}">${s[0]}✓ ${s[1]}✗</span>` : ""}${playBtn(`data-clip="x:${q.qa}"`)}</div>`; }).join("")}</div>`;
  bindPlays(view());
  $$("[data-u]").forEach(b => b.onclick = () => { const s = new Set(cfg.units); s.has(b.dataset.u) ? s.delete(b.dataset.u) : s.add(b.dataset.u); cfg.units = [...s]; save(); pageOral(); });
  $$("[data-n]").forEach(b => b.onclick = () => { cfg.n = +b.dataset.n; save(); pageOral(); });
  $$("[data-h]").forEach(b => b.onclick = () => { cfg.hide = b.dataset.h === "1"; save(); pageOral(); });
  $("#ogo").disabled = !pool().length;
  $("#ogo").onclick = () => oralRun(sample(pool(), cfg.n), { hide: cfg.hide, back: "#/hablar/oral" });
}
function oralRun(qs, opts = {}) {
  const st = { i: 0, res: [], rec: null, url: null };
  document.body.classList.add("focus");
  const draw = () => {
    const q = qs[st.i]; st.url = null;
    view().innerHTML = `<div class="runner"><div class="rtop"><button class="x" id="quit">✕</button><div class="bar"><i style="width:${st.i / qs.length * 100}%"></i></div><b class="small">${st.i + 1}/${qs.length}</b></div>
      <div class="card qcard"><div class="cat">${opts.title || "Pregunta del examen oral"}</div>
        <div class="center">${playBtn(`id="qplay" data-clip="x:${q.qa}"`, true)}</div>
        <div class="prompt" id="qtext">${opts.hide ? `<button class="chip" id="showq">👁️ Mostrar la pregunta</button>` : `<div class="ru-mid">${ruHTML(q.q)}</div><div class="muted small mt">${esc(q.qes)}</div>`}</div>
        <p class="center muted small">Responde en voz alta con una frase completa.</p>
        <div class="center"><button class="btn line sm" id="recb">🎙️ Grabar mi respuesta</button></div><div id="myrec" class="mt"></div>
        <div id="model" class="reveal-box hidden"><div class="label" style="margin-top:0">Respuesta modelo</div><div class="row nowrap" style="justify-content:center"><div class="ru-mid">${ruHTML(q.a)}</div>${playBtn(`data-clip="x:${q.aa}"`)}</div><div class="muted mt">${esc(q.aes)}</div>
          <p class="tiny muted mt">Tu respuesta puede ser distinta: lo importante es que sea una frase completa y correcta.</p></div>
      </div><div class="after" id="after"><button class="btn wide" id="rev">Ver respuesta modelo</button></div></div>`;
    bindPlays(view());
    sayClip(q.qa);
    $("#quit").onclick = () => end();
    if ($("#showq")) $("#showq").onclick = () => { $("#qtext").innerHTML = `<div class="ru-mid">${ruHTML(q.q)}</div><div class="muted small mt">${esc(q.qes)}</div>`; };
    $("#recb").onclick = async () => {
      try {
        if (!st.rec) { stopAudio(); st.rec = await startRecording(); $("#recb").textContent = "⏹️ Parar"; $("#recb").classList.add("danger"); }
        else { const url = await st.rec.stop(); st.rec = null; $("#recb").textContent = "🎙️ Grabar otra vez"; $("#recb").classList.remove("danger"); if (url) $("#myrec").innerHTML = `<audio controls src="${url}" style="width:100%"></audio>`; }
      } catch (e) { st.rec = null; toast(e.message || "No se pudo grabar"); }
    };
    $("#rev").onclick = async () => {
      if (st.rec) { const url = await st.rec.stop(); st.rec = null; if (url) $("#myrec").innerHTML = `<audio controls src="${url}" style="width:100%"></audio>`; $("#recb").textContent = "🎙️ Grabar otra vez"; }
      if ($("#showq")) $("#showq").click();
      $("#model").classList.remove("hidden"); sayClip(q.aa);
      $("#after").innerHTML = `<div class="row nowrap"><button class="btn danger grow" id="bad">✗ Repasar</button><button class="btn ok grow" id="good">✓ Lo dije bien</button></div>`;
      const next = ok => { st.res.push({ q, ok }); const o = S.prefs.oral || (S.prefs.oral = {}); const s = o[q.id] || [0, 0]; s[ok ? 0 : 1]++; o[q.id] = s; sfx(ok ? "ok" : "bad"); st.i++; if (st.i >= qs.length) end(); else draw(); };
      $("#good").onclick = () => next(true); $("#bad").onclick = () => next(false);
    };
  };
  const end = () => {
    stopAudio(); if (st.rec) st.rec.stop(); savePrefs();
    document.body.classList.remove("focus");
    if (opts.onDone) return opts.onDone(st.res);
    const good = st.res.filter(r => r.ok).length;
    view().innerHTML = `<div class="runner"><div class="card result"><div class="cat">Examen oral</div><div class="big" style="margin:10px 0">${good}/${st.res.length}</div><p class="muted">preguntas bien respondidas</p>
      ${st.res.filter(r => !r.ok).map(r => `<div class="xrow"><span class="ru">${ruHTML(r.q.q)}</span><span class="ru">${ruHTML(r.q.a)}</span></div>`).join("")}
      <div class="row nowrap mt2"><button class="btn grow" id="again">Otra ronda</button><button class="btn line grow" id="back">Volver</button></div></div></div>`;
    $("#again").onclick = () => oralRun(sample(qs.concat(S.data.speak.oral), qs.length).filter((x, i, a) => a.indexOf(x) === i).slice(0, qs.length), opts);
    $("#back").onclick = () => go(opts.back || "#/hablar");
    if (good === st.res.length && good >= 5) { confetti(); sfx("done"); }
  };
  draw();
}

/* ---------------- monólogos ---------------- */
const myTexts = () => S.prefs.my || (S.prefs.my = {});
function pageMonos() {
  const my = myTexts();
  view().innerHTML = `<button class="back" onclick="go('#/hablar')">← Hablar</button><h1>Monólogos</h1>
    <p class="muted">En el examen tendrás que contar uno al azar. Estudia los modelos o, mejor, <b>pega tus propios textos</b> y memorízalos con el modo de huecos.</p>
    <div class="sec-h mt2"><h2>Mis textos</h2><button class="btn sm" id="addmy">+ Añadir texto</button></div>
    <div class="grid g2">${Object.keys(my).length ? Object.entries(my).map(([id, m]) => `<a class="card link tile" href="#/hablar/monologo/${esc(id)}"><div class="ic">✍️</div><b class="ru">${esc(m.t || "Mi texto")}</b><span class="small muted">${(m.x || "").split(/\s+/).filter(Boolean).length} palabras</span></a>`).join("") : `<div class="card empty small muted">Aún no tienes textos. Pega aquí tus monólogos («Моя будущая профессия», «Мой день»…) para memorizarlos.</div>`}</div>
    <h2 class="mt2">Modelos con audio</h2>
    <div class="grid g2">${S.data.speak.mono.map(m => `<a class="card link tile" href="#/hablar/monologo/${m.id}"><div class="ic">📜</div><b class="ru">${ruHTML(m.ru)}</b><span class="small muted">${esc(m.es)} · ${m.s.length} frases</span></a>`).join("")}</div>`;
  $("#addmy").onclick = () => editMy(null);
}
function editMy(id) {
  const my = myTexts(); const m = id ? my[id] : { t: "", x: "" };
  modal(`<h2>${id ? "Editar texto" : "Nuevo texto"}</h2><div class="field"><label>Título</label><input class="in" id="mt" maxlength="80" placeholder="Мой день" value="${esc(m.t)}"></div>
    <div class="field"><label>Texto en ruso</label><textarea class="in" id="mx" placeholder="Обычно я встаю в семь часов…">${esc(m.x)}</textarea></div><div class="err" id="merr"></div>
    <div class="row nowrap">${id ? `<button class="btn danger grow" id="mdel">Borrar</button>` : ""}<button class="btn grow" id="msave">Guardar</button></div>
    <p class="tiny muted mt">${S.user ? "Se guarda en tu cuenta." : "Se guarda en este dispositivo. Con cuenta lo tendrías en todos."}</p>`);
  $("#msave").onclick = () => {
    const t = $("#mt").value.trim() || "Mi texto", x = $("#mx").value.trim();
    if (x.split(/\s+/).length < 5) { $("#merr").textContent = "Escribe o pega un texto un poco más largo."; return; }
    if (x.length > 6000) { $("#merr").textContent = "El texto es demasiado largo (máximo 6000 caracteres)."; return; }
    const nid = id || "my" + Date.now().toString(36); my[nid] = { t, x }; savePrefs(); closeModal(); go(`#/hablar/monologo/${nid}`);
  };
  if ($("#mdel")) $("#mdel").onclick = async () => { closeModal(); if (await confirmBox("¿Borrar este texto?", "No se puede deshacer.", "Borrar", true)) { delete my[id]; savePrefs(); go("#/hablar/monologos"); } };
}
function monoData(id) {
  const m = S.data.speak.mono.find(x => x.id === id);
  if (m) return { id, title: m.ru, es: m.es, model: true, s: m.s };
  const my = myTexts()[id]; if (!my) return null;
  const sents = (my.x.match(/[^.!?…]+[.!?…]*/g) || [my.x]).map(s => s.trim()).filter(Boolean);
  return { id, title: my.t, es: "Mi texto", model: false, s: sents.map(s => ({ ru: s, es: "", a: null })) };
}
function seededShuffle(a, seed) { a = a.slice(); let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pageMono(id) {
  const m = monoData(id); if (!m) { go("#/hablar/monologos"); return; }
  const st = { mode: store.get("monoMode", "leer"), level: 1, seed: 7, es: false, rec: null, t0: 0, timer: null };
  const head = `<button class="back" onclick="go('#/hablar/monologos')">← Monólogos</button>
    <div class="row nowrap"><h1 class="grow ru" style="margin:0">${m.model ? ruHTML(m.title) : esc(m.title)}</h1>${m.model ? "" : `<button class="btn line sm" id="edit">Editar</button>`}</div><div class="muted">${esc(m.es)}</div>
    <div class="seg mt" id="mtabs"><button data-m="leer">📖 Leer</button><button data-m="memo">🧠 Memorizar</button><button data-m="rec">🎙️ Grabarme</button></div><div id="mbody" class="mt"></div>`;
  view().innerHTML = head;
  if ($("#edit")) $("#edit").onclick = () => editMy(id);
  const words = () => m.s.map(s => s.ru);
  const drawLeer = () => {
    $("#mbody").innerHTML = `<div class="row">${m.model ? `<button class="btn" id="playall">▶ Escuchar todo</button>` : `<span class="small muted">Tus textos no tienen audio. Puedes leerlos en voz alta y grabarte.</span>`}${m.model ? `<button class="chip ${st.es ? "on" : ""}" id="tes">Traducción</button>` : ""}</div>
      <div class="card mt">${m.s.map((s, i) => `<div class="mono-s" id="ms${i}">${s.a ? playBtn(`data-clip="x:${s.a}"`) : ""}<div class="txt"><span class="ru">${m.model ? ruHTML(s.ru) : esc(s.ru)}</span>${st.es && s.es ? `<span class="es">${esc(s.es)}</span>` : ""}</div></div>`).join("")}</div>`;
    bindPlays($("#mbody"));
    if ($("#tes")) $("#tes").onclick = () => { st.es = !st.es; drawLeer(); };
    if ($("#playall")) $("#playall").onclick = () => {
      const b = $("#playall");
      if (b.dataset.on) { stopAudio(); b.dataset.on = ""; b.textContent = "▶ Escuchar todo"; $$(".mono-s").forEach(x => x.classList.remove("now")); return; }
      b.dataset.on = 1; b.textContent = "⏸ Parar";
      playSeq(m.s.map(s => s.a), i => { $$(".mono-s").forEach(x => x.classList.remove("now")); const el = $("#ms" + i); if (el) { el.classList.add("now"); el.scrollIntoView({ block: "center", behavior: "smooth" }); } },
        () => { b.dataset.on = ""; b.textContent = "▶ Escuchar todo"; $$(".mono-s").forEach(x => x.classList.remove("now")); });
    };
  };
  const drawMemo = () => {
    const LV = [0, .25, .5, .75, 1];
    const toks = []; m.s.forEach((s, si) => stripAcc(s.ru).split(/(\s+)/).forEach(t => toks.push({ t, si })));
    const wordIdx = toks.map((x, i) => /[\p{L}]{2,}/u.test(x.t) ? i : -1).filter(i => i >= 0);
    const hide = new Set(seededShuffle(wordIdx, st.seed).slice(0, Math.round(wordIdx.length * LV[st.level])));
    $("#mbody").innerHTML = `<div class="card"><b>Nivel de dificultad</b><p class="small muted" style="margin:4px 0 10px">Oculta cada vez más palabras. Di el texto en voz alta y toca un hueco para comprobar.</p>
      <div class="chips">${LV.map((v, i) => `<button class="chip ${st.level === i ? "on" : ""}" data-lv="${i}">${i === 0 ? "Todo visible" : i === 4 ? "Todo oculto" : Math.round(v * 100) + "% oculto"}</button>`).join("")}<button class="chip" id="mix">🔀 Otra mezcla</button></div></div>
      <div class="card mt reading" id="memo">${(() => { let html = "", cur = -1; toks.forEach((x, i) => { if (x.si !== cur) { if (cur >= 0) html += "</p>"; html += `<p>`; cur = x.si; } const w = x.t; if (hide.has(i)) { const m2 = w.match(/^([\p{L}\-]+)(.*)$/u); html += m2 ? `<span class="blank" tabindex="0">${esc(m2[1])}</span>${esc(m2[2])}` : esc(w); } else html += esc(w); }); return html + "</p>"; })()}</div>
      <div class="row mt"><button class="btn line sm" id="showall">Mostrar todo</button>${m.model ? `<button class="btn line sm" id="listen">▶ Escuchar el modelo</button>` : ""}</div>`;
    $$("[data-lv]").forEach(b => b.onclick = () => { st.level = +b.dataset.lv; drawMemo(); });
    $("#mix").onclick = () => { st.seed = Math.floor(Math.random() * 10000); drawMemo(); };
    $$("#memo .blank").forEach(b => b.onclick = () => b.classList.add("show"));
    $("#showall").onclick = () => $$("#memo .blank").forEach(b => b.classList.add("show"));
    if ($("#listen")) $("#listen").onclick = () => playSeq(m.s.map(s => s.a));
  };
  const drawRec = () => {
    $("#mbody").innerHTML = `<div class="card center"><p class="muted">Cuenta el monólogo de memoria y grábate. En el examen suele durar 1–2 minutos.</p>
      <div class="timer" id="tm">0:00</div><button class="mic" id="rmic" aria-label="Grabar">${ICON.mic}</button><div id="rout" class="mt"></div>
      <details class="fold" style="text-align:left"><summary>Ver el texto</summary><div class="reading">${m.s.map(s => `<p class="ru">${m.model ? ruHTML(s.ru) : esc(s.ru)}</p>`).join("")}</div></details></div>`;
    $("#rmic").onclick = async () => {
      try {
        if (!st.rec) {
          stopAudio(); st.rec = await startRecording(); st.t0 = Date.now(); $("#rmic").classList.add("live");
          st.timer = setInterval(() => { const s = Math.floor((Date.now() - st.t0) / 1000); if ($("#tm")) $("#tm").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); else clearInterval(st.timer); }, 250);
        } else {
          clearInterval(st.timer); const url = await st.rec.stop(); st.rec = null; $("#rmic").classList.remove("live");
          if (url) $("#rout").innerHTML = `<audio controls src="${url}" style="width:100%"></audio><p class="small muted">Escúchate: ¿marcaste bien los acentos? ¿Hiciste frases completas?</p>`;
        }
      } catch (e) { st.rec = null; clearInterval(st.timer); $("#rmic").classList.remove("live"); toast(e.message || "No se pudo grabar"); }
    };
  };
  const setMode = md => { st.mode = md; store.set("monoMode", md); stopAudio(); if (st.rec) { st.rec.stop(); st.rec = null; } clearInterval(st.timer); $$("#mtabs button").forEach(b => b.classList.toggle("on", b.dataset.m === md)); ({ leer: drawLeer, memo: drawMemo, rec: drawRec }[md])(); };
  $$("#mtabs button").forEach(b => b.onclick = () => setMode(b.dataset.m));
  setMode(st.mode);
}

/* ---------------- pronunciación ---------------- */
function pagePron() {
  const can = !!SR;
  const sel = store.get("pronLessons", [nextLesson().id]);
  view().innerHTML = `<button class="back" onclick="go('#/hablar')">← Hablar</button><h1>Pronunciación</h1>
    <div class="card"><b>${can ? "🎤 Con reconocimiento de voz" : "🎙️ Modo grabación"}</b><p class="small muted" style="margin:6px 0 0">${can ? "Escucha el modelo, pulsa el micrófono y dilo. Si el reconocedor entiende la palabra, tu pronunciación es clara. Funciona mejor en Chrome con buena conexión." : "Tu navegador no reconoce voz, pero puedes grabarte y comparar tu voz con el modelo. Para reconocimiento automático usa Chrome."}</p></div>
    <div class="label">Lecciones</div><div class="chips">${S.lessons.map(l => `<button class="chip sm ${sel.includes(l.id) ? "on" : ""}" data-l="${l.id}">${l.id}</button>`).join("")}</div>
    <div class="row mt2"><button class="btn grow" id="pw">Practicar palabras</button><button class="btn line grow" id="ps">Practicar frases</button></div>
    <h2 class="mt2">Errores típicos de hispanohablantes</h2>
    <div class="grid g2">
      <div class="card"><b>ы ≠ и</b><p class="small muted">мы / ми, ты / ти. Para la ы, lengua hacia atrás.</p><div class="exs row">${["мы", "сыр", "ры́ба", "вы"].map(w => exChip(w)).join("")}</div></div>
      <div class="card"><b>в es v (labios y dientes)</b><p class="small muted">No la digas como «b»: вода ≠ «boda».</p><div class="row">${["вода́", "вино́", "Москва́", "ваш"].map(w => exChip(w)).join("")}</div></div>
      <div class="card"><b>о sin acento = a</b><p class="small muted">хорошо́ suena «jarashó».</p><div class="row">${["хорошо́", "молоко́", "окно́", "доро́га"].map(w => exChip(w)).join("")}</div></div>
      <div class="card"><b>ж, ш, щ, ч</b><p class="small muted">Cuatro sonidos distintos.</p><div class="row">${["журна́л", "шко́ла", "о́вощи", "чай"].map(w => exChip(w)).join("")}</div></div>
    </div>`;
  $$("[data-l]").forEach(b => b.onclick = () => { const s = new Set(store.get("pronLessons", sel)); s.has(b.dataset.l) ? s.delete(b.dataset.l) : s.add(b.dataset.l); store.set("pronLessons", [...s]); pagePron(); });
  bindPlays(view());
  $("#pw").onclick = () => { const ls = new Set(store.get("pronLessons", sel)); const pool = vocabPool().filter(i => ls.has(i.lesson) && simpleRu(i)); startRun(vocabSteps(sample(pool, 12), "pron"), { mode: "pron", noSrs: true, back: "#/hablar/pronunciar", empty: "Elige al menos una lección." }); };
  $("#ps").onclick = () => startRun(sample(S.data.sent, 8).map(x => ({ type: "pron", it: S.byKey["s:" + x.id], sent: true })), { mode: "pron", noSrs: true, back: "#/hablar/pronunciar" });
}
function exChip(st) {
  const p = (S.data.alpha.pex || []).find(x => x.ru === st.normalize("NFC"));
  return p ? `<span class="exw" data-clip="x:${p.a}"><span class="ru">${ruHTML(p.ru)}</span><span class="tiny muted">${esc(p.tr)}</span></span>` : `<span class="exw"><span class="ru">${ruHTML(st)}</span></span>`;
}
