"use strict";
/* Ruso A1 · v2 — motor de ejercicios */
let R = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ---------------- utilidades de ejercicios ---------------- */
const simpleRu = it => /^[\p{L}\- ]+[?!.]?$/u.test(it.ru) && !/[()…]/.test(it.ru);
const stressable = it => it.t === "v" && /^[а-яё]+$/i.test(it.ru) && !/ё/i.test(it.ru) && (it.ru.match(/[аеиоуыэюя]/gi) || []).length >= 2 && it.st.normalize("NFD").includes(ACC);
const fillSent = it => it.tpl.replace(/\{(\d)\}/g, (_, i) => it.s[i][1]);
function vocabPool() { return S.data.vocab.flatMap(s => s.items.map(i => S.byKey["v:" + i.id])); }
function vocabDistractors(it, field) {
  const pool = vocabPool();
  const val = x => field === "es" ? normEs(x.es) : normRu(x.ru);
  const mine = val(it);
  const groups = [pool.filter(x => x.section === it.section), pool.filter(x => x.lesson === it.lesson), pool];
  const out = [];
  for (const g of groups) {
    for (const x of shuffle(g)) {
      if (out.length === 3) break;
      if (x.id !== it.id && val(x) !== mine && !out.some(o => val(o) === val(x))) out.push(x);
    }
    if (out.length === 3) break;
  }
  return out;
}
function esAnswers(es) {
  const clean = s => normEs(s.replace(/\(.*?\)/g, "")).replace(/^(el|la|los|las|un|una|unos|unas) /, "");
  const parts = es.split(/[\/,;]| o /).map(clean).filter(Boolean);
  return [...new Set([clean(es), ...parts])];
}
function checkEs(input, es) {
  const v = normEs(input).replace(/^(el|la|los|las|un|una|unos|unas) /, "");
  if (!v) return { ok: false };
  const alts = esAnswers(es);
  if (alts.includes(v)) return { ok: true };
  if (alts.some(a => a.length >= 5 && lev(a, v) <= 1)) return { ok: true, almost: true };
  return { ok: false };
}
function checkRu(input, ru) {
  const v = normRu(input), t = normRu(ru);
  if (!v) return { ok: false };
  if (v === t) return { ok: true };
  const tol = t.length >= 7 ? Math.max(1, Math.floor(t.length / 18)) : 0;
  if (tol && lev(v, t) <= tol) return { ok: true, almost: true };
  return { ok: false };
}

/* teclado ruso en pantalla */
const KB_ROWS = ["йцукенгшщзхъ", "фывапролджэё", "ячсмитьбю"];
function kbHTML() {
  return `<div class="kb hidden" id="kb">${KB_ROWS.map(r => `<div class="r">${[...r].map(c => `<button type="button" data-k="${c}">${c}</button>`).join("")}</div>`).join("")}
    <div class="r"><button type="button" class="wide" data-k=" ">espacio</button><button type="button" class="wide" data-k="⌫">⌫ borrar</button></div></div>
    <div class="center kbtoggle"><button type="button" class="chip sm" id="kbt">⌨️ Teclado ruso en pantalla</button></div>`;
}
function bindKb(input) {
  const kb = $("#kb"), t = $("#kbt"); if (!kb) return;
  if (store.get("kbOn", false)) { kb.classList.remove("hidden"); input.setAttribute("inputmode", "none"); t.textContent = "📱 Usar el teclado del teléfono"; }
  t.onclick = () => {
    const on = kb.classList.toggle("hidden") === false; store.set("kbOn", on);
    if (on) { input.setAttribute("inputmode", "none"); t.textContent = "📱 Usar el teclado del teléfono"; } else { input.removeAttribute("inputmode"); t.textContent = "⌨️ Teclado ruso en pantalla"; }
    input.focus();
  };
  $$("[data-k]", kb).forEach(b => b.onclick = () => {
    if (input.disabled) return;
    const k = b.dataset.k, s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? input.value.length;
    if (k === "⌫") { if (s === e && s > 0) { input.value = input.value.slice(0, s - 1) + input.value.slice(e); input.setSelectionRange(s - 1, s - 1); } else { input.value = input.value.slice(0, s) + input.value.slice(e); input.setSelectionRange(s, s); } }
    else { input.value = input.value.slice(0, s) + k + input.value.slice(e); input.setSelectionRange(s + 1, s + 1); }
    input.focus();
  });
}

/* micrófono */
function listenOnce(ms = 6500) {
  return new Promise(res => {
    if (!SR) return res({ error: "unsupported" });
    let done = false; const fin = x => { if (!done) { done = true; res(x); } };
    let rec;
    try { rec = new SR(); } catch (e) { return res({ error: "unsupported" }); }
    rec.lang = "ru-RU"; rec.interimResults = false; rec.maxAlternatives = 5; rec.continuous = false;
    rec.onresult = e => { const alts = []; for (const r of e.results) for (let i = 0; i < r.length; i++) alts.push(r[i].transcript); fin({ alts }); };
    rec.onerror = e => fin({ error: e.error || "error" });
    rec.onend = () => fin({ alts: [] });
    try { rec.start(); } catch (e) { fin({ error: "start" }); }
    setTimeout(() => { try { rec.stop(); } catch (e) {} }, ms);
  });
}
function pronScore(alts, target) {
  const t = normRu(target);
  let best = { sim: 0, text: alts[0] || "" };
  alts.forEach(a => { const n = normRu(a); const sim = 1 - lev(n, t) / Math.max(n.length, t.length, 1); if (sim > best.sim) best = { sim, text: a }; });
  return best;
}
const MIC_ERR = {
  "not-allowed": "No hay permiso para usar el micrófono. Actívalo en el navegador.", "service-not-allowed": "El navegador no permite el reconocimiento de voz.",
  "no-speech": "No te escuché. Inténtalo otra vez, más cerca del micrófono.", network: "El reconocimiento de voz necesita internet y no respondió. Prueba el modo «Grabarme».",
  "audio-capture": "No se encontró un micrófono.", unsupported: "Tu navegador no reconoce voz. Usa Chrome, o el modo «Grabarme».",
};
async function startRecording() {
  if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error("Tu navegador no permite grabar audio.");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream); const chunks = [];
  mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  mr.start();
  return {
    stop: () => new Promise(res => {
      mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || "audio/webm" }))); };
      try { mr.stop(); } catch (e) { stream.getTracks().forEach(t => t.stop()); res(null); }
    }),
  };
}

/* ---------------- motor ---------------- */
function startRun(steps, opts = {}) {
  steps = steps.filter(Boolean);
  if (!steps.length) { toast(opts.empty || "No hay ejercicios para esta selección."); return; }
  R = { steps, i: 0, results: [], missed: [], right: 0, opts, active: true };
  document.body.classList.add("focus");
  window.scrollTo(0, 0);
  renderStep();
}
function shell(inner, cat) {
  const pct = Math.round(R.i / R.steps.length * 100);
  view().innerHTML = `<div class="runner"><div class="rtop"><button class="x" id="quit" aria-label="Salir">✕</button><div class="bar"><i style="width:${pct}%"></i></div><b class="small">${R.i + 1}/${R.steps.length}</b></div>
    <div class="card qcard" id="qc">${cat ? `<div class="cat">${esc(cat)}</div>` : ""}${inner}</div><div class="after" id="after"></div></div>`;
  $("#quit").onclick = quitRun;
  bindPlays(view());
}
async function quitRun() {
  stopAudio();
  if (R && R.opts.exam) {
    if (await confirmBox("¿Salir del simulacro?", "Perderás el resultado de este intento.", "Salir", true)) { R.active = false; document.body.classList.remove("focus"); go("#/examen"); }
    return;
  }
  if (R && R.results.length) { finishRun(); return; }
  if (R) R.active = false;
  document.body.classList.remove("focus");
  if (R && R.opts.back) go(R.opts.back); else route();
}
function mark(it, ok) {
  R.results.push({ key: keyOf(it), kind: kindOf(it), section: it.section, ok, it });
  if (!R.opts.noSrs) srsApply(keyOf(it), ok);
  if (ok) R.right++; else if (!R.missed.includes(it)) R.missed.push(it);
  sfx(ok ? "ok" : "bad");
}
function nextBtn(label = "Continuar") {
  $("#after").innerHTML = `<button class="btn wide" id="next">${label} →</button>`;
  $("#next").onclick = advance; $("#next").focus({ preventScroll: true });
}
function advance() { if (!R || !R.active) return; stopAudio(); R.i++; if (R.i >= R.steps.length) finishRun(); else { renderStep(); window.scrollTo(0, 0); } }
function renderStep() { const st = R.steps[R.i]; (EX[st.type] || EX.mcq)(st); }
const audioRow = it => { const c = itemClip(it); return c ? `<div class="audio-row"><button class="play" id="replay" data-clip="${c[0]}:${c[1]}" aria-label="Escuchar">${ICON.play}</button><button class="play" data-clip="${c[0]}:${c[1]}" data-slow="1" aria-label="Escuchar lento" title="Lento">🐢</button></div>` : ""; };
const fbHTML = (ok, body, almost) => `<div class="fb ${ok ? "ok" : "bad"}"><b class="t">${ok ? (almost ? "¡Casi perfecto!" : pick(["¡Correcto!", "¡Muy bien!", "¡Exacto!", "¡Perfecto!"])) : "No es correcto."}</b> ${body || ""}</div>`;
const wordLine = it => `<span class="ru">${ruHTML(it.st)}</span> — ${esc(it.es)}`;

const EX = {};
EX.intro = ({ it }) => {
  shell(`<div class="center"><span class="pill">✨ Palabra nueva</span></div>
    <div class="prompt"><div class="ru-big">${ruHTML(it.st)}</div>${trHTML(it)}</div>${audioRow(it)}
    <div class="reveal-box"><div class="ans">${esc(it.es)}</div><div class="tiny muted mt">${esc(it.section)}</div></div>`, "Aprende");
  say(it); nextBtn("Entendido");
};
EX.flash = ({ it }) => {
  shell(`<div class="prompt"><div class="ru-big">${ruHTML(it.st)}</div>${trHTML(it)}</div>${audioRow(it)}<div class="reveal-box hidden" id="ans"><div class="ans">${esc(it.es)}</div></div><p class="center muted small" id="tip">¿Sabes qué significa? Piénsalo y pulsa «Mostrar».</p>`, it.section);
  say(it);
  $("#after").innerHTML = `<button class="btn wide" id="rev">Mostrar</button>`;
  $("#rev").onclick = () => {
    $("#ans").classList.remove("hidden"); $("#tip").classList.add("hidden");
    $("#after").innerHTML = `<div class="row nowrap"><button class="btn danger grow" id="no">✗ No la sabía</button><button class="btn ok grow" id="yes">✓ La sabía</button></div>`;
    $("#no").onclick = () => { mark(it, false); advance(); }; $("#yes").onclick = () => { mark(it, true); advance(); };
  };
};
EX.listenSay = ({ it }) => {
  shell(`<div class="prompt"><div style="font-size:54px">🎧</div><p class="muted">Escucha y di en voz alta qué significa.</p></div>${audioRow(it)}<div class="reveal-box hidden" id="ans"><div class="ru-mid">${ruHTML(it.st)}</div>${trHTML(it)}<div class="ans mt">${esc(it.es)}</div></div>`, it.section);
  say(it);
  $("#after").innerHTML = `<button class="btn wide" id="rev">Ver respuesta</button>`;
  $("#rev").onclick = () => {
    $("#ans").classList.remove("hidden");
    $("#after").innerHTML = `<div class="row nowrap"><button class="btn danger grow" id="no">✗ No la sabía</button><button class="btn ok grow" id="yes">✓ La sabía</button></div>`;
    $("#no").onclick = () => { mark(it, false); advance(); }; $("#yes").onclick = () => { mark(it, true); advance(); };
  };
};
function optionsHTML(labels, two) { return `<div class="opts ${two ? "two" : ""}" id="opts">${labels.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${i + 1}</span><span>${o}</span></button>`).join("")}</div><div id="fb"></div><div class="hint kb">Teclas 1–${labels.length} para responder · Enter para seguir</div>`; }
function bindOptions(n, correctIdx, onAnswer) {
  $$("#opts .opt").forEach(b => b.onclick = () => {
    if ($("#opts .opt:disabled")) return;
    const i = +b.dataset.i, ok = i === correctIdx;
    $$("#opts .opt").forEach(x => { x.disabled = true; if (+x.dataset.i === correctIdx) x.classList.add("ok"); });
    if (!ok) b.classList.add("bad");
    onAnswer(ok, i);
  });
}
EX.mcq = ({ it, dir }) => {
  const toRu = dir === "es-ru", listen = dir === "listen";
  const opts = shuffle([it, ...vocabDistractors(it, toRu ? "ru" : "es")]);
  const labels = opts.map(o => toRu ? `<span class="ru">${ruHTML(o.st)}</span>` : esc(o.es));
  const prompt = listen ? `<div class="prompt"><div style="font-size:50px" id="hq">🎧</div><p class="muted small">¿Qué significa lo que oyes?</p></div>${audioRow(it)}`
    : toRu ? `<div class="prompt"><div class="muted small">¿Cómo se dice en ruso?</div><div class="es-big">${esc(it.es)}</div></div>`
      : `<div class="prompt"><div class="ru-big">${ruHTML(it.st)}</div>${trHTML(it)}</div>${audioRow(it)}`;
  shell(prompt + optionsHTML(labels, labels.every(l => l.length < 60) && opts.length === 4 && !toRu), it.section);
  if (!toRu) say(it);
  bindOptions(opts.length, opts.indexOf(it), ok => {
    mark(it, ok); say(it);
    if (listen) $("#hq").outerHTML = `<div class="ru-mid">${ruHTML(it.st)}</div>`;
    $("#fb").innerHTML = fbHTML(ok, ok ? (toRu ? wordLine(it) : "") : wordLine(it));
    nextBtn();
  });
};
EX.write = ({ it }) => {
  shell(`<div class="prompt"><div class="ru-big">${ruHTML(it.st)}</div>${trHTML(it)}</div>${audioRow(it)}
    <form id="wf" autocomplete="off"><input class="in" id="wi" autocapitalize="off" spellcheck="false" placeholder="Escribe en español"><button class="btn wide mt">Comprobar</button></form><div id="fb"></div>`, it.section);
  say(it);
  const inp = $("#wi"); inp.focus({ preventScroll: true });
  $("#wf").onsubmit = e => {
    e.preventDefault(); if (inp.disabled) return; if (!inp.value.trim()) { inp.focus(); return; }
    const r = checkEs(inp.value, it.es); inp.disabled = true; $("#wf button").remove(); mark(it, r.ok);
    $("#fb").innerHTML = fbHTML(r.ok, `Respuesta: <b>${esc(it.es)}</b>`, r.almost); nextBtn();
  };
};
EX.dict = ({ it, sent }) => {
  const ref = sent ? fillSent(it) : it.ru;
  shell(`<div class="prompt"><div style="font-size:46px">✍️</div><p class="muted small">Escucha y escribe en ruso lo que oyes.</p></div>${audioRow(it)}
    <form id="wf" autocomplete="off"><input class="in" id="wi" lang="ru" autocapitalize="off" spellcheck="false" placeholder="Пиши́ здесь…"><button class="btn wide mt">Comprobar</button></form>${kbHTML()}<div id="fb"></div>`, sent ? "Dictado de frases" : it.section);
  say(it);
  const inp = $("#wi"); bindKb(inp); inp.focus({ preventScroll: true });
  $("#wf").onsubmit = e => {
    e.preventDefault(); if (inp.disabled) return; if (!inp.value.trim()) { inp.focus(); return; }
    const r = checkRu(inp.value, ref); inp.disabled = true; $("#wf button").remove(); $("#kb") && $("#kb").classList.add("hidden"); mark(it, r.ok);
    $("#fb").innerHTML = fbHTML(r.ok, sent ? `<div class="mt"><b>${esc(ref)}</b><br><span class="muted">${esc(it.es)}</span></div>` : wordLine(it), r.almost); nextBtn();
  };
};
EX.stress = ({ it }) => {
  const nfd = it.st.normalize("NFD").replace(/и\u0306/g, "й").replace(/И\u0306/g, "Й").replace(/е\u0308/g, "ё").replace(/Е\u0308/g, "Ё"); const letters = []; let stressIdx = -1;
  for (let i = 0; i < nfd.length; i++) { if (nfd[i] === ACC) { stressIdx = letters.length - 1; continue; } letters.push(nfd[i]); }
  const chars = letters;
  const html = chars.map((c, i) => /[аеиоуыэюя]/i.test(c) ? `<button data-v="${i}">${c}</button>` : `<span>${c}</span>`).join("");
  shell(`<p class="center muted">¿Qué vocal lleva el acento? Escúchala y toca la vocal fuerte.</p><div class="stress-word" id="sw">${html}</div>${audioRow(it)}<div class="center muted">${esc(it.es)}</div><div id="fb"></div>`, "¿Dónde va el acento?");
  say(it);
  $$("#sw button").forEach(b => b.onclick = () => {
    if ($("#sw button:disabled")) return;
    const ok = +b.dataset.v === stressIdx;
    $$("#sw button").forEach(x => { x.disabled = true; if (+x.dataset.v === stressIdx) x.classList.add("ok"); });
    if (!ok) b.classList.add("bad");
    mark(it, ok); say(it);
    $("#fb").innerHTML = fbHTML(ok, `<span class="ru" style="font-size:20px">${ruHTML(it.st)}</span>${trHTML(it)}`); nextBtn();
  });
};
EX.pron = ({ it, sent }) => {
  const text = sent ? fillSent(it) : it.st;
  const tries = { n: 0 };
  let rec = !SR || window._pronRec === true;
  shell(`<div class="prompt">${sent ? `<div class="ru-mid">${esc(text)}</div><div class="muted mt">${esc(it.es)}</div>` : `<div class="ru-big">${ruHTML(text)}</div>${trHTML(it)}<div class="muted">${esc(it.es)}</div>`}</div>${audioRow(it)}
    <p class="center muted small" id="ptip"></p>
    <button class="mic" id="mic" aria-label="Hablar">${ICON.mic}</button><div class="heard" id="heard"></div><div id="fb"></div>`, sent ? "Pronuncia la frase" : "Pronuncia la palabra");
  say(it);
  $("#after").innerHTML = `<div class="row nowrap"><button class="btn line grow" id="skip">Saltar</button><button class="btn ok grow hidden" id="good">✓ Me salió bien</button></div>`;
  $("#skip").onclick = () => { mark(it, false); advance(); };
  const mic = $("#mic");
  const recordMode = note => {
    rec = true; let r2 = null;
    $("#ptip").textContent = (note ? note + " " : "") + "Escucha el modelo, grábate y compara tu voz.";
    mic.onclick = async () => {
      try {
        if (!r2) { stopAudio(); r2 = await startRecording(); mic.classList.add("live"); $("#heard").innerHTML = `<span class="muted">Grabando… toca otra vez para parar.</span>`; }
        else { const url = await r2.stop(); r2 = null; mic.classList.remove("live"); if (url) { $("#heard").innerHTML = `<audio controls src="${url}" style="width:100%"></audio><div class="small muted">¿Suena como el modelo? Escucha los dos.</div>`; $("#good").classList.remove("hidden"); $("#good").onclick = () => { mark(it, true); advance(); }; } }
      } catch (e) { r2 = null; mic.classList.remove("live"); $("#heard").innerHTML = `<span class="muted">${esc(e.message || "No se pudo grabar.")}</span>`; }
    };
  };
  if (rec) { recordMode(SR ? "" : "Tu navegador no reconoce voz."); return; }
  $("#ptip").textContent = "Escucha el modelo, pulsa el micrófono y dilo en voz alta.";
  mic.onclick = async () => {
    if (mic.classList.contains("live")) return;
    stopAudio(); mic.classList.add("live"); $("#heard").innerHTML = `<span class="muted">Escuchando…</span>`;
    const r = await listenOnce(sent ? 9000 : 5000); mic.classList.remove("live");
    if (r.error) {
      if (["network", "service-not-allowed", "unsupported", "start"].includes(r.error)) { window._pronRec = true; $("#heard").innerHTML = ""; recordMode("El reconocimiento de voz no está disponible aquí."); return; }
      $("#heard").innerHTML = `<span class="muted">${esc(MIC_ERR[r.error] || "No se pudo usar el micrófono.")}</span>`; return;
    }
    if (!r.alts.length) { $("#heard").innerHTML = `<span class="muted">${esc(MIC_ERR["no-speech"])}</span>`; return; }
    tries.n++;
    const b = pronScore(r.alts, stripAcc(text)); const ok = b.sim >= (sent ? 0.8 : 0.85);
    $("#heard").innerHTML = `Te entendí: <b>«${esc(b.text)}»</b>`;
    if (ok) { mark(it, true); $("#fb").innerHTML = fbHTML(true, b.sim < 1 ? "Se entiende bien. Escucha el modelo una vez más." : "¡Pronunciación clara!"); nextBtn(); }
    else { sfx("bad"); $("#fb").innerHTML = `<div class="fb bad"><b class="t">Casi.</b> Escucha otra vez el modelo (puedes usar 🐢) y repite. ${tries.n >= 3 ? "Si crees que lo dijiste bien, pulsa «Saltar»." : ""}</div>`; }
  };
};
EX.match = ({ items }) => {
  const left = shuffle(items), right = shuffle(items);
  const errs = new Set(); let sel = null, done = 0;
  shell(`<p class="center muted">Une cada palabra con su traducción.</p><div class="match"><div class="col">${left.map(it => `<button class="mbtn" data-s="l" data-id="${it.id}"><span class="ru">${ruHTML(it.st)}</span></button>`).join("")}</div>
    <div class="col">${right.map(it => `<button class="mbtn" data-s="r" data-id="${it.id}">${esc(it.es)}</button>`).join("")}</div></div>`, "Parejas");
  $$(".mbtn").forEach(b => b.onclick = () => {
    if (b.classList.contains("done")) return;
    if (b.dataset.s === "l") { const it = items.find(x => x.id === b.dataset.id); say(it); }
    if (!sel || sel.dataset.s === b.dataset.s) { $$(".mbtn.sel").forEach(x => x.classList.remove("sel")); sel = b; b.classList.add("sel"); return; }
    const a = sel; sel = null; a.classList.remove("sel");
    if (a.dataset.id === b.dataset.id) {
      a.classList.add("done"); b.classList.add("done"); done++; sfx("ok");
      if (done === items.length) {
        items.forEach(it => { const ok = !errs.has(it.id); R.results.push({ key: keyOf(it), kind: "vocab", section: it.section, ok, it }); if (!R.opts.noSrs) srsApply(keyOf(it), ok); if (ok) R.right++; else R.missed.push(it); });
        setTimeout(() => nextBtn(), 250);
      }
    } else {
      errs.add(a.dataset.id); errs.add(b.dataset.id); sfx("bad");
      [a, b].forEach(x => { x.classList.add("bad"); setTimeout(() => x.classList.remove("bad"), 400); });
    }
  });
};
EX.gram = ({ it }) => {
  let opts = shuffle([it.a, ...it.o]);
  if (opts.every(o => /^\d · /.test(o))) opts = opts.slice().sort();
  shell(`<div class="q">${it.q}</div>` + optionsHTML(opts.map(esc), opts.every(o => o.length < 18)), it.section);
  bindOptions(opts.length, opts.indexOf(it.a), ok => {
    mark(it, ok);
    $("#fb").innerHTML = fbHTML(ok, `${ok ? "" : `Correcta: <b>${esc(it.a)}</b>. `}${esc(it.e || "")}`);
    nextBtn();
  });
};
const CN = ["Nominativo", "Genitivo", "Dativo", "Acusativo", "Instrumental", "Preposicional"];
const clab = c => c ? c + " · " + CN[c - 1] : "Verbo";
EX.build = ({ it, analyze }) => {
  const parts = it.tpl.split(/\{(\d)\}/);
  const steps = analyze ? it.s.map((x, i) => i).filter(i => it.s[i][3] > 0) : it.s.map((x, i) => i);
  let k = 0, allok = true; const res = {};
  const sentHTML = () => parts.map((p, j) => {
    if (j % 2 === 0) return esc(p); const i = +p, sl = it.s[i];
    if (analyze) { const cls = res[i] === undefined ? (i === steps[k] ? "cur" : "") : (res[i] ? "okw" : "badw"); return `<span class="${cls}">${esc(sl[1])}</span>`; }
    if (res[i] !== undefined) return `<span class="${res[i] ? "okw" : "badw"}">${esc(sl[1])}</span>`;
    return `<span class="${i === steps[k] ? "cur" : "gap"}">___<small> (${esc(sl[0])})</small></span>`;
  }).join("");
  const draw = () => {
    const done = k >= steps.length;
    shell(`<div class="es-line">${esc(it.es)}</div><div class="sent">${sentHTML()}</div>
      ${done ? audioRow(it) : `<p class="center muted small">${analyze ? "¿En qué caso está la palabra marcada?" : `Elige la forma correcta de <b>${esc(it.s[steps[k]][0])}</b>`}</p>`}
      <div class="opts ${analyze ? "two" : ""}" id="opts"></div><div id="fb"></div><div class="mt">${steps.slice(0, k).map(i => { const sl = it.s[i]; return `<div class="xrow"><span><b>${esc(sl[1])}</b>${analyze ? "" : ` <small class="muted">(${esc(sl[0])})</small>`}</span><span>${clab(sl[3])}. ${esc(sl[4])}</span></div>`; }).join("")}</div>`, analyze ? "Analiza los casos" : "Arma la oración");
    if (done) { mark(it, allok); say(it); nextBtn(); return; }
    const sl = it.s[steps[k]];
    const opts = analyze ? [1, 2, 3, 4, 5, 6].map(clab) : shuffle([sl[1], ...sl[2]]); const ans = analyze ? clab(sl[3]) : sl[1];
    $("#opts").innerHTML = opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${i + 1}</span><span>${esc(o)}</span></button>`).join("");
    $$("#opts .opt").forEach(b => b.onclick = () => {
      if ($("#opts .opt:disabled")) return; const ok = opts[+b.dataset.i] === ans; res[steps[k]] = ok; if (!ok) allok = false;
      $$("#opts .opt").forEach(x => { x.disabled = true; if (opts[+x.dataset.i] === ans) x.classList.add("ok"); }); if (!ok) b.classList.add("bad");
      sfx(ok ? "ok" : "bad");
      setTimeout(() => { if (R && R.active) { k++; draw(); } }, ok ? 450 : 1400);
    });
  };
  draw();
};
EX.order = ({ it }) => {
  const full = fillSent(it); const toks = full.split(/\s+/);
  const order = shuffle(toks.map((t, i) => i));
  const placed = [];
  shell(`<div class="es-line" style="font-size:18px;color:var(--ink)">${esc(it.es)}</div><p class="center muted small">Toca las palabras en el orden correcto.</p>
    <div class="slots" id="slots"></div><div class="tokens" id="toks">${order.map(i => `<button class="tok" data-i="${i}">${esc(toks[i])}</button>`).join("")}</div><div id="fb"></div>`, "Ordena la oración");
  const drawSlots = () => { $("#slots").innerHTML = placed.map(i => `<button class="tok" data-p="${i}">${esc(toks[i])}</button>`).join("") || `<span class="muted small">Aquí se arma la oración</span>`; $$("#slots [data-p]").forEach(b => b.onclick = () => { if ($("#slots").dataset.done) return; placed.splice(placed.indexOf(+b.dataset.p), 1); $(`#toks [data-i="${b.dataset.p}"]`).classList.remove("used"); drawSlots(); }); };
  drawSlots();
  $$("#toks .tok").forEach(b => b.onclick = () => {
    if ($("#slots").dataset.done || b.classList.contains("used")) return;
    placed.push(+b.dataset.i); b.classList.add("used"); drawSlots();
    if (placed.length === toks.length) {
      const got = placed.map(i => toks[i]).join(" "); const ok = normRu(got) === normRu(full);
      $("#slots").dataset.done = 1; $("#slots").classList.add(ok ? "ok" : "bad");
      mark(it, ok); say(it);
      $("#fb").innerHTML = fbHTML(ok, ok ? "" : `Así: <b>${esc(full)}</b>`); nextBtn();
    }
  });
};
EX.conj = ({ it }) => {
  const v = it.v, p = it.p, past = p >= 6;
  const pron = past ? PRON_PAST[p - 6] : PRON[p];
  const ans = past ? v.past[p - 6] : v.pres[p];
  const pool = past ? [...v.past, v.pres[0], v.inf] : v.pres.slice();
  const others = shuffle(uniqBy(pool.filter(x => x !== ans), x => x)).slice(0, 3);
  const opts = shuffle([ans, ...others]);
  shell(`<div class="prompt"><div class="ru-mid">${ruHTML(v.inf)}</div><div class="muted">${esc(v.es)} · <span class="gtag g${v.g}">${v.g === "irr" ? "irregular" : v.g + ".ª conj."}</span> · ${past ? "pasado" : v.tense.toLowerCase()}</div>
    <div class="ru-mid mt">${esc(pron)} <span class="muted">___</span></div></div>` + optionsHTML(opts.map(o => `<span class="ru">${ruHTML(o)}</span>`), true), "Conjuga el verbo");
  bindOptions(opts.length, opts.indexOf(ans), ok => {
    mark(it, ok);
    $("#fb").innerHTML = fbHTML(ok, `<b>${esc(pron)} <span class="ru">${ruHTML(ans)}</span></b>${v.note ? `<br><span class="small">${esc(v.note)}</span>` : ""}`);
    sayClip(past ? v.apa : v.ap);
    nextBtn();
  });
};
EX.listenSent = ({ it }) => {
  const others = sample(S.data.sent.filter(x => x.id !== it.id && x.es !== it.es), 3).map(x => x.es);
  const opts = shuffle([it.es, ...others]);
  shell(`<div class="prompt"><div style="font-size:50px">🎧</div><p class="muted small">Escucha la frase y elige su significado.</p></div>${audioRow(it)}` + optionsHTML(opts.map(esc)), "Comprensión auditiva");
  say(it);
  bindOptions(opts.length, opts.indexOf(it.es), ok => { mark(it, ok); $("#fb").innerHTML = fbHTML(ok, `<b>${esc(fillSent(it))}</b>`); nextBtn(); });
};

/* ---------------- constructores de sesiones ---------------- */
const VMODES = [
  ["mix", "🧠", "Inteligente", "Mezcla ejercicios según lo que ya sabes"],
  ["flash", "🃏", "Tarjetas", "Mira, piensa y comprueba"],
  ["listen", "🎧", "Escucha y elige", "Oyes la palabra y eliges su significado"],
  ["ru-es", "🇷🇺", "Ruso → español", "Lees la palabra y eliges la traducción"],
  ["es-ru", "🇪🇸", "Español → ruso", "Eliges la palabra rusa correcta"],
  ["match", "🔗", "Parejas", "Une palabras y traducciones"],
  ["write", "⌨️", "Escribir", "Escribe la traducción en español"],
  ["dict", "✍️", "Dictado", "Escucha y escribe en ruso"],
  ["stress", "🎯", "Acento", "Toca la vocal que lleva el acento"],
  ["pron", "🎤", "Pronunciar", "Dilo en voz alta con el micrófono"],
  ["listen-say", "🗣️", "Escucha y di", "Oyes la palabra y dices qué significa"],
];
function vocabStep(it, mode) {
  switch (mode) {
    case "flash": return { type: "flash", it };
    case "listen-say": return it.a ? { type: "listenSay", it } : { type: "flash", it };
    case "listen": return it.a ? { type: "mcq", it, dir: "listen" } : { type: "mcq", it, dir: "ru-es" };
    case "ru-es": case "es-ru": return { type: "mcq", it, dir: mode };
    case "write": return { type: "write", it };
    case "dict": return simpleRu(it) && it.a ? { type: "dict", it } : null;
    case "stress": return stressable(it) ? { type: "stress", it } : null;
    case "pron": return simpleRu(it) ? { type: "pron", it } : null;
    default: {
      const r = srs(keyOf(it)); const box = r ? r[0] : -1;
      if (box < 1) return pick([{ type: "mcq", it, dir: "ru-es" }, { type: "mcq", it, dir: it.a ? "listen" : "ru-es" }]);
      if (box < 3) return pick([{ type: "mcq", it, dir: "es-ru" }, { type: "mcq", it, dir: it.a ? "listen" : "es-ru" }, stressable(it) ? { type: "stress", it } : { type: "mcq", it, dir: "es-ru" }]);
      return pick([simpleRu(it) && it.a ? { type: "dict", it } : { type: "mcq", it, dir: "es-ru" }, { type: "write", it }, { type: "mcq", it, dir: "es-ru" }]);
    }
  }
}
function vocabSteps(items, mode) {
  if (mode === "match") {
    const its = uniqBy(items, x => normEs(x.es)).filter(x => uniqBy(items, y => y.ru).includes(x));
    const steps = []; for (let i = 0; i < its.length; i += 6) { const g = its.slice(i, i + 6); if (g.length >= 3) steps.push({ type: "match", items: g }); }
    return steps;
  }
  return items.map(it => vocabStep(it, mode)).filter(Boolean);
}
function itemStep(it, mode) {
  if (it.t === "v") return vocabStep(it, mode || "mix");
  if (it.t === "g") return { type: "gram", it };
  if (it.t === "s") return { type: pick(["build", "order"]), it };
  if (it.t === "c") return { type: "conj", it };
  return null;
}
function reviewSteps(keys, limit = 20) {
  const items = keys.slice(0, limit).map(itemByKey).filter(Boolean);
  return shuffle(items).map(it => itemStep(it, "mix")).filter(Boolean);
}
function learnSteps(lessonId, n = 5) {
  const fresh = vocabOfLesson(lessonId).filter(i => !seen(keyOf(i)));
  const its = uniqBy(fresh, x => normEs(x.es)).slice(0, n);
  if (!its.length) return [];
  return [...its.map(it => ({ type: "intro", it })), ...(its.length >= 3 ? [{ type: "match", items: its }] : []),
    ...shuffle(its).map(it => ({ type: "mcq", it, dir: it.a && Math.random() < .5 ? "listen" : "ru-es" })), ...shuffle(its).map(it => ({ type: "mcq", it, dir: "es-ru" }))];
}
function conjSteps(verbs, n = 20, withPast = true) {
  const keys = [];
  verbs.forEach(v => { for (let p = 0; p < (withPast ? 9 : 6); p++) keys.push("c:" + v.id + p); });
  return sample(keys, n).map(k => ({ type: "conj", it: itemByKey(k) }));
}
function stepsForMissed(missed) {
  return shuffle(missed).map(it => it.t === "v" ? { type: "mcq", it, dir: "ru-es" } : itemStep(it)).filter(Boolean);
}

async function finishRun() {
  stopAudio();
  const r = R; if (!r) return; r.active = false;
  if (r.opts.onFinish) {
    if (!r.opts.noSrs) await saveResults(r.results, r.opts.mode);
    R = null; r.opts.onFinish(r); return;
  }
  const total = r.results.length, pct = total ? Math.round(r.right / total * 100) : 0;
  view().innerHTML = `<div class="loader">Guardando…</div>`;
  const save = r.opts.noSrs ? { ok: true } : await saveResults(r.results, r.opts.mode);
  document.body.classList.remove("focus");
  let saved = "";
  if (!save.ok) saved = `<p class="small" style="color:var(--bad)">No se pudo guardar: ${esc(save.error)}</p>`;
  else if (!S.user && !r.opts.noSrs) saved = `<p class="small muted">Progreso guardado en este dispositivo. <a href="#" id="rsreg">Crea una cuenta</a> para tenerlo en todos.</p>`;
  else if (S.user && !r.opts.noSrs) saved = `<p class="small muted">✓ Progreso guardado</p>`;
  const msg = pct >= 90 ? "¡Excelente! 🎉" : pct >= 70 ? "¡Muy bien! 💪" : pct >= 50 ? "Vas por buen camino 🙂" : "Sigue practicando, ¡tú puedes! 🌱";
  const missed = uniqBy(r.missed, x => keyOf(x));
  const goal = S.prefs.goal, tc = todayCount();
  const lineOf = m => m.t === "v" ? `<span class="ru">${ruHTML(m.st)}</span><span>${esc(m.es)}</span>` : m.t === "g" ? `<span>${m.q}</span><span>${esc(m.a)}</span>` : m.t === "c" ? `<span class="ru">${ruHTML(m.v.inf)} · ${esc(m.p >= 6 ? PRON_PAST[m.p - 6] : PRON[m.p])}</span><span class="ru">${ruHTML(m.p >= 6 ? m.v.past[m.p - 6] : m.v.pres[m.p])}</span>` : `<span>${esc(m.es)}</span><span>${esc(fillSent(m))}</span>`;
  view().innerHTML = `<div class="runner"><div class="card result"><div class="cat">${msg}</div><div class="big" style="margin:10px 0 6px">${pct}%</div>
    <p class="muted" style="margin:0">${r.right} de ${total} correctas</p>
    ${r.opts.noSrs ? "" : `<div class="mt" style="max-width:320px;margin-left:auto;margin-right:auto"><div class="small muted" style="margin-bottom:6px">Meta de hoy: ${Math.min(tc, goal)}/${goal} respuestas ${tc >= goal ? "✅" : ""}</div>${pctBar(tc / goal)}</div>`}
    ${saved}
    ${missed.length ? `<div class="label" style="text-align:left">Para repasar</div><div style="text-align:left">${missed.map(m => `<div class="xrow">${lineOf(m)}</div>`).join("")}</div>` : `<p class="mt">¡Sin errores! 👏</p>`}
    <div class="row nowrap mt2">${missed.length ? `<button class="btn grow" id="again">Repasar fallos (${missed.length})</button>` : ""}<button class="btn line grow" id="back">Volver</button></div></div></div>`;
  if (pct >= 80 && total >= 5) { confetti(); sfx("done"); }
  if ($("#again")) $("#again").onclick = () => startRun(stepsForMissed(missed), { ...r.opts });
  if ($("#rsreg")) $("#rsreg").onclick = e => { e.preventDefault(); authModal("register"); };
  $("#back").onclick = () => { R = null; if (r.opts.back) go(r.opts.back); else route(); };
  renderTop();
}

document.addEventListener("keydown", e => {
  if (!R || !R.active || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  const n = parseInt(e.key, 10); const opts = $$("#opts .opt");
  if (n >= 1 && n <= opts.length && !opts[n - 1].disabled) { opts[n - 1].click(); return; }
  if (e.key === "Enter") { const b = $("#next") || $("#rev"); if (b) { e.preventDefault(); b.click(); } }
  if (e.key === " ") { const b = $("#replay"); if (b) { e.preventDefault(); b.click(); } }
});
