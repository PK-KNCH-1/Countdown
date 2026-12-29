/* Learn: subjects -> topics -> a short lesson for each syllabus section. */
'use strict';
function subjectCard(s) {
  const R = Model.subject(s), e = nextExamOf(s), d = e ? daysBetween(todayISO(), e.date) : null;
  return `<a class="subj" href="#/learn/${s}">${ring(R.ready, 52, subjColor(s), `${pct(R.ready)}`)}
    <div class="grow" style="flex:1;min-width:0"><div class="h3">${esc(SUBJ[s].name)}</div><div class="t2 muted" style="font-size:13.5px;margin-top:2px">${SUBJ[s].syl || ''}${d != null ? ` · next paper in ${plural(d, 'day')}` : ''}</div></div>${icon('chev', 'chev')}</a>`;
}
Screens.learn = {
  tab: 'learn',
  render(p) {
    if (p[0] && p[1]) return lessonHTML(p[0], p[1]);
    if (p[0]) return subjectHTML(p[0]);
    const subs = studySubjects();
    const next = Model.next(subs, 4);
    return `<div class="page"><header class="page-head"><div><h1 class="h1">Learn</h1><p class="lede">Short lessons for every part of your syllabus, ordered by what earns the most marks.</p></div></header>
      <section><div class="section-head"><h2 class="h3">Best to learn next</h2></div><div class="list">${next.map((x) => `<a class="row" href="#/learn/${x.s}/${x.sec}">${dotOf(x.s)}<div class="grow"><div class="t1">${esc(x.name)}</div><div class="t2">${esc(SHORT[x.s])} · ${x.known ? `${pct(x.ready)}% ready` : 'not started yet'}</div></div>${icon('chev', 'chev')}</a>`).join('')}</div></section>
      <section class="section"><div class="section-head"><h2 class="h3">Subjects</h2></div><div class="subj-grid">${subs.map(subjectCard).join('')}</div></section></div>`;
  },
};
function subjectHTML(s) {
  const d = DATA.map[s]; if (!d) return `<div class="page">${topbar('Not found')}</div>`;
  const R = Model.subject(s), e = nextExamOf(s);
  const groups = {};
  for (const sec of d.secIds) (groups[d.secs[sec].t] = groups[d.secs[sec].t] || []).push(sec);
  const mode = App.ui.subjMode || 'topics';
  const myNotes = hasMyNotes(s);
  let body = '';
  if (mode === 'notes' && myNotes) {
    const my = DATA.my[s];
    if (!my) { Loader.need('my', s).then(() => App.rerender()); body = '<p class="muted center">Loading your notes…</p>'; }
    else body = `<div class="list">${my.chapters.map((c, i) => `<a class="row" href="#/notes/${s}/${i}"><span class="badge num">${esc(c.n)}</span><div class="grow"><div class="t1">${esc(c.title)}</div><div class="t2">${esc((c.syl || '').replace(/^Syllabus \d+: /, ''))}</div></div>${icon('chev', 'chev')}</a>`).join('')}</div>`;
  } else {
    body = Object.entries(groups).map(([t, secs]) => `<div class="topic-h">${esc(t)}. ${esc(d.topics[t] || '')}</div><div class="list">${secs.map((sec) => {
      const S = Model.sec(s, sec); const hi = d.secs[sec].w >= 100 / d.secIds.length * 1.4;
      return `<a class="row sec-row" href="#/learn/${s}/${sec}"><div class="grow"><div class="t1">${esc(sec)} ${esc(d.secs[sec].n)}</div><div class="t2">${S.known ? `${pct(S.ready)}% ready` : 'Not started'}${hi ? ' · high marks' : ''}</div></div><div class="bar">${meter(S.ready, tone(S.ready, S.known))}</div></a>`;
    }).join('')}</div>`).join('');
  }
  return `<div class="page">${topbar(SUBJ[s].name)}
    <section class="card" style="display:flex;align-items:center;gap:18px">${ring(R.ready, 76, subjColor(s), `${pct(R.ready)}%`)}
      <div><div class="h2">${esc(SUBJ[s].name)}</div><p class="lede" style="font-size:14.5px">${R.seen} of ${R.total} sections tried${e ? ` · ${esc(e.title)} on ${fmtDate(e.date)}` : ''}</p>
      <div class="btn-row" style="margin-top:10px"><button class="btn sm" data-act="learn-next" data-s="${s}">Learn the next topic</button><button class="btn sm ghost" data-go="practice/${s}">Practise</button></div></div></section>
    ${myNotes ? `<div style="margin:20px 0 0"><div class="seg" role="group"><button aria-pressed="${mode !== 'notes'}" data-act="subj-mode" data-m="topics">Syllabus</button><button aria-pressed="${mode === 'notes'}" data-act="subj-mode" data-m="notes">My notes</button></div></div>` : ''}
    ${body}</div>`;
}
Actions['subj-mode'] = (d) => { App.ui.subjMode = d.m; App.rerender(); };
Actions['learn-next'] = (d) => { const x = Model.next([d.s], 1)[0]; if (x) App.go(`learn/${x.s}/${x.sec}`); };

/* ---------- lesson ---------- */
const STEPS = ['Understand', 'Recall', 'Check'];
function lessonHTML(s, sec) {
  const d = DATA.map[s]; const x = d && d.secs[sec];
  if (!x) return `<div class="page">${topbar('Not found')}<p>That section is not in the syllabus map.</p></div>`;
  const key = `${s}/${sec}`;
  if (!App.ui.lesson || App.ui.lesson.key !== key) App.ui.lesson = { key, step: 0, card: 0, flip: false, known: 0, hide: false };
  const L = App.ui.lesson;
  const need = [Loader.need('notes', s)]; if (hasDeck(s)) need.push(Loader.need('deck', s)); need.push(Loader.need('prac', s)); if (hasMyNotes(s)) need.push(Loader.need('my', s));
  const ready = DATA.notes[s] && DATA.prac[s] && (!hasDeck(s) || DATA.deck[s]) && (!hasMyNotes(s) || DATA.my[s]);
  if (!ready) { Promise.all(need).then(() => App.rerender()); return `<div class="page">${topbar(x.n)}<p class="muted center" style="margin-top:40px">Opening the lesson…</p></div>`; }
  const S = Model.sec(s, sec);
  const steps = `<div class="steps" role="tablist">${STEPS.map((n, i) => `<button role="tab" class="${i === L.step ? 'on' : i < L.step ? 'done' : ''}" aria-selected="${i === L.step}" data-act="step" data-i="${i}">${i + 1}. ${n}</button>`).join('')}</div>`;
  let body = '';
  if (L.step === 0) body = understandHTML(s, sec, L);
  else if (L.step === 1) body = recallHTML(s, sec, L);
  else body = checkHTML(s, sec);
  return `<div class="page">${topbar(SHORT[s])}
    <header class="lesson-head"><div class="eyebrow">${esc(sec)} · ${esc(d.topics[x.t] || '')}</div><h1 class="h1" style="margin-top:4px">${esc(x.n)}</h1>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><span class="badge ${tone(S.ready, S.known)}">${S.known ? `${pct(S.ready)}% ready` : 'Not started'}</span>${x.w >= 100 / d.secIds.length * 1.4 ? '<span class="badge accent">High marks</span>' : ''}${x.core < 0.5 ? '<span class="badge">Mostly Extended</span>' : ''}</div>
      ${steps}</header>${body}</div>`;
}
function understandHTML(s, sec, L) {
  const html = (DATA.notes[s] || {})[sec] || '';
  const pts = DATA.map[s].secs[sec].p;
  const my = (DATA.my[s] && DATA.my[s].chapters || []).map((c, i) => ({ c, i })).filter(({ c }) => (c.secs || []).includes(sec));
  return `<section class="${L.hide ? 'hide-ans' : ''}" id="understand">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h2 class="h3">The notes</h2>
      <button class="btn quiet sm" data-act="hide-ans">${icon('eye', 'sm')} ${L.hide ? 'Show answers' : 'Test yourself'}</button></div>
    ${L.hide ? '<p class="muted" style="font-size:14px;margin:0 0 10px">The key words are hidden. Say each one, then tap to check.</p>' : ''}
    <div class="card"><div class="prose">${html ? cleanNotes(html) : '<p class="muted">Notes for this section are on the way. Use the syllabus points below.</p>'}</div></div>
    <details class="card flat" style="margin-top:12px"><summary class="h3" style="cursor:pointer">What the syllabus asks (${pts.length})</summary>
      <ul class="prose" style="margin-top:10px">${pts.map((p) => `<li>${esc(p[2])}${p[1] === 'E' ? ' <span class="badge">Extended</span>' : ''}</li>`).join('')}</ul></details>
    ${my.length ? `<div class="list" style="margin-top:12px">${my.map(({ c, i }) => `<a class="row" href="#/notes/${s}/${i}">${icon('journal')}<div class="grow"><div class="t1">Your notes: ${esc(c.title)}</div><div class="t2">Chapter ${esc(c.n)}, from your own PDF</div></div>${icon('chev', 'chev')}</a>`).join('')}</div>` : ''}
    <div class="sticky-act"><button class="btn block" data-act="step" data-i="1">Next: recall</button></div></section>`;
}
function cleanNotes(h) { return h.replace(/<svg/g, '<div class="figure"><svg').replace(/<\/svg>/g, '</svg></div>'); }
Actions['hide-ans'] = () => { App.ui.lesson.hide = !App.ui.lesson.hide; App.rerender(); };
document.addEventListener('click', (e) => { const b = e.target.closest('.hide-ans .prose b, .hide-ans .prose strong'); if (b) b.classList.toggle('rev'); });
Actions.step = (d) => { App.ui.lesson.step = Number(d.i); App.ui.lesson.flip = false; App.rerender(); window.scrollTo(0, 0); };

function lessonCards(s, sec) {
  const fromDeck = hasDeck(s) ? cardsOfSec(s, sec) : [];
  if (fromDeck.length) return fromDeck.slice(0, 12);
  // No deck: make cards from the bold terms in the notes.
  const html = (DATA.notes[s] || {})[sec] || '';
  const out = []; const re = /<li>([\s\S]*?)<\/li>/g; let m;
  while ((m = re.exec(html)) && out.length < 10) {
    const li = m[1]; const b = /<b>([^<]{2,60})<\/b>\s*[:\-–]?\s*([\s\S]+)/.exec(li);
    if (b) out.push({ id: null, q: b[1].replace(/:$/, ''), a: b[2] });
  }
  return out;
}
function recallHTML(s, sec, L) {
  const cards = lessonCards(s, sec);
  if (!cards.length) return `<div class="card empty">${grady('think', 72)}<p class="h3">No recall cards here yet</p><p class="muted">Go straight to the check.</p><button class="btn" data-act="step" data-i="2">Next: check</button></div>`;
  if (L.card >= cards.length) return `<div class="card empty">${grady(L.known >= cards.length * 0.7 ? 'proud' : 'happy', 84)}<p class="h2">${L.known} of ${cards.length} remembered</p><p class="muted">${L.known >= cards.length * 0.7 ? 'Strong recall. These cards come back less often now.' : 'The ones you missed come back tomorrow, which is exactly how memory gets built.'}</p>
    <div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="step" data-i="2">Next: check</button><button class="btn ghost" data-act="cards-again">Go again</button></div></div>`;
  const c = cards[L.card];
  const speech = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  return `<p class="eyebrow num" style="margin-bottom:10px">Card ${L.card + 1} of ${cards.length}</p>
    <div class="flip${L.flip ? ' on' : ''}" data-act="flip"><div class="flip-in">
      <div class="face"><div class="lab">Question</div><div class="q">${c.q}</div><div class="muted" style="font-size:13.5px;margin-top:16px">Answer in your head${speech ? ' or out loud' : ''}, then tap to turn over.</div></div>
      <div class="face back"><div class="lab">Answer</div><div class="a">${c.a}</div>${L.heard ? `<div class="kw">${L.heard}</div>` : ''}</div></div></div>
    ${L.flip ? `<div class="grid2" style="margin-top:14px"><button class="btn ghost" data-act="grade-card" data-g="0">Not yet</button><button class="btn" data-act="grade-card" data-g="2">I knew it</button></div>`
      : `<div class="btn-row" style="margin-top:14px"><button class="btn block" data-act="flip" style="flex:1">Show answer</button>${speech ? `<button class="btn ghost" data-act="say" aria-label="Answer out loud">${icon('mic')} Say it</button>` : ''}</div>`}`;
}
Actions.flip = () => { App.ui.lesson.flip = !App.ui.lesson.flip; App.rerender(); };
Actions['cards-again'] = () => { Object.assign(App.ui.lesson, { card: 0, known: 0, flip: false }); App.rerender(); };
Actions['grade-card'] = (d, el) => {
  const L = App.ui.lesson; const [s, sec] = L.key.split('/'); const c = lessonCards(s, sec)[L.card];
  const g = Number(d.g);
  if (c && c.id) { setRec(`q/${c.id}`, qzNext(state.quiz[c.id], g, todayISO())); bumpQuizDay(g); }
  if (g === 2) L.known++;
  L.card++; L.flip = false; L.heard = '';
  App.xp(2, null, el); App.rerender();
};
Actions.say = () => listen((text) => {
  const L = App.ui.lesson; const [s, sec] = L.key.split('/'); const c = lessonCards(s, sec)[L.card];
  const r = keywordCheck(stripHTML(c.a), text);
  L.heard = r.words.map((w) => `<span class="${w.hit ? 'hit' : ''}">${esc(w.w)}</span>`).join('');
  L.flip = true; App.rerender();
  App.toast(r.score >= 0.6 ? 'You said most of the key words.' : 'Some key words were missing. Compare with the answer.');
});

function checkHTML(s, sec) {
  const prac = (DATA.prac[s] || []).filter((q) => q.sec === sec);
  const past = Packs.ofSec(s, sec);
  const live = past.filter((q) => q.live).length;
  const sr = state.srate[`${s}/${sec}`];
  return `<div class="stack">
    <div class="list">
      <button class="row" data-act="play-prac" data-s="${s}" data-sec="${sec}" ${prac.length ? '' : 'disabled'}><span class="ic" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('bolt')}</span><div class="grow"><div class="t1">Quick questions</div><div class="t2">${prac.length ? `${plural(prac.length, 'question')} written for this section` : 'None for this section yet'}</div></div>${icon('chev', 'chev')}</button>
      ${past.length ? `<button class="row" data-act="play-past" data-s="${s}" data-sec="${sec}"><span class="ic" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('paper')}</span><div class="grow"><div class="t1">Real past-paper questions</div><div class="t2">${plural(past.length, 'question')} from 2021 to 2026${live ? `, ${live} you can tap to answer` : ''}</div></div>${icon('chev', 'chev')}</button>`
        : `<button class="row" data-go="packs"><span class="ic" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:var(--surface-2);color:var(--muted)">${icon('paper')}</span><div class="grow"><div class="t1">Real past-paper questions</div><div class="t2">${Packs.has(s) ? 'None tagged to this section' : `Add your ${SHORT[s]} past papers to answer them here`}</div></div>${icon('chev', 'chev')}</button>`}
      <button class="row" data-go="teach/${s}/${sec}"><span class="ic" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('teach')}</span><div class="grow"><div class="t1">Teach it to Grady</div><div class="t2">Explain it in your own words. The best test of understanding.</div></div>${icon('chev', 'chev')}</button>
    </div>
    <div class="card"><div class="h3">How sure do you feel about ${esc(DATA.map[s].secs[sec].n)}?</div>
      <div class="grid2" style="margin-top:12px;grid-template-columns:repeat(4,1fr)">${['Lost', 'Shaky', 'Mostly', 'Solid'].map((n, i) => `<button class="btn sm ${sr && sr.c === i ? '' : 'ghost'}" data-act="rate" data-c="${i}">${n}</button>`).join('')}</div>
      <p class="muted" style="font-size:13.5px;margin:10px 0 0">Finishing the lesson schedules a quick review in 1, 3, 7, 14 and 30 days.</p></div>
    <button class="btn block" data-act="lesson-done">Finish lesson</button></div>`;
}
Actions.rate = (d) => { const [s, sec] = App.ui.lesson.key.split('/'); setRec(`sr/${s}/${sec}`, { c: Number(d.c), d: todayISO() }); commit(); App.rerender(); };
Actions['lesson-done'] = (d, el) => {
  const [s, sec] = App.ui.lesson.key.split('/'); const cur = state.nl[`${s}/${sec}`];
  setRec(`nl/${s}/${sec}`, { d: todayISO(), n: ((cur && cur.n) || 0) + 1, k: App.ui.lesson.known || 0 });
  const plan = todaysPlan().find((t) => t.s === s && t.sec === sec && (t.kind === 'learn' || t.kind === 'review'));
  App.xp(20, plan ? plan.id : `lesson-${s}-${sec}`, el);
  App.ui.lesson = null; App.toast('Lesson finished. Grady will bring it back for a quick review.');
  App.go('today');
};
Actions['play-prac'] = (d) => startPracSession(d.s, d.sec);
Actions['play-past'] = (d) => startPastSession(Packs.ofSec(d.s, d.sec), `${DATA.map[d.s].secs[d.sec].n}`);

/* PK's own notes, chapter by chapter */
Screens.notes = {
  tab: 'learn',
  render([s, ci]) {
    const my = DATA.my[s];
    if (!my) { Loader.need('my', s).then(() => App.rerender()); return `<div class="page">${topbar('Your notes')}<p class="muted center">Loading…</p></div>`; }
    const c = my.chapters[Number(ci)]; if (!c) return `<div class="page">${topbar('Your notes')}<p>Chapter not found.</p></div>`;
    const prev = my.chapters[Number(ci) - 1], next = my.chapters[Number(ci) + 1];
    return `<div class="page">${topbar(`${SHORT[s]} · Chapter ${c.n}`)}
      <h1 class="h1">${esc(c.title)}</h1><p class="lede">${esc((c.syl || '').replace(/^Syllabus \d+: /, ''))}</p>
      <div class="card mn prose" style="margin-top:16px">${c.html.replace(/[✎✔✘⚠★]/g, '')}</div>
      <div class="grid2" style="margin-top:14px">${prev ? `<a class="btn ghost" href="#/notes/${s}/${Number(ci) - 1}">${icon('back', 'sm')} Previous</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#/notes/${s}/${Number(ci) + 1}">Next ${icon('chev', 'sm')}</a>` : ''}</div></div>`;
  },
};

/* ---------- shared: quiz records, speech, keyword checking ---------- */
const QZ_GAPS = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
function qzNext(r, g, t) {
  r = r || { b: 0, f: t, r: 0, p: 0, w: 0 }; let b, days;
  if (g === 2) { b = Math.min(5, r.b ? r.b + 1 : 2); days = QZ_GAPS[b]; }
  else if (g === 1) { b = Math.max(1, r.b || 1); days = Math.max(1, Math.floor(QZ_GAPS[b] / 2)); }
  else { b = 1; days = 1; }
  return { b, d: addDays(t, days), f: r.f || t, r: (r.r || 0) + (g === 2 ? 1 : 0), p: (r.p || 0) + (g === 1 ? 1 : 0), w: (r.w || 0) + (g === 0 ? 1 : 0), l: t, g };
}
function bumpQuizDay(g) { const t = todayISO(); const day = state.qdays[t] || { n: 0, c: 0, p: 0 }; setRec(`qd/${t}`, { ...day, n: (day.n || 0) + 1, c: (day.c || 0) + (g === 2 ? 1 : 0), p: (day.p || 0) + (g === 1 ? 1 : 0) }); commit(); }
const stripHTML = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent || ''; };
const STOP = new Set('a an the of to in on at for and or but is are was were be been being it its this that these those with as by from into than then there their they them can could will would should may might must also more most less such which who whom whose what when where why how not no yes do does did done have has had make makes made used using use called way ways like very about each other some any all only same so if one two three per'.split(' '));
const stem = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ing|ed|es|s)$/, '');
function keywords(text) { const seen = new Set(); const out = []; for (const w of String(text).split(/[^A-Za-z0-9+\-]+/)) { const k = stem(w); if (k.length < 3 || STOP.has(w.toLowerCase()) || seen.has(k)) continue; seen.add(k); out.push({ w, k }); } return out.slice(0, 14); }
function keywordCheck(answer, said) {
  const ks = keywords(answer); const got = new Set(String(said).split(/[^A-Za-z0-9+\-]+/).map(stem));
  const words = ks.map((x) => ({ w: x.w, hit: got.has(x.k) }));
  return { words, score: ks.length ? words.filter((w) => w.hit).length / ks.length : 0 };
}
function listen(cb) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { App.toast('This browser cannot listen. Try Chrome or Safari.'); return; }
  const r = new R(); r.lang = 'en-GB'; r.interimResults = false; r.maxAlternatives = 1;
  App.toast('Listening… speak your answer.', { ms: 6000 });
  r.onresult = (e) => cb(e.results[0][0].transcript);
  r.onerror = (e) => App.toast(e.error === 'not-allowed' ? 'Allow the microphone to answer out loud.' : 'I did not catch that. Try again.');
  r.start();
}
