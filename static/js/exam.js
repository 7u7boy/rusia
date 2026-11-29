"use strict";
/* Ruso A1 · v2 — simulacro de examen */
const EXAM_PARTS = [
  ["lex", "📚", "Léxico y gramática", "15 preguntas de todo el curso"],
  ["aud", "🎧", "Audición", "6 audios: preguntas y frases"],
  ["read", "📖", "Lectura", "Un texto y 4 preguntas"],
  ["write", "✍️", "Escritura", "Un texto corto, comparado con un modelo"],
  ["oral", "🗣️", "Oral", "5 preguntas y un monólogo"],
];
PAGES.examen = () => {
  const ex = (S.prefs.ex || []).slice(-5).reverse();
  const d = daysTo(EXAM_DATE);
  view().innerHTML = `<button class="back" onclick="go('#/practicar')">← Practicar</button><h1>Simulacro de examen</h1>
    <p class="muted">Como el examen de ${d > 0 && d < 45 ? `mediados de diciembre (faltan ~${d} días)` : "final de nivel A1"}: léxico y gramática, audición, lectura, escritura y oral. Dura unos 20–25 minutos.</p>
    <div class="card list">${EXAM_PARTS.map((p, i) => `<div class="li"><span style="font-size:24px">${p[1]}</span><div class="grow"><b>${i + 1}. ${p[2]}</b><div class="small muted">${p[3]}</div></div></div>`).join("")}</div>
    <div class="banner mt" style="background:var(--pri-soft);border-color:transparent"><span>💡</span><span class="small">Para la parte oral necesitas hablar en voz alta. Busca un lugar tranquilo. Si puedes, usa auriculares.</span></div>
    <button class="btn wide mt" id="exgo">Empezar el simulacro</button>
    <div class="row mt">${EXAM_PARTS.map(p => `<button class="chip sm" data-part="${p[0]}">${p[1]} Solo ${p[2].toLowerCase()}</button>`).join("")}</div>
    ${ex.length ? `<h2 class="mt2">Tus últimos simulacros</h2><div class="card">${ex.map(e => `<div class="score-row"><span>${new Date(e.at * 1000).toLocaleDateString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span><span class="small muted">${(e.parts || []).map(p => p[0] + " " + p[1] + "%").join(" · ")}</span><b>${e.score}%</b></div>`).join("")}</div>` : ""}`;
  $("#exgo").onclick = () => examRun(EXAM_PARTS.map(p => p[0]));
  $$("[data-part]").forEach(b => b.onclick = () => examRun([b.dataset.part]));
};

function examRun(parts) {
  const E = { parts, i: 0, res: [] };
  const nextPart = () => {
    if (E.i >= E.parts.length) return examResults(E);
    const p = E.parts[E.i++];
    ({ lex: partLex, aud: partAud, read: partRead, write: partWrite, oral: partOral }[p])(score => { E.res.push([p, score]); nextPart(); }, E);
  };
  nextPart();
}
const partTitle = (E, key) => { const p = EXAM_PARTS.find(x => x[0] === key); return `${p[1]} Parte ${E.i}/${E.parts.length}: ${p[2]}`; };
function examIntro(E, key, text, onGo) {
  document.body.classList.add("focus");
  view().innerHTML = `<div class="runner"><div class="steps">${E.parts.map((p, i) => `<i class="${i < E.i - 1 ? "done" : i === E.i - 1 ? "on" : ""}"></i>`).join("")}</div>
    <div class="card qcard center"><div style="font-size:54px">${EXAM_PARTS.find(x => x[0] === key)[1]}</div><h2>${esc(partTitle(E, key))}</h2><p class="muted">${text}</p></div>
    <div class="after"><div class="row nowrap"><button class="btn line grow" id="exq">Salir</button><button class="btn grow" id="exs">Empezar</button></div></div></div>`;
  $("#exq").onclick = async () => { if (await confirmBox("¿Salir del simulacro?", "Perderás el resultado de este intento.", "Salir", true)) { document.body.classList.remove("focus"); go("#/examen"); } };
  $("#exs").onclick = onGo;
}
function partLex(done, E) {
  examIntro(E, "lex", "Elige la respuesta correcta. Hay preguntas de gramática y de vocabulario de todas las unidades.", () => {
    const gram = sample(S.data.gram.filter(g => g.lesson || /casos|Declinación|Pronombres|Verbos: conj/.test(g.section)).flatMap(g => g.items.map(i => S.byKey["g:" + i.id])), 10).map(it => ({ type: "gram", it }));
    const voc = sample(vocabPool().filter(i => !/[()…]/.test(i.ru)), 5).map(it => ({ type: "mcq", it, dir: "es-ru" }));
    startRun(shuffle(gram.concat(voc)), { mode: "exam", exam: true, onFinish: r => done(Math.round(r.right / r.results.length * 100)) });
  });
}
EX.oralq = ({ it, others }) => {
  const opts = shuffle([it.a, ...others]);
  shell(`<div class="prompt"><div class="center">${playBtn(`id="replay" data-clip="x:${it.qa}"`, true)}</div><p class="muted small mt">Escucha la pregunta. ¿Cuál es la respuesta correcta?</p></div>` + optionsHTML(opts.map(o => `<span class="ru">${ruHTML(o)}</span>`)), "Audición");
  sayClip(it.qa);
  bindOptions(opts.length, opts.indexOf(it.a), ok => { mark(it, ok); $("#fb").innerHTML = fbHTML(ok, `Pregunta: <b class="ru">${ruHTML(it.q)}</b>`); nextBtn(); });
};
function partAud(done, E) {
  examIntro(E, "aud", "Escucharás preguntas y frases. Puedes repetir cada audio las veces que quieras.", () => {
    const oral = S.data.speak.oral;
    const qs = sample(oral, 4).map(q => ({ type: "oralq", it: { ...q, t: "o", key: "o:" + q.id, section: "Oral" }, others: sample(oral.filter(x => x.id !== q.id && x.l !== q.l), 3).map(x => x.a) }));
    const ss = sample(S.data.sent, 2).map(x => ({ type: "listenSent", it: S.byKey["s:" + x.id] }));
    startRun(shuffle(qs.concat(ss)), { mode: "exam", exam: true, noSrs: true, onFinish: r => done(Math.round(r.right / r.results.length * 100)) });
  });
}
EX.readq = ({ it, text, first }) => {
  const opts = shuffle([it.a, ...it.o]);
  shell(`<details class="fold" ${first ? "open" : ""}><summary class="ru">${ruHTML(text.ru)}</summary><div class="reading">${text.s.map(s => `<span class="ru">${ruHTML(s.ru)}</span> `).join("")}</div>
    <div class="row">${playBtn(`id="tplay"`)}<span class="small muted">Escuchar el texto</span></div></details>
    <div class="q mt">${ruHTML(it.q)}</div>` + optionsHTML(opts.map(o => `<span class="ru">${ruHTML(o)}</span>`)), "Lectura");
  $("#tplay").onclick = e => { e.stopPropagation(); playSeq(text.s.map(s => s.a)); };
  bindOptions(opts.length, opts.indexOf(it.a), ok => { mark(it, ok); $("#fb").innerHTML = fbHTML(ok, ok ? "" : `Correcta: <b class="ru">${ruHTML(it.a)}</b>`); nextBtn(); });
};
function partRead(done, E) {
  examIntro(E, "read", "Lee el texto con atención y responde a las preguntas. El texto queda disponible arriba.", () => {
    const t = pick(S.data.texts);
    startRun(t.q.map((q, i) => ({ type: "readq", it: { ...q, t: "r", key: "r:" + t.id + i, section: "Lectura", id: t.id + i }, text: t, first: i === 0 })), { mode: "exam", exam: true, noSrs: true, onFinish: r => done(Math.round(r.right / r.results.length * 100)) });
  });
}
const WRITE_CHECKS = ["Escribí al menos 6 frases.", "Cada frase tiene sujeto y verbo conjugado (я живу, он работает…).", "Usé bien los casos después de в / на / с / из.", "En pasado, el verbo concuerda con el género (я был / я была).", "Revisé la ortografía y las mayúsculas."];
function partWrite(done, E) {
  examIntro(E, "write", "Escribe un texto corto en ruso (6–8 frases). Después lo comparas con un modelo y te autoevalúas.", () => {
    const w = pick(S.data.speak.writing);
    view().innerHTML = `<div class="runner"><div class="steps">${E.parts.map((p, i) => `<i class="${i < E.i - 1 ? "done" : i === E.i - 1 ? "on" : ""}"></i>`).join("")}</div>
      <div class="card"><div class="cat">Escritura</div><div class="ru-mid" style="font-size:21px">${ruHTML(w.t)}</div><div class="muted small mt">${esc(w.es)}</div>
        <textarea class="in mt" id="wt" lang="ru" placeholder="Пиши́ здесь…" spellcheck="false"></textarea><div class="small muted" id="wc">0 palabras</div>${kbHTML()}</div>
      <div class="after"><button class="btn wide" id="wdone">Terminé</button></div></div>`;
    const ta = $("#wt"); bindKb(ta);
    ta.oninput = () => { $("#wc").textContent = ta.value.trim().split(/\s+/).filter(Boolean).length + " palabras"; };
    $("#wdone").onclick = () => {
      const mine = ta.value.trim();
      view().innerHTML = `<div class="runner"><div class="card"><div class="cat">Compara tu texto</div>
        <div class="label">Tu texto</div><div class="reading" style="white-space:pre-wrap">${esc(mine) || "<span class='muted'>(vacío)</span>"}</div>
        <div class="label">Texto modelo</div><div class="reading ru">${ruHTML(w.model)}</div>
        <div class="label">Autoevaluación</div><div class="checklist">${WRITE_CHECKS.map((c, i) => `<label><input type="checkbox" data-c="${i}"> <span>${esc(c)}</span></label>`).join("")}</div></div>
        <div class="after"><button class="btn wide" id="wnext">Continuar</button></div></div>`;
      $("#wnext").onclick = () => { const n = $$("[data-c]:checked").length; done(mine ? Math.round(n / WRITE_CHECKS.length * 100) : 0); };
    };
  });
}
function partOral(done, E) {
  examIntro(E, "oral", "Primero 5 preguntas: respóndelas en voz alta. Después, un monólogo al azar.", () => {
    oralRun(sample(S.data.speak.oral, 5), {
      title: "Examen oral", onDone: res => {
        const qScore = res.length ? Math.round(res.filter(r => r.ok).length / 5 * 100) : 0;
        const topics = [...S.data.speak.mono.map(m => ({ id: m.id, t: m.ru })), ...Object.entries(myTexts()).map(([id, m]) => ({ id, t: m.t, my: true }))];
        const tp = pick(topics);
        let rec = null, t0 = 0, timer = null;
        document.body.classList.add("focus");
        view().innerHTML = `<div class="runner"><div class="card center"><div class="cat">Monólogo</div><p class="muted">Tu tema es:</p><div class="ru-mid">${tp.my ? esc(tp.t) : ruHTML(tp.t)}</div>
          <p class="small muted mt">Habla 1–2 minutos sin mirar el texto. Si quieres, grábate.</p><div class="timer" id="tm">0:00</div>
          <button class="mic" id="omic" aria-label="Grabar">${ICON.mic}</button><div id="oout"></div></div>
          <div class="after"><div class="label">¿Cómo te salió?</div><div class="row nowrap"><button class="btn danger grow" data-s="30">Mal</button><button class="btn warn grow" data-s="65">Regular</button><button class="btn ok grow" data-s="100">Bien</button></div></div></div>`;
        t0 = Date.now(); timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); if ($("#tm")) $("#tm").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); else clearInterval(timer); }, 250);
        $("#omic").onclick = async () => {
          try {
            if (!rec) { rec = await startRecording(); $("#omic").classList.add("live"); }
            else { const url = await rec.stop(); rec = null; $("#omic").classList.remove("live"); if (url) $("#oout").innerHTML = `<audio controls src="${url}" style="width:100%"></audio>`; }
          } catch (e) { rec = null; toast(e.message || "No se pudo grabar"); }
        };
        $$("[data-s]").forEach(b => b.onclick = () => { clearInterval(timer); if (rec) rec.stop(); done(Math.round(qScore * 0.5 + (+b.dataset.s) * 0.5)); });
      },
    });
  });
}
function examResults(E) {
  document.body.classList.remove("focus");
  const score = E.res.length ? Math.round(E.res.reduce((a, r) => a + r[1], 0) / E.res.length) : 0;
  const names = Object.fromEntries(EXAM_PARTS.map(p => [p[0], p[2]]));
  const short = { lex: "Léx", aud: "Aud", read: "Lect", write: "Escr", oral: "Oral" };
  if (E.parts.length === EXAM_PARTS.length) { S.prefs.ex = (S.prefs.ex || []).concat([{ at: nowSec(), score, parts: E.res.map(r => [short[r[0]], r[1]]) }]).slice(-20); savePrefs(); }
  const tips = { lex: "Repasa la gramática por lección en Curso.", aud: "Practica «Comprender» en Frases y las preguntas del oral sin texto.", read: "Lee los textos en voz alta y busca las palabras nuevas.", write: "Escribe cada día 5 frases sobre tu rutina y compáralas con los modelos.", oral: "Ensaya tus monólogos en el modo Memorizar y grábate." };
  const weak = E.res.filter(r => r[1] < 70);
  view().innerHTML = `<div class="runner"><div class="card result"><div class="cat">Resultado del simulacro</div><div class="big" style="margin:10px 0">${score}%</div>
    <p class="muted">${score >= 85 ? "¡Estás listo para el examen! 🎉" : score >= 65 ? "Vas bien. Repasa las partes más flojas. 💪" : "Te falta práctica: sigue el plan de abajo. 🌱"}</p>
    <div style="text-align:left">${E.res.map(r => `<div class="score-row"><span>${esc(names[r[0]])}</span><div style="width:40%">${pctBar(r[1] / 100, r[1] >= 70 ? "ok" : "")}</div><b>${r[1]}%</b></div>`).join("")}</div>
    ${weak.length ? `<div class="label" style="text-align:left">Qué repasar</div><div style="text-align:left">${weak.map(r => `<div class="xrow"><span>${esc(names[r[0]])}</span><span>${esc(tips[r[0]])}</span></div>`).join("")}</div>` : ""}
    <div class="row nowrap mt2"><button class="btn grow" id="exagain">Otro simulacro</button><button class="btn line grow" id="exback">Volver</button></div></div></div>`;
  if (score >= 80) { confetti(); sfx("done"); }
  $("#exagain").onclick = () => examRun(EXAM_PARTS.map(p => p[0]));
  $("#exback").onclick = () => go("#/examen");
}
