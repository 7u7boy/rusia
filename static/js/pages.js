"use strict";
/* Ruso A1 · v2 — páginas */
const EXAM_DATE = new Date(2026, 11, 15); // mediados de diciembre (aprox.)
const daysTo = d => Math.ceil((d - new Date()) / 86400000);

/* ================= INICIO ================= */
PAGES[""] = () => {
  const due = dueKeys(), tc = todayCount(), goal = S.prefs.goal, st = streak();
  const nl = nextLesson(), ls = lessonStats(nl.id);
  const fresh = vocabOfLesson(nl.id).filter(i => !seen(keyOf(i))).length;
  const hello = S.user ? `Привет, ${esc(S.user.name.split(" ")[0])}! 👋` : "Привет! 👋";
  const sub = st ? `Llevas <b>${st} ${plural(st, "día", "días")}</b> seguidos practicando. ¡No rompas la racha!` : "Practica un poco cada día: 10 minutos bastan.";
  const dExam = daysTo(EXAM_DATE);
  const learnedWords = Object.keys(S.srs).filter(k => k.startsWith("v:") && seen(k)).length;
  view().innerHTML = `
  <section class="hello"><div class="grow"><h1>${hello}</h1><p class="muted" style="margin:4px 0 0">${sub}</p></div>
    <div class="today" id="hring" title="Meta de hoy · ver mi progreso">${ringSVG(tc / goal, 86, `${Math.min(tc, 999)}`, `de ${goal}`)}</div></section>
  ${S.user ? "" : `<div class="banner mt"><span style="font-size:22px">☁️</span><div class="grow">Tu progreso se guarda en este dispositivo. <a href="#" id="hreg">Crea una cuenta gratis</a> para no perderlo y verlo en el celular y en la compu.</div></div>`}
  <section class="grid g2 mt">
    <div class="card big-card">
      <div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em">Repaso inteligente</div>
      ${due.length ? `<div class="row" style="align-items:baseline;gap:8px;margin:8px 0 4px"><span class="kpi">${due.length}</span><span class="muted">${plural(due.length, "tarjeta lista", "tarjetas listas")} para repasar</span></div>
        <p class="muted small">Las palabras vuelven justo antes de que las olvides. Es la forma más rápida de memorizar.</p>
        <button class="btn" id="hrev">Repasar ahora (${Math.min(due.length, 20)})</button>`
      : `<h2 style="margin:10px 0 6px">¡Estás al día! ✨</h2><p class="muted small">${learnedWords ? "No tienes repasos pendientes. Aprende palabras nuevas o practica lo que quieras." : "Empieza aprendiendo tus primeras palabras: después la web te dirá cuándo repasarlas."}</p>
        <button class="btn" id="hlearn2">Aprender palabras nuevas</button>`}
    </div>
    <div class="card">
      <div class="row nowrap" style="justify-content:space-between"><span class="pill">Lección ${esc(nl.id)}</span><span class="small muted">${ls.wSeen}/${ls.words} palabras vistas</span></div>
      <h2 class="ru" style="margin:12px 0 2px">${ruHTML(nl.ru)}</h2><div class="muted">${esc(nl.es)}</div>
      <div class="mt">${pctBar(ls.words ? ls.wSeen / ls.words : 0)}</div>
      <div class="row mt"><button class="btn grow" id="hlearn" ${fresh ? "" : "disabled"}>${fresh ? `Aprender ${Math.min(5, fresh)} palabras` : "Ya viste todas"}</button><a class="btn line grow" href="#/leccion/${esc(nl.id)}">Ver lección</a></div>
    </div>
  </section>
  <section class="sec"><div class="sec-h"><h2>Practica a tu manera</h2><a href="#/practicar" class="small">Todos los modos →</a></div>
    <div class="grid g4">
      <div class="card link tile" data-go="exam"><div class="ic">📝</div><b>Simulacro de examen</b><span class="small muted">${dExam > 0 && dExam < 40 ? `Faltan ~${dExam} días` : "Léxico, audición, lectura, escritura y oral"}</span></div>
      <div class="card link tile" data-go="oral"><div class="ic">🗣️</div><b>Preguntas del oral</b><span class="small muted">Escucha, responde y compara</span></div>
      <div class="card link tile" data-go="match"><div class="ic">🔗</div><b>Juego de parejas</b><span class="small muted">Une palabras y traducciones</span></div>
      <div class="card link tile" data-go="verbs"><div class="ic">⚙️</div><b>Conjugar verbos</b><span class="small muted">59 verbos en presente y pasado</span></div>
      <div class="card link tile" data-go="pron"><div class="ic">🎤</div><b>Pronunciar</b><span class="small muted">Habla y el micrófono te corrige</span></div>
      <div class="card link tile" data-go="dict"><div class="ic">✍️</div><b>Dictado</b><span class="small muted">Escucha y escribe en ruso</span></div>
      <div class="card link tile" data-go="stress"><div class="ic">🎯</div><b>¿Dónde va el acento?</b><span class="small muted">Entrena el oído</span></div>
      <div class="card link tile" data-go="mono"><div class="ic">📜</div><b>Monólogos</b><span class="small muted">Memoriza tus textos del examen</span></div>
    </div></section>
  <section class="sec grid g2">
    <div class="card wotd" id="wotd"></div>
    <div class="card">${S.user ? `<h2>Ranking de la semana</h2><div id="lb" class="small muted">Cargando…</div>` : `<h2>¿Cómo funciona?</h2><div class="list small">
      <div class="li"><span>1️⃣</span><span><b>Aprende</b> 5 palabras nuevas de tu lección.</span></div>
      <div class="li"><span>2️⃣</span><span><b>Repasa</b> cada día lo que la web te propone.</span></div>
      <div class="li"><span>3️⃣</span><span><b>Habla</b>: pronuncia, responde preguntas y ensaya tus monólogos.</span></div>
      <div class="li"><span>4️⃣</span><span>Haz el <b>simulacro</b> antes del examen.</span></div></div>`}</div>
  </section>`;
  if ($("#hreg")) $("#hreg").onclick = e => { e.preventDefault(); authModal("register"); };
  $("#hring").onclick = () => go("#/progreso");
  if ($("#hrev")) $("#hrev").onclick = () => startRun(reviewSteps(due, 20), { mode: "review", back: "#/" });
  const learn = () => startRun(learnSteps(nl.id), { mode: "learn", back: "#/", empty: "Ya viste todas las palabras de esta lección." });
  if ($("#hlearn")) $("#hlearn").onclick = learn;
  if ($("#hlearn2")) $("#hlearn2").onclick = learn;
  $$("[data-go]").forEach(el => el.onclick = () => quickAction(el.dataset.go, nl));
  wordOfDay();
  if (S.user) loadLeaderboard();
};
function quickAction(what, nl) {
  const learned = Object.keys(S.srs).filter(k => k.startsWith("v:") && seen(k)).map(itemByKey).filter(Boolean);
  const base = learned.length >= 12 ? learned : vocabOfLesson(nl.id);
  if (what === "exam") return go("#/examen");
  if (what === "oral") return go("#/hablar/oral");
  if (what === "mono") return go("#/hablar/monologos");
  if (what === "verbs") return startRun(conjSteps(S.data.verbs, 20), { mode: "conj", back: "#/" });
  if (what === "match") return startRun(vocabSteps(sample(base, 18), "match"), { mode: "match", back: "#/" });
  if (what === "pron") return go("#/hablar/pronunciar");
  if (what === "dict") return startRun(vocabSteps(sample(base.filter(i => simpleRu(i) && i.a), 15), "dict"), { mode: "dict", back: "#/" });
  if (what === "stress") return startRun(vocabSteps(sample(vocabPool().filter(stressable), 15), "stress"), { mode: "stress", back: "#/" });
}
function wordOfDay() {
  const all = vocabPool().filter(i => i.ru.length > 3 && !/[?!…()]/.test(i.ru));
  if (!all.length) return;
  const d = new Date(); const w = all[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % all.length];
  $("#wotd").innerHTML = `<div class="row nowrap" style="justify-content:space-between"><h2 style="margin:0">Palabra del día</h2>${playBtn(`data-clip="w:${w.id}"`)}</div>
    <div class="ru-mid">${ruHTML(w.st)}</div>${trHTML(w)}<div class="mt">${esc(w.es)}</div><div class="tiny muted mt">${esc(w.section)}</div>`;
  bindPlays($("#wotd"));
}
async function loadLeaderboard() {
  try {
    const r = await api("/api/leaderboard");
    $("#lb").innerHTML = r.top.length ? r.top.map((x, i) => `<div class="lb"><span>${["🥇", "🥈", "🥉"][i] || (i + 1) + "."} ${esc(x.name)}</span><b>${x.points}</b></div>`).join("") + `<p class="tiny muted mt">Puntos = respuestas correctas en los últimos 7 días.</p>` : "Nadie ha practicado esta semana todavía. ¡Sé el primero!";
  } catch (e) { $("#lb").textContent = "No disponible."; }
}

/* ================= CURSO ================= */
function lessonRing(p, label) {
  const r = 24, c = 2 * Math.PI * r;
  return `<div class="num"><svg viewBox="0 0 52 52"><circle class="bg" cx="26" cy="26" r="${r}"/><circle class="fg" cx="26" cy="26" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg>${label}</div>`;
}
PAGES.curso = () => {
  const units = S.data.lessons.units.map(u => {
    const lessons = u.lessons.map(l => {
      const s = lessonStats(l.id); const p = s.total ? s.mastered / s.total : 0; const sp = s.total ? s.seen / s.total : 0;
      return `<a class="card link lesson ${p >= .9 ? "done" : ""}" href="#/leccion/${esc(l.id)}">${lessonRing(p, esc(l.id))}<div class="grow"><div class="ttl ru">${ruHTML(l.ru)}</div><div class="sub">${esc(l.es)}</div>
        <div class="tiny muted" style="margin-top:4px">${s.words} palabras · ${s.gram} preguntas · ${Math.round(sp * 100)}% visto${s.due ? ` · <b style="color:var(--acc)">${s.due} por repasar</b>` : ""}</div></div></a>`;
    }).join("");
    return `<section class="unit"><div class="unit-h"><div class="unit-n">${u.n}</div><div><h2 style="margin:0">Unidad ${u.n} · ${esc(u.t)}</h2><div class="small muted">${esc(u.d)}</div></div></div><div class="grid g2">${lessons}</div></section>`;
  }).join("");
  const topics = S.data.lessons.topics.map((t, i) => {
    const items = t.gram.flatMap(gramOfSection); const m = items.filter(x => mastered(keyOf(x))).length;
    return `<div class="card link topic" data-topic="${i}"><div class="ic">${t.ic}</div><div class="grow"><b>${esc(t.t)}</b><div class="small muted">${t.gram.length} temas · ${items.length} preguntas</div><div class="mt">${pctBar(items.length ? m / items.length : 0, "ok")}</div></div></div>`;
  }).join("");
  view().innerHTML = `<h1>Curso</h1><p class="muted">Todo el libro <i>Точка Ру A1</i> organizado por unidades y lecciones. El anillo verde muestra lo que ya dominas.</p>
    ${units}<section class="unit"><div class="unit-h"><div class="unit-n" style="background:linear-gradient(135deg,#0ea5a4,#2f55d4)">Г</div><div><h2 style="margin:0">Gramática general</h2><div class="small muted">Casos, declinación y verbos de todo el curso</div></div></div><div class="grid g2">${topics}</div></section>
    <p class="small muted mt2 center">Próximamente: 5.4 «Какая погода в Мексике в июле?» y la unidad 6.</p>`;
  $$("[data-topic]").forEach(el => el.onclick = () => {
    const t = S.data.lessons.topics[+el.dataset.topic];
    const items = t.gram.flatMap(gramOfSection);
    startRun(sample(items, 20).map(it => ({ type: "gram", it })), { mode: "gram", back: "#/curso" });
  });
};

/* ================= LECCIÓN ================= */
function tablaBlocks(titles) {
  if (!titles || !titles.length) return "";
  const box = document.createElement("div"); box.innerHTML = S.data.tabla;
  const kids = [...box.children]; let out = "";
  titles.forEach(t => {
    const i = kids.findIndex(k => k.tagName === "H3" && k.textContent.trim() === t); if (i < 0) return;
    out += kids[i].outerHTML; for (let j = i + 1; j < kids.length && kids[j].tagName !== "H3"; j++) out += kids[j].outerHTML;
  });
  return out;
}
function wrapTables(root) { $$("table", root).forEach(t => { if (t.parentNode.classList.contains("tscroll")) return; const w = document.createElement("div"); w.className = "tscroll"; t.parentNode.insertBefore(w, t); w.appendChild(t); }); }
PAGES.leccion = ([id, tab]) => {
  const l = S.lessonById[id]; if (!l) { go("#/curso"); return; }
  const s = lessonStats(l.id);
  const words = vocabOfLesson(l.id); const fresh = words.filter(i => !seen(keyOf(i)));
  const dueK = dueKeys(k => { const it = itemByKey(k); return it && it.lesson === l.id; });
  tab = tab || "palabras";
  const secs = S.data.vocab.filter(x => x.lesson === l.id);
  const gsecs = S.data.gram.filter(x => x.lesson === l.id);
  const refs = tablaBlocks(l.ref);
  view().innerHTML = `<button class="back" onclick="go('#/curso')">← Curso</button>
    <div class="lhead"><div><div class="code">LECCIÓN ${esc(l.id)} · UNIDAD ${esc(l.unit)}</div><h1 class="ru" style="margin:4px 0 2px">${ruHTML(l.ru)}</h1>${trHTML(l)}<div class="muted">${esc(l.es)}</div></div>
      ${ringSVG(s.total ? s.mastered / s.total : 0, 80, Math.round((s.total ? s.mastered / s.total : 0) * 100) + "%", "dominado")}</div>
    <div class="actions mt">
      <button class="btn" id="lLearn" ${fresh.length ? "" : "disabled"}>✨ ${fresh.length ? `Aprender nuevas (${fresh.length})` : "Sin palabras nuevas"}</button>
      <button class="btn ${dueK.length ? "warn" : "line"}" id="lRev" ${dueK.length ? "" : "disabled"}>🧠 ${dueK.length ? `Repasar (${dueK.length})` : "Nada por repasar"}</button>
      <button class="btn line" id="lPrac">🎯 Practicar la lección</button>
    </div>
    <div class="seg mt2" id="ltabs"><button data-t="palabras" class="${tab === "palabras" ? "on" : ""}">Palabras (${s.words})</button>${s.gram ? `<button data-t="gramatica" class="${tab === "gramatica" ? "on" : ""}">Gramática (${s.gram})</button>` : ""}${refs ? `<button data-t="teoria" class="${tab === "teoria" ? "on" : ""}">Teoría</button>` : ""}</div>
    <div id="lbody" class="mt"></div>`;
  $$("#ltabs button").forEach(b => b.onclick = () => go(`#/leccion/${l.id}/${b.dataset.t}`));
  $("#lLearn").onclick = () => startRun(learnSteps(l.id), { mode: "learn", back: `#/leccion/${l.id}` });
  $("#lRev").onclick = () => startRun(reviewSteps(dueK, 25), { mode: "review", back: `#/leccion/${l.id}` });
  $("#lPrac").onclick = () => practiceSheet(l);
  const body = $("#lbody");
  if (tab === "palabras") {
    body.innerHTML = secs.map((sec, si) => `<div class="card mb"><div class="sec-h"><h3 style="margin:0">${esc(sec.section.replace(/^\d\.\d\s*/, "") || sec.section)}</h3><div class="row nowrap"><button class="chip sm" data-pall="${si}">▶ Escuchar</button><button class="chip sm" data-psec="${si}">Practicar</button></div></div>
      ${sec.items.map(i => { const k = "v:" + i.id; const cls = mastered(k) ? "m" : seen(k) ? (isDue(k) && srs(k)[0] === 0 ? "bad" : "l") : ""; return `<div class="word" data-w="${i.id}"><span class="dot ${cls}"></span><div class="w"><div class="ru">${ruHTML(i.st)}</div>${trHTML(i)}</div><div class="es">${esc(i.es)}</div></div>`; }).join("")}</div>`).join("")
      + `<p class="tiny muted center">● gris: nueva · ● azul: aprendiendo · ● verde: dominada · ● roja: fallada. Toca una palabra para oírla.</p>`;
    $$("[data-w]", body).forEach(el => el.onclick = () => { const it = S.byKey["v:" + el.dataset.w]; say(it); });
    $$("[data-pall]", body).forEach(b => b.onclick = () => {
      if (b.dataset.on) { stopAudio(); b.dataset.on = ""; b.textContent = "▶ Escuchar"; $$(".word.now").forEach(x => x.classList.remove("now")); return; }
      $$("[data-pall]").forEach(x => { x.dataset.on = ""; x.textContent = "▶ Escuchar"; });
      const its = secs[+b.dataset.pall].items.filter(i => i.a); b.dataset.on = 1; b.textContent = "⏸ Parar";
      playSeq(its.map(i => ["w", i.id]), k => { $$(".word.now").forEach(x => x.classList.remove("now")); const el = $(`[data-w="${its[k].id}"]`); if (el) { el.classList.add("now"); el.scrollIntoView({ block: "center", behavior: "smooth" }); } },
        () => { b.dataset.on = ""; b.textContent = "▶ Escuchar"; $$(".word.now").forEach(x => x.classList.remove("now")); }, 700);
    });
    $$("[data-psec]", body).forEach(b => b.onclick = () => { const sec = secs[+b.dataset.psec]; startRun(vocabSteps(shuffle(sec.items.map(i => S.byKey["v:" + i.id])), "mix"), { mode: "mix", back: `#/leccion/${l.id}` }); });
  } else if (tab === "gramatica") {
    body.innerHTML = gsecs.map((g, gi) => { const its = g.items.map(i => S.byKey["g:" + i.id]); const m = its.filter(x => mastered(keyOf(x))).length; const sn = its.filter(x => seen(keyOf(x))).length;
      return `<div class="card mb"><div class="row nowrap"><div class="grow"><b>${esc(g.section.replace(/^\d\.\d\s*/, ""))}</b><div class="small muted">${its.length} preguntas · ${sn} vistas · ${m} dominadas</div><div class="mt">${pctBar(its.length ? m / its.length : 0, "ok")}</div></div><button class="btn sm" data-g="${gi}">Practicar</button></div></div>`; }).join("")
      + (/^5\.[1-3]$/.test(l.id) ? `<div class="card link row nowrap" id="lverbs"><span style="font-size:26px">⚙️</span><div class="grow"><b>Conjugar идти, ходить, ехать, ездить</b><div class="small muted">Presente y pasado</div></div><span>→</span></div>` : "");
    $$("[data-g]", body).forEach(b => b.onclick = () => { const g = gsecs[+b.dataset.g]; startRun(shuffle(g.items.map(i => ({ type: "gram", it: S.byKey["g:" + i.id] }))), { mode: "gram", back: `#/leccion/${l.id}/gramatica` }); });
    if ($("#lverbs")) $("#lverbs").onclick = () => startRun(conjSteps(S.data.verbs.filter(v => ["идти", "ходить", "ехать", "ездить"].includes(stripAcc(v.inf))), 20), { mode: "conj", back: `#/leccion/${l.id}/gramatica` });
  } else {
    body.innerHTML = `<div class="card ref">${refs}</div>`; wrapTables(body);
  }
};
function practiceSheet(l) {
  const words = vocabOfLesson(l.id), gram = gramOfLesson(l.id);
  modal(`<h2>Practicar ${esc(l.id)}</h2><p class="muted small">Elige cómo quieres practicar esta lección.</p>
    <div class="modes">${VMODES.map(m => `<button class="mode" data-m="${m[0]}"><span class="e">${m[1]}</span><b>${m[2]}</b><span>${m[3]}</span></button>`).join("")}
    ${gram.length ? `<button class="mode" data-m="gram"><span class="e">🧩</span><b>Gramática</b><span>${gram.length} preguntas de la lección</span></button>` : ""}</div>`);
  $$("#modalcard [data-m]").forEach(b => b.onclick = () => {
    closeModal(); const m = b.dataset.m;
    if (m === "gram") return startRun(sample(gram, 20).map(it => ({ type: "gram", it })), { mode: "gram", back: `#/leccion/${l.id}` });
    if (m === "pron") return startRun(vocabSteps(sample(words, 15), "pron"), { mode: "pron", noSrs: true, back: `#/leccion/${l.id}` });
    startRun(vocabSteps(m === "match" ? sample(words, 24) : sample(words, 20), m), { mode: m, back: `#/leccion/${l.id}`, empty: "Este modo no tiene palabras adecuadas en esta lección." });
  });
}

/* ================= PRACTICAR ================= */
const PCFG_DEF = { kind: "vocab", vmode: "mix", lessons: null, gsecs: null, count: 20, vg: ["1", "2", "irr"], past: true, smode: "build" };
PAGES.practicar = () => {
  const c = Object.assign({}, PCFG_DEF, store.get("pcfg2", {}));
  const save = () => store.set("pcfg2", c);
  const allLessons = S.lessons.map(l => l.id);
  if (!c.lessons) c.lessons = allLessons.slice();
  c.lessons = c.lessons.filter(x => S.lessonById[x]);
  const allG = S.data.gram.map(g => g.section);
  if (!c.gsecs) c.gsecs = allG.slice();
  c.gsecs = c.gsecs.filter(x => allG.includes(x));
  const kinds = [["vocab", "Palabras"], ["gram", "Gramática"], ["sent", "Frases"], ["verbs", "Verbos"]];
  view().innerHTML = `<h1>Practicar</h1><div class="seg" id="kinds">${kinds.map(k => `<button data-k="${k[0]}" class="${c.kind === k[0] ? "on" : ""}">${k[1]}</button>`).join("")}</div>
    <div id="opts"></div>
    <div class="label">Cantidad</div><div class="chips" id="counts">${[10, 20, 40, "Todas"].map(n => `<button class="chip ${c.count === n ? "on" : ""}" data-n="${n}">${n}</button>`).join("")}</div>
    <div class="card link row nowrap mt2" id="pexam"><span style="font-size:28px">📝</span><div class="grow"><b>Simulacro de examen</b><div class="small muted">Las 5 partes del examen de diciembre, con nota final.</div></div><span>→</span></div>
    <div class="startbar"><div class="card"><div class="grow"><b id="pcount" style="font-size:20px">0</b> <span class="muted small" id="plabel"></span></div><button class="btn" id="go">Empezar</button></div></div>`;
  $$("#kinds button").forEach(b => b.onclick = () => { c.kind = b.dataset.k; save(); PAGES.practicar(); });
  $$("#counts [data-n]").forEach(b => b.onclick = () => { c.count = b.dataset.n === "Todas" ? "Todas" : +b.dataset.n; save(); PAGES.practicar(); });
  $("#pexam").onclick = () => go("#/examen");
  const o = $("#opts");
  const lessonChips = () => {
    const sel = new Set(c.lessons);
    return `<div class="label">Lecciones</div><div class="chips"><button class="chip ${sel.size === allLessons.length ? "on" : ""}" data-l="*">Todas</button>${S.data.lessons.units.map(u => `<button class="chip ${u.lessons.every(l => sel.has(l.id)) ? "on" : ""}" data-u="${u.n}">Unidad ${u.n}</button>`).join("")}</div>
      <div class="chips mt">${S.lessons.map(l => `<button class="chip sm ${sel.has(l.id) ? "on" : ""}" data-l="${l.id}" title="${esc(l.es)}">${l.id}</button>`).join("")}</div>`;
  };
  const bindLessons = () => $$("[data-l],[data-u]", o).forEach(b => b.onclick = () => {
    let sel = new Set(c.lessons);
    if (b.dataset.l === "*") sel = sel.size === allLessons.length ? new Set() : new Set(allLessons);
    else if (b.dataset.u) { const us = S.data.lessons.units.find(u => u.n === b.dataset.u).lessons.map(l => l.id); const on = us.every(x => sel.has(x)); us.forEach(x => on ? sel.delete(x) : sel.add(x)); }
    else sel.has(b.dataset.l) ? sel.delete(b.dataset.l) : sel.add(b.dataset.l);
    c.lessons = [...sel]; save(); PAGES.practicar();
  });
  let pool = [], build = null, label = "";
  if (c.kind === "vocab") {
    o.innerHTML = `<div class="label">Modo</div><div class="modes">${VMODES.map(m => `<button class="mode ${c.vmode === m[0] ? "on" : ""}" data-m="${m[0]}"><span class="e">${m[1]}</span><b>${m[2]}</b><span>${m[3]}</span></button>`).join("")}</div>${lessonChips()}`;
    $$("[data-m]", o).forEach(b => b.onclick = () => { c.vmode = b.dataset.m; save(); PAGES.practicar(); });
    bindLessons();
    const sel = new Set(c.lessons);
    pool = S.data.vocab.filter(s => sel.has(s.lesson)).flatMap(s => s.items.map(i => S.byKey["v:" + i.id]));
    if (c.vmode === "dict") pool = pool.filter(i => simpleRu(i) && i.a); if (c.vmode === "stress") pool = pool.filter(stressable); if (c.vmode === "pron") pool = pool.filter(simpleRu);
    label = "palabras"; build = d => vocabSteps(d, c.vmode);
  } else if (c.kind === "gram") {
    const sel = new Set(c.gsecs);
    const groups = [...S.data.lessons.units.map(u => ({ t: `Unidad ${u.n}`, secs: S.data.gram.filter(g => g.lesson && g.lesson[0] === u.n).map(g => g.section) })), ...S.data.lessons.topics.map(t => ({ t: t.t, secs: t.gram }))].filter(g => g.secs.length);
    o.innerHTML = `<div class="label">Temas</div><div class="chips"><button class="chip ${sel.size === allG.length ? "on" : ""}" data-gs="*">Todos</button>${groups.map((g, i) => `<button class="chip ${g.secs.every(s => sel.has(s)) ? "on" : ""}" data-gg="${i}">${esc(g.t)}</button>`).join("")}</div>
      ${groups.map(g => `<div class="label">${esc(g.t)}</div><div class="chips">${g.secs.map(s => { const n = gramOfSection(s).length; return `<button class="chip sm ${sel.has(s) ? "on" : ""}" data-gs="${esc(s)}">${esc(s.replace(/^\d\.\d\s*/, ""))} <span class="muted">${n}</span></button>`; }).join("")}</div>`).join("")}`;
    $$("[data-gs],[data-gg]", o).forEach(b => b.onclick = () => {
      let s2 = new Set(c.gsecs);
      if (b.dataset.gs === "*") s2 = s2.size === allG.length ? new Set() : new Set(allG);
      else if (b.dataset.gg) { const g = groups[+b.dataset.gg]; const on = g.secs.every(x => s2.has(x)); g.secs.forEach(x => on ? s2.delete(x) : s2.add(x)); }
      else s2.has(b.dataset.gs) ? s2.delete(b.dataset.gs) : s2.add(b.dataset.gs);
      c.gsecs = [...s2]; save(); PAGES.practicar();
    });
    pool = S.data.gram.filter(g => sel.has(g.section)).flatMap(g => g.items.map(i => S.byKey["g:" + i.id]));
    label = "preguntas"; build = d => d.map(it => ({ type: "gram", it }));
  } else if (c.kind === "sent") {
    const SM = [["build", "🔨", "Construir", "Elige la forma correcta de cada palabra"], ["order", "🧱", "Ordenar", "Pon las palabras en orden"], ["analyze", "🔍", "Analizar", "Di en qué caso está cada palabra"],
      ["listen", "🎧", "Comprender", "Escucha la frase y elige su significado"], ["dict", "✍️", "Dictado", "Escucha y escribe la frase"], ["pron", "🎤", "Repetir", "Escucha y repite la frase (micrófono)"]];
    o.innerHTML = `<div class="label">Modo</div><div class="modes">${SM.map(m => `<button class="mode ${c.smode === m[0] ? "on" : ""}" data-sm="${m[0]}"><span class="e">${m[1]}</span><b>${m[2]}</b><span>${m[3]}</span></button>`).join("")}</div>
      <p class="small muted mt">${S.data.sent.length} frases con audio, de todo el curso.</p>`;
    $$("[data-sm]", o).forEach(b => b.onclick = () => { c.smode = b.dataset.sm; save(); PAGES.practicar(); });
    pool = S.data.sent.map(x => S.byKey["s:" + x.id]);
    label = "frases";
    build = d => d.map(it => c.smode === "build" ? { type: "build", it } : c.smode === "analyze" ? { type: "build", it, analyze: true } : c.smode === "order" ? { type: "order", it } : c.smode === "listen" ? { type: "listenSent", it } : c.smode === "dict" ? { type: "dict", it, sent: true } : { type: "pron", it, sent: true });
  } else {
    const G = [["1", "1.ª conjugación (-ешь)"], ["2", "2.ª conjugación (-ишь)"], ["irr", "Irregulares"]];
    o.innerHTML = `<div class="label">Grupos de verbos</div><div class="chips">${G.map(g => `<button class="chip ${c.vg.includes(g[0]) ? "on" : ""}" data-vg="${g[0]}">${g[1]}</button>`).join("")}</div>
      <div class="label">Tiempos</div><div class="chips"><button class="chip on" disabled>Presente</button><button class="chip ${c.past ? "on" : ""}" id="vpast">Pasado</button></div>
      <p class="small muted mt">Consulta todas las tablas en <a href="#/teoria/verbos">Teoría → Verbos</a>.</p>`;
    $$("[data-vg]", o).forEach(b => b.onclick = () => { const s2 = new Set(c.vg); s2.has(b.dataset.vg) ? s2.delete(b.dataset.vg) : s2.add(b.dataset.vg); c.vg = [...s2]; save(); PAGES.practicar(); });
    $("#vpast").onclick = () => { c.past = !c.past; save(); PAGES.practicar(); };
    const vs = S.data.verbs.filter(v => c.vg.includes(v.g));
    pool = []; vs.forEach(v => { for (let p = 0; p < (c.past ? 9 : 6); p++) pool.push(itemByKey("c:" + v.id + p)); });
    label = "formas"; build = d => d.map(it => ({ type: "conj", it }));
  }
  $("#pcount").textContent = pool.length; $("#plabel").textContent = label + " disponibles";
  $("#go").disabled = pool.length < (c.kind === "sent" ? 1 : 3) || (c.kind === "vocab" && c.vmode === "match" && pool.length < 6);
  $("#go").onclick = () => {
    let d = shuffle(pool);
    if (c.kind === "vocab") { const due = d.filter(i => isDue(keyOf(i))); const rest = d.filter(i => !isDue(keyOf(i))); d = [...due, ...rest]; }
    const n = c.count === "Todas" ? d.length : c.kind === "vocab" && c.vmode === "match" ? c.count + 4 : c.count;
    startRun(shuffle(build(d.slice(0, n))), { mode: c.kind === "vocab" ? c.vmode : c.kind, back: "#/practicar", noSrs: (c.kind === "vocab" && c.vmode === "pron") || (c.kind === "sent" && c.smode === "pron") });
  };
};

/* ================= TEORÍA ================= */
PAGES.teoria = ([sub, id]) => {
  if (sub === "alfabeto") return pageAlphabet();
  if (sub === "tablas") return pageTables();
  if (sub === "verbos") return id ? pageVerb(id) : pageVerbs();
  view().innerHTML = `<h1>Teoría</h1><p class="muted">Todo lo que necesitas consultar, con audio.</p>
    <div class="grid g2 mt">
      <a class="card link tile" href="#/teoria/alfabeto"><div class="ic">🔤</div><b>Alfabeto y pronunciación</b><span class="small muted">Las 33 letras con audio y las 12 reglas para pronunciar bien</span></a>
      <a class="card link tile" href="#/teoria/tablas"><div class="ic">📋</div><b>Tablas de gramática</b><span class="small muted">Los 6 casos, terminaciones, pronombres y más</span></a>
      <a class="card link tile" href="#/teoria/verbos"><div class="ic">⚙️</div><b>Verbos</b><span class="small muted">${S.data.verbs.length} verbos conjugados con audio</span></a>
      <a class="card link tile" href="#/hablar/monologos"><div class="ic">📜</div><b>Monólogos modelo</b><span class="small muted">Textos para el examen oral, con audio</span></a>
    </div>`;
};
function pageAlphabet() {
  const A = S.data.alpha;
  view().innerHTML = `<button class="back" onclick="go('#/teoria')">← Teoría</button><h1>Alfabeto y pronunciación</h1>
    <p class="muted">Toca una letra para oír un ejemplo. Debajo tienes las reglas que hacen que el ruso suene como suena.</p>
    <div class="abc mt">${A.alpha.map((a, i) => `<div class="letter" data-a="${i}"><div class="L">${esc(a.U)} <small>${esc(a.l)}</small></div><div class="ex ru">${ruHTML(a.ex)}</div><div class="snd">${esc(a.snd)}</div></div>`).join("")}</div>
    <div class="card mt" id="adetail"><p class="muted center" style="margin:0">Toca una letra 👆</p></div>
    <h2 class="mt2">12 reglas de pronunciación</h2>
    <div class="grid g2">${A.rules.map((r, i) => `<div class="card rule"><h3>${i + 1}. ${esc(r.t)}</h3><p class="small muted" style="margin:0">${esc(r.d)}</p>
      <div class="exs">${r.ex.map(e => `<span class="exw" data-clip="x:${e.a}"><span class="ru">${ruHTML(e.ru)}</span><span class="tiny muted">${esc(e.tr)} · ${esc(e.es)}</span></span>`).join("")}</div></div>`).join("")}</div>
    <div class="card mt2"><h3>Cómo leer la «pronunciación aproximada»</h3><p class="small muted" style="margin:0">Debajo de cada palabra verás algo como <i>malakó</i>. La tilde marca la sílaba fuerte. <b>j</b> = j española · <b>zh</b> = «ll» argentina · <b>sh</b> = sh inglesa · <b>ts</b> = ts · <b>y</b> = sonido ы · <b>'</b> = consonante suave. Es una ayuda: lo más importante es escuchar el audio.</p></div>`;
  $$("[data-a]").forEach(el => el.onclick = () => {
    const a = A.alpha[+el.dataset.a];
    $("#adetail").innerHTML = `<div class="row nowrap"><div style="font-size:54px;font-weight:850;line-height:1">${esc(a.U)}${esc(a.l)}</div><div class="grow"><div class="ru-mid">${ruHTML(a.ex)}</div><div class="tr">${esc(a.tr)}</div><div>${esc(a.es)}</div><div class="small muted mt">${esc(a.snd)}</div></div>${playBtn(`data-clip="x:${a.a}"`, true)}</div>`;
    bindPlays($("#adetail")); sayClip(a.a);
  });
  bindPlays(view());
}
function pageTables() {
  view().innerHTML = `<button class="back" onclick="go('#/teoria')">← Teoría</button><h1>Tablas de gramática</h1><p class="muted">Casos, terminaciones, pronombres y verbos. Toca un tema para ir directo.</p><div class="toc" id="toc"></div><div class="card ref" id="ref">${S.data.tabla}</div>`;
  const hs = $$("#ref h3");
  $("#toc").innerHTML = hs.map((h, i) => { h.id = "t" + i; return `<a class="chip sm" href="#" data-t="t${i}">${esc(h.textContent)}</a>`; }).join("");
  $$("#toc [data-t]").forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.t).scrollIntoView({ behavior: "smooth", block: "start" }); });
  wrapTables($("#ref"));
}
function pageVerbs() {
  const G = { "1": "1.ª conjugación", "2": "2.ª conjugación", irr: "Irregulares" };
  const draw = q => {
    const nq = normRu(q || ""), eq = normEs(q || "");
    const list = S.data.verbs.filter(v => !q || normRu(v.inf).includes(nq) || normEs(v.es).includes(eq));
    $("#vlist").innerHTML = ["1", "2", "irr"].map(g => { const vs = list.filter(v => v.g === g); return vs.length ? `<div class="label">${G[g]}</div><div class="card tight list">${vs.map(v => `<a class="li click" href="#/teoria/verbos/${v.id}" style="color:inherit;text-decoration:none"><span class="gtag g${v.g}">${v.g === "irr" ? "irr" : v.g + ".ª"}</span><div class="grow"><span class="ru" style="font-size:17px">${ruHTML(v.inf)}</span> <span class="muted small">— ${esc(v.es)}</span></div><span class="muted">›</span></a>`).join("")}</div>` : ""; }).join("") || `<p class="muted">No hay verbos con «${esc(q)}».</p>`;
  };
  view().innerHTML = `<button class="back" onclick="go('#/teoria')">← Teoría</button><h1>Verbos</h1>
    <div class="card"><b>¿1.ª o 2.ª conjugación?</b><p class="small muted" style="margin:6px 0 0">1.ª: -ю/-у, -ешь, -ет, -ем, -ете, -ют/-ут (работать → работаешь). 2.ª: -ю/-у, -ишь, -ит, -им, -ите, -ят/-ат (говорить → говоришь). Casi todos los verbos en <b>-ить</b> son de la 2.ª.</p></div>
    <div class="row mt"><input class="in grow" id="vq" placeholder="Buscar: идти, comer, ver…" autocomplete="off"><button class="btn" id="vprac">Practicar</button></div><div id="vlist"></div>`;
  $("#vq").oninput = e => draw(e.target.value);
  $("#vprac").onclick = () => startRun(conjSteps(S.data.verbs, 20), { mode: "conj", back: "#/teoria/verbos" });
  draw("");
}
function pageVerb(id) {
  const v = S.verbById[id]; if (!v) { go("#/teoria/verbos"); return; }
  view().innerHTML = `<button class="back" onclick="go('#/teoria/verbos')">← Verbos</button>
    <div class="row nowrap"><div class="grow"><span class="gtag g${v.g}">${v.g === "irr" ? "irregular" : v.g + ".ª conjugación"}</span><h1 class="ru" style="margin:8px 0 0">${ruHTML(v.inf)}</h1>${trHTML(v)}<div class="muted">${esc(v.es)}</div></div></div>
    ${v.note ? `<div class="banner mt" style="background:var(--pri-soft);border-color:transparent"><span>💡</span><span>${esc(v.note)}</span></div>` : ""}
    <div class="grid g2 mt">
      <div class="card"><div class="sec-h"><h3 style="margin:0">${esc(v.tense)}</h3>${playBtn(`data-clip="x:${v.ap}"`)}</div><table class="ctable">${v.pres.map((f, i) => `<tr><td>${esc(PRON[i])}</td><td class="ru">${ruHTML(f)}</td></tr>`).join("")}</table></div>
      <div class="card"><div class="sec-h"><h3 style="margin:0">Pasado</h3>${playBtn(`data-clip="x:${v.apa}"`)}</div><table class="ctable">${v.past.map((f, i) => `<tr><td>${esc(PRON_PAST[i])}</td><td class="ru">${ruHTML(f)}</td></tr>`).join("")}</table>
        <p class="tiny muted mt">El pasado concuerda con el género: я / ты <b>${esc(stripAcc(v.past[0]))}</b> (hombre), я / ты <b>${esc(stripAcc(v.past[1]))}</b> (mujer).</p></div>
    </div>
    <button class="btn wide mt" id="vone">Practicar este verbo</button>`;
  bindPlays(view());
  $("#vone").onclick = () => startRun(conjSteps([v], 9), { mode: "conj", back: `#/teoria/verbos/${v.id}` });
}

/* ================= PROGRESO ================= */
PAGES.progreso = () => {
  const keys = Object.keys(S.srs).filter(k => itemByKey(k));
  const answers = keys.reduce((a, k) => a + S.srs[k][2] + S.srs[k][3], 0), right = keys.reduce((a, k) => a + S.srs[k][2], 0);
  const vk = keys.filter(k => k.startsWith("v:"));
  const days = lastDays(14), mx = Math.max(1, ...days.map(d => d.n));
  const due = dueKeys().length;
  const ex = (S.prefs.ex || []).slice(-5).reverse();
  view().innerHTML = `<h1>Mi progreso</h1>
    ${S.user ? "" : `<div class="banner"><span>☁️</span><div class="grow">Este progreso está guardado solo en este dispositivo. <a href="#" id="preg">Crea una cuenta</a> para guardarlo en la nube.</div></div>`}
    <div class="grid g4 mt">
      <div class="card stat"><div class="v">🔥 ${streak()}</div><div class="k">Racha de días</div></div>
      <div class="card stat"><div class="v">${vk.filter(mastered).length}</div><div class="k">Palabras dominadas</div></div>
      <div class="card stat"><div class="v">${vk.filter(seen).length}</div><div class="k">Palabras vistas</div></div>
      <div class="card stat"><div class="v">${answers ? Math.round(right / answers * 100) : 0}%</div><div class="k">Aciertos (${answers} resp.)</div></div>
    </div>
    <div class="card mt"><div class="sec-h"><h2>Últimos 14 días</h2><span class="small muted">Meta diaria: ${S.prefs.goal}</span></div>
      <div class="chart">${days.map(d => `<div class="c" title="${d.n} respuestas"><i class="${d.n ? "" : "zero"}" style="height:${Math.round(d.n / mx * 100)}%"></i><span>${"DLMXJVS"[d.d.getDay()]}</span></div>`).join("")}</div></div>
    <div class="card mt row nowrap"><div class="grow"><b>${due} ${plural(due, "tarjeta pendiente", "tarjetas pendientes")}</b><div class="small muted">Lo que la web te pide repasar hoy.</div></div><button class="btn" id="prev" ${due ? "" : "disabled"}>Repasar</button></div>
    <h2 class="mt2">Por lección</h2>
    <div class="card">${S.lessons.map(l => { const s = lessonStats(l.id); return `<a class="li click" href="#/leccion/${l.id}" style="color:inherit;text-decoration:none;display:block"><div class="row nowrap"><b style="width:40px">${l.id}</b><div class="grow"><div class="small ru">${ruHTML(l.ru)}</div><div class="bar2 mt" style="margin-top:6px"><i class="m" style="width:${s.total ? s.mastered / s.total * 100 : 0}%"></i><i class="l" style="width:${s.total ? (s.seen - s.mastered) / s.total * 100 : 0}%"></i></div></div><span class="small muted" style="width:52px;text-align:right">${s.total ? Math.round(s.mastered / s.total * 100) : 0}%</span></div></a>`; }).join("")}
      <p class="tiny muted mt">Verde: dominado (lo recuerdas a una semana o más). Azul: visto, todavía aprendiendo.</p></div>
    ${ex.length ? `<h2 class="mt2">Simulacros</h2><div class="card">${ex.map(e => `<div class="score-row"><span>${new Date(e.at * 1000).toLocaleDateString("es", { day: "numeric", month: "short" })}</span><b>${e.score}%</b></div>`).join("")}</div>` : ""}
    <div class="mt2"><button class="btn danger sm" id="reset">Borrar mi progreso</button></div>`;
  if ($("#preg")) $("#preg").onclick = e => { e.preventDefault(); authModal("register"); };
  $("#prev").onclick = () => startRun(reviewSteps(dueKeys(), 20), { mode: "review", back: "#/progreso" });
  $("#reset").onclick = async () => {
    if (!(await confirmBox("¿Borrar tu progreso?", "Se eliminarán tus estadísticas y repasos. No se puede deshacer.", "Borrar", true))) return;
    if (S.user) { try { await api("/api/reset", {}); } catch (e) { toast(e.message); return; } }
    S.srs = {}; S.sessions = []; saveLocalProgress(); store.del("srs2"); store.del("sess2"); toast("Progreso borrado"); route();
  };
};

PAGES.referencia = () => go("#/teoria/tablas");

/* ================= AJUSTES ================= */
PAGES.ajustes = () => {
  const p = S.prefs;
  const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span></span></label>`;
  view().innerHTML = `<h1>Ajustes</h1>
    <div class="card settings">
      <div class="label" style="margin-top:0">Audio</div>
      <div class="li"><div><b>Voz</b><div class="small muted">Las dos hablan ruso estándar, claro y despacio.</div></div><div class="chips"><button class="chip ${p.voice === "irina" ? "on" : ""}" data-voice="irina">👩 Irina</button><button class="chip ${p.voice === "ruslan" ? "on" : ""}" data-voice="ruslan">👨 Ruslán</button></div></div>
      <div class="li"><div><b>Velocidad</b></div><div class="chips">${[[1, "Normal"], [0.85, "Lenta"], [0.7, "Muy lenta"]].map(([v, t]) => `<button class="chip ${p.speed === v ? "on" : ""}" data-speed="${v}">${t}</button>`).join("")}</div></div>
      <div class="li"><div><b>Efectos de sonido</b><div class="small muted">Al acertar o fallar.</div></div>${sw("ssfx", p.sfx)}</div>
      <div class="label">Aprendizaje</div>
      <div class="li"><div><b>Pronunciación aproximada</b><div class="small muted">Ej.: молоко́ → <i>malakó</i></div></div>${sw("str", p.tr)}</div>
      <div class="li"><div><b>Meta diaria</b><div class="small muted">Respuestas por día.</div></div><div class="chips">${[10, 20, 40, 60].map(g => `<button class="chip ${p.goal === g ? "on" : ""}" data-goal="${g}">${g}</button>`).join("")}</div></div>
      <div class="label">Apariencia</div>
      <div class="li"><div><b>Tema</b></div><div class="chips">${[["auto", "Automático"], ["light", "☀️ Claro"], ["dark", "🌙 Oscuro"]].map(([v, t]) => `<button class="chip ${p.theme === v ? "on" : ""}" data-th="${v}">${t}</button>`).join("")}</div></div>
    </div>
    <div class="card mt">${S.user ? `<b>Cuenta</b><p class="small muted">Conectado como @${esc(S.user.username)}. Tus ajustes y textos se guardan en la nube.</p><div class="row"><button class="btn line sm" id="spw">Cambiar contraseña</button><button class="btn line sm" id="sout">Cerrar sesión</button></div>`
      : `<b>Cuenta</b><p class="small muted">Sin cuenta, todo se guarda solo en este dispositivo.</p><div class="row"><button class="btn sm" id="sreg">Crear cuenta</button><button class="btn line sm" id="slog">Entrar</button></div>`}</div>
    <a class="card link row nowrap mt" href="#/progreso"><span style="font-size:24px">📈</span><div class="grow"><b>Mi progreso</b><div class="small muted">Racha, palabras dominadas y actividad.</div></div><span>→</span></a>
    <p class="tiny muted center mt2">Versión ${esc(APP_V)} · Audio generado por computadora y verificado automáticamente. Ante la duda, sigue a tu profesora.</p>`;
  $$("[data-voice]").forEach(b => b.onclick = () => { p.voice = b.dataset.voice; savePrefs(); play(audioUrl("w", S.data.vocab[0].items[2].id)); PAGES.ajustes(); });
  $$("[data-speed]").forEach(b => b.onclick = () => { p.speed = +b.dataset.speed; savePrefs(); play(audioUrl("w", S.data.vocab[0].items[2].id)); PAGES.ajustes(); });
  $$("[data-goal]").forEach(b => b.onclick = () => { p.goal = +b.dataset.goal; savePrefs(); PAGES.ajustes(); });
  $$("[data-th]").forEach(b => b.onclick = () => { p.theme = b.dataset.th; savePrefs(); PAGES.ajustes(); });
  $("#ssfx").onchange = e => { p.sfx = e.target.checked; savePrefs(); if (p.sfx) sfx("ok"); };
  $("#str").onchange = e => { p.tr = e.target.checked; savePrefs(); };
  if ($("#spw")) $("#spw").onclick = passwordModal;
  if ($("#sout")) $("#sout").onclick = logout;
  if ($("#sreg")) $("#sreg").onclick = () => authModal("register");
  if ($("#slog")) $("#slog").onclick = () => authModal("login");
};
