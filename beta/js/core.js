/* Tardygrade — core: helpers, records, data loading, readiness, plan, streaks.
   Records sync through sync.js (Store/Sync) in the same format the old app used,
   so progress made before the rebuild carries over. */
'use strict';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const dateObj = (iso) => new Date(`${iso}T12:00:00`);
const addDays = (iso, n) => { const d = dateObj(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const daysBetween = (a, b) => Math.round((dateObj(b) - dateObj(a)) / 864e5);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtDate = (iso, opt = {}) => { const d = dateObj(iso); return `${opt.day === false ? '' : DAYS[d.getDay()] + ' '}${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const plural = (n, w, p) => `${n} ${n === 1 ? w : (p || w + 's')}`;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pct = (r) => Math.round(r * 100);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 10);
const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

/* ---------- subjects and exams ---------- */
const SUBJ = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));
const ORDER = ['chem', 'phys', 'bio', 'maths', 'econ', 'ict', 'eng', 'tamil'];
const SHORT = { chem: 'Chemistry', phys: 'Physics', bio: 'Biology', maths: 'Maths', econ: 'Economics', ict: 'ICT', eng: 'English', tamil: 'Tamil' };
/* Each subject has a traditional mineral pigment: moss, persimmon, indigo, wisteria, gold, plum, bamboo, kite brown. */
const PIGMENT = { bio: '#6E7F3C', chem: '#C0682F', phys: '#3D5A80', ict: '#7B6A9B', maths: '#C9962B', econ: '#8E3B4F', tamil: '#4E8B76', eng: '#7A4A35' };
const subjColor = (s) => PIGMENT[s] || `hsl(${SUBJ[s].hue} 40% 42%)`;
const subjTint = (s) => `color-mix(in srgb, ${subjColor(s)} 14%, transparent)`;
const paperOf = (s, p) => SUBJ[s].papers.find((x) => x.id === p);
const SER_LONG = { FM: 'Feb/March', MJ: 'May/June', ON: 'Oct/Nov' };
const SER_LETTER = { m: 'FM', s: 'MJ', w: 'ON' };

/* Exam timetable, with the dates you changed on top (records ex/<s>/<p>). */
function examList() {
  return EXAMS.map((e) => {
    const o = state.exams[`${e.s}/${e.p}`];
    return o ? { ...e, date: o.date || e.date, time: o.time || e.time, moved: true } : e;
  }).sort((a, b) => a.date.localeCompare(b.date) || a.s.localeCompare(b.s));
}
const upcomingExams = () => { const t = todayISO(); return examList().filter((e) => e.date >= t); };
function nextExamOf(s) { return upcomingExams().find((e) => e.s === s) || null; }
function daysToNext(s) { const e = nextExamOf(s); return e ? daysBetween(todayISO(), e.date) : null; }

/* ---------- records ---------- */
let state;
function blankState() {
  return { lib: {}, targets: {}, tsel: {}, goals: {}, entries: {}, quiz: {}, qdays: {}, pq: {}, pr: {}, srate: {}, sset: {}, act: {}, nl: {}, hab: {}, xm: {}, exams: {}, units: {}, teach: {} };
}
function applyRec(k, v) {
  const i = k.indexOf('/'); if (i < 0) return;
  const kind = k.slice(0, i), rest = k.slice(i + 1);
  const bag = { p: 'lib', t: 'targets', ts: 'tsel', g: 'goals', q: 'quiz', qd: 'qdays', pq: 'pq', pr: 'pr', sr: 'srate', ac: 'act', nl: 'nl', hb: 'hab', xm: 'xm', ex: 'exams', tc: 'teach' }[kind];
  if (bag) { if (v == null) delete state[bag][rest]; else state[bag][rest] = v; return; }
  if (kind === 'ss' && rest === 'cfg') { state.sset = v || {}; return; }
  if (kind === 'e') {
    const j = rest.indexOf('/'); const date = rest.slice(0, j), cell = rest.slice(j + 1);
    if (v == null) { if (state.entries[date]) { delete state.entries[date][cell]; if (!Object.keys(state.entries[date]).length) delete state.entries[date]; } }
    else (state.entries[date] = state.entries[date] || {})[cell] = v;
  }
}
function rebuild() {
  state = blankState();
  for (const [k, r] of Object.entries(Store.rec)) if (r && r.v !== null) applyRec(k, r.v);
  Model.invalidate();
}
function setRec(k, v) {
  if (Store.put(k, v)) { applyRec(k, v === undefined ? null : v); Model.invalidate(); return true; }
  return false;
}
function commit() { Store.persist(); Sync.schedule(); }
const cfg = () => state.sset || {};
const setCfg = (patch) => { setRec('ss/cfg', { ...cfg(), ...patch }); commit(); };

/* ---------- data files ---------- */
const DATA = { map: {}, notes: {}, prac: {}, refs: {}, my: {}, deck: {} };
const ST = {
  load(s, d) {
    delete d.finder;           // the app never links out to the private finder pages
    d.secIds = Object.keys(d.secs);
    for (const k of d.secIds) { const x = d.secs[k]; const c = x.p.filter((p) => p[1] === 'C').length; x.core = x.p.length ? c / x.p.length : 1; }
    DATA.map[s] = d;
  },
  loadQ(s, r) { DATA.refs[s] = r; Loader.done(`refs-${s}`); },
  loadNotes(s, n) { DATA.notes[s] = n; Loader.done(`notes-${s}`); },
  loadPrac(s, l) { DATA.prac[s] = l; Loader.done(`prac-${s}`); },
  loadMy(s, d) { DATA.my[s] = d; Loader.done(`my-${s}`); },
};
const MN = { load: (s, d) => ST.loadMy(s, d) };
const QZ = { load(s, d) { DATA.deck[s] = d; Loader.done(`deck-${s}`); } };
const Loader = {
  wait: {},
  done(key) { (this.wait[key] || []).forEach((f) => f()); delete this.wait[key]; },
  need(kind, s) {
    const have = { notes: DATA.notes, prac: DATA.prac, refs: DATA.refs, my: DATA.my, deck: DATA.deck }[kind];
    if (have[s]) return Promise.resolve(true);
    const file = { notes: `data/study/notes-${s}.js`, prac: `data/study/prac-${s}.js`, refs: `data/study/${s}-q.js`, my: `data/study/mynotes-${s}.js`, deck: `data/qn-${s}.js` }[kind];
    const key = `${kind}-${s}`;
    return new Promise((res) => {
      const first = !this.wait[key];
      (this.wait[key] = this.wait[key] || []).push(() => res(true));
      if (!first) return;
      const el = document.createElement('script');
      el.src = `${file}?v=${APP_V}`;
      el.onerror = () => { have[s] = have[s] || (kind === 'prac' ? [] : kind === 'my' ? { chapters: [] } : kind === 'deck' ? { cards: [], defs: [], chapters: {}, topics: {} } : {}); this.done(key); };
      document.head.appendChild(el);
    });
  },
};
const studySubjects = () => ORDER.filter((s) => DATA.map[s]);
const hasDeck = (s) => ['chem', 'phys', 'bio', 'maths', 'econ', 'ict'].includes(s);
const hasMyNotes = (s) => ['chem', 'phys', 'bio', 'maths', 'econ', 'ict'].includes(s);

/* Flashcards of a subject's deck, built once: { id, s, ch, q, a, mcq: [[prompt, right, wrongs, sets]] }. */
function deckCards(s) {
  const d = DATA.deck[s];
  if (!d) return [];
  if (d._cards) return d._cards;
  const T = d.tex;
  const fill = T ? (h) => String(h || '').replace(/\u0000(\d+)\u0000/g, (_, i) => T[i]) : (h) => String(h || '');
  const out = [];
  for (const [id, topic, ch, q, a, ext, hint, versions] of d.cards || []) out.push({ id, s, ch: String(ch), topic, q: fill(q), a: fill(a), ext: !!ext, hint: hint || '', mcq: (versions || []).map((v) => [fill(v[0]), fill(v[1]), (v[2] || []).map(fill), v[3]]) });
  for (const [id, ch, term, def, note, ext, versions] of d.defs || []) {
    if (!versions || !versions.length) continue;
    out.push({ id: `m-${id}`, s, ch: String(ch), topic: `${s}-def`, q: fill(term), a: fill(def) + (note ? `<p class="muted">${fill(note)}</p>` : ''), ext: !!ext, def: true, mcq: versions.map((v) => [fill(v[0]), fill(v[1]), (v[2] || []).map(fill), v[3]]) });
  }
  d._cards = out;
  d._byId = Object.fromEntries(out.map((c) => [c.id, c]));
  return out;
}
const cardById = (s, id) => (deckCards(s), (DATA.deck[s] && DATA.deck[s]._byId || {})[id]);
const chOfId = (id) => { const m = /(?:^|-)c(\d+)-/.exec(id); return m ? m[1] : null; };
function secOfCard(s, id, ch) {
  const d = DATA.map[s]; if (!d) return null;
  return d.cards[id] || d.cards[id.replace(/^m-/, '')] || d.chs[String(ch != null ? ch : chOfId(id))] || null;
}
function cardsOfSec(s, sec) { return deckCards(s).filter((c) => secOfCard(s, c.id, c.ch) === sec); }

/* ---------- readiness model ----------
   Each section starts at 40 % with the weight of one piece of evidence, then quiz cards,
   practice questions, past-paper parts you marked, whole papers and your own rating pull it
   up or down. Priority mixes how weak it is with its share of exam marks. */
const Model = {
  cache: null,
  invalidate() { this.cache = null; },
  cardScore(r) { if (!r) return null; if (r.g === 0) return 0.15; if (r.g === 1) return 0.5; return Math.min(1, 0.55 + 0.1 * (r.b || 1)); },
  evidence() {
    if (this.cache) return this.cache;
    const E = {};
    for (const s of studySubjects()) { E[s] = {}; for (const sec of DATA.map[s].secIds) E[s][sec] = { w: 0, x: 0, seen: 0 }; }
    const add = (s, sec, w, x) => { const e = E[s] && E[s][sec]; if (!e) return; e.w += w; e.x += w * x; e.seen++; };
    for (const [id, r] of Object.entries(state.quiz)) {
      const sc = this.cardScore(r); if (sc == null) continue;
      for (const s of studySubjects()) { const sec = DATA.map[s].cards[id] || DATA.map[s].cards[id.replace(/^m-/, '')]; if (sec) { add(s, sec, 0.5, sc); break; } }
    }
    for (const [key, r] of Object.entries(state.lib)) {
      if (!r || r.score == null) continue;
      const [s] = key.split('_'); const d = DATA.map[s]; if (!d) continue;
      const code = libToCode(key); const ps = code && d.papers[code]; if (!ps) continue;
      const tot = Object.values(ps).reduce((a, b) => a + b, 0) || 1;
      for (const [sec, mk] of Object.entries(ps)) add(s, sec, Math.min(3, 6 * mk / tot), r.score / 100);
    }
    for (const [k, r] of Object.entries(state.pq)) {
      if (!r || !r.m) continue;
      const s = subjOfCode(k.split('/')[0]); if (!s) continue;
      add(s, r.sec, Math.min(4, 0.6 * r.m), r.s / r.m);
    }
    for (const r of Object.values(state.pr)) if (r && r.subj) add(r.subj, r.sec, 1, r.g / 2);
    for (const [k, r] of Object.entries(state.srate)) { if (!r || r.c == null) continue; const [s, sec] = k.split('/'); add(s, sec, 1, [0.1, 0.4, 0.7, 0.9][r.c]); }
    for (const [k, r] of Object.entries(state.teach)) { if (!r) continue; const [s, sec] = k.split('/'); add(s, sec, 0.8, r.score || 0); }
    this.cache = E;
    return E;
  },
  sec(s, sec) {
    const e = (this.evidence()[s] || {})[sec] || { w: 0, x: 0, seen: 0 };
    const x = DATA.map[s].secs[sec];
    const ready = (0.4 + e.x) / (1 + e.w);
    const known = e.w >= 1.5;
    const lvl = cfg().core === false ? 1 : 0.55 + 0.9 * x.core;
    const rel = Math.sqrt((x.w + 0.2) / (100 / DATA.map[s].secIds.length));
    const pri = rel * (1 - ready) * (1 + 0.6 * x.er) * lvl * (known ? 1 : 0.85);
    return { ready, known, pri, w: x.w, name: x.n, topic: x.t };
  },
  subject(s) {
    const d = DATA.map[s]; let w = 0, r = 0, seen = 0;
    for (const sec of d.secIds) { const S = this.sec(s, sec); const ww = d.secs[sec].w + 0.05; w += ww; r += ww * S.ready; if (S.known) seen++; }
    return { ready: w ? r / w : 0, seen, total: d.secIds.length };
  },
  /* Sections to work on next, most urgent first; at most two per subject near the top. */
  next(subjects = studySubjects(), n = 6) {
    const out = [];
    for (const s of subjects) {
      const dd = daysToNext(s); const urg = dd == null ? 0.6 : 1 + 25 / (dd + 5);
      for (const sec of DATA.map[s].secIds) { const S = this.sec(s, sec); if (DATA.map[s].secs[sec].w < 0.3) continue; out.push({ s, sec, ...S, score: S.pri * urg }); }
    }
    out.sort((a, b) => b.score - a.score);
    if (subjects.length < 2) return out.slice(0, n);
    const res = [], per = {};
    for (const x of out) { if ((per[x.s] || 0) < 2) { res.push(x); per[x.s] = (per[x.s] || 0) + 1; } if (res.length >= n) break; }
    return res;
  },
};
const tone = (r, known = true) => (!known ? 'none' : r >= 0.75 ? 'good' : r >= 0.5 ? 'mid' : 'low');

/* Paper codes: pack code 0620_s22_42 <-> library key chem_p4_2022_MJ_2. */
function subjOfCode(code) { const c = String(code).slice(0, 4); return ORDER.find((s) => SUBJ[s].syl === c) || null; }
function codeParts(code) {
  const m = /^(\d{4})_([msw])(\d{2})_(\d)(\d)$/.exec(code); if (!m) return null;
  return { s: subjOfCode(code), ser: SER_LETTER[m[2]], y: 2000 + Number(m[3]), n: Number(m[4]), v: Number(m[5]) };
}
function codeLabel(code) { const c = codeParts(code); if (!c) return code; return `${SER_LONG[c.ser]} ${c.y}, Paper ${c.n} (variant ${c.v})`; }
function libToCode(key) {
  const [s, p, y, ser, v] = key.split('_'); const S = SUBJ[s]; const P = S && paperOf(s, p); if (!P || !S.syl) return null;
  return `${S.syl}_${({ FM: 'm', MJ: 's', ON: 'w' })[ser]}${String(y).slice(2)}_${P.n}${v}`;
}
function codeToLib(code) { const c = codeParts(code); if (!c || !c.s) return null; const P = SUBJ[c.s].papers.find((p) => p.n === c.n); return P ? `${c.s}_${P.id}_${c.y}_${c.ser}_${c.v}` : null; }

/* ---------- activity, XP and streak ---------- */
const DAILY_GOAL = () => Number(cfg().goal) || 60;
function dayXP(d) {
  const a = state.act[d] || {}; const q = state.qdays[d] || {};
  return (a.x || 0) + (q.n || 0) * 2 + (q.c || 0);
}
function addXP(n, taskId) {
  const t = todayISO(); const a = state.act[t] || { x: 0, t: {} };
  const next = { ...a, x: (a.x || 0) + n, t: { ...(a.t || {}) } };
  if (taskId) next.t[taskId] = 1;
  setRec(`ac/${t}`, next); commit();
}
const doneTask = (id) => !!((state.act[todayISO()] || {}).t || {})[id];
const sleptWell = (d) => !!(state.hab[d] && state.hab[d].sleep);
const activeDay = (d) => dayXP(d) >= 10 || sleptWell(d) && dayXP(d) >= 5;
function streak() {
  let d = todayISO(); let n = 0;
  if (!activeDay(d)) d = addDays(d, -1);
  while (activeDay(d)) { n++; d = addDays(d, -1); }
  return n;
}
function daysAway() {
  const t = todayISO(); if (activeDay(t)) return 0;
  let d = addDays(t, -1), n = 1;
  while (n < 60 && !activeDay(d)) { d = addDays(d, -1); n++; }
  return n >= 60 ? 0 : n - 1;   // full days with nothing before today
}
const totalXP = () => { let n = 0; for (const d of new Set([...Object.keys(state.act), ...Object.keys(state.qdays)])) n += dayXP(d); return n; };
/* Levels are the places real tardigrades survive, from a garden puddle to open space. */
const LEVELS = [['Puddle', 0, 'Where every water bear starts.'], ['Moss', 150, 'Damp moss: the home tardigrades love most.'], ['Riverbed', 500, 'Cold, fast water. Grady holds on.'],
  ['Glacier', 1200, 'Frozen for years and still alive.'], ['Deep sea', 2500, 'Crushing pressure, no light, no problem.'], ['Volcano', 4500, 'Near boiling and still going.'], ['Outer space', 7500, 'Tardigrades have survived open space. So can you.']];
function level() {
  const x = totalXP(); let i = 0;
  while (i < LEVELS.length - 1 && x >= LEVELS[i + 1][1]) i++;
  const next = LEVELS[i + 1];
  return { i, name: LEVELS[i][0], line: LEVELS[i][2], x, next: next ? next[1] : null, nextName: next ? next[0] : null, from: LEVELS[i][1] };
}

/* ---------- mistakes ---------- */
function mistakes() {
  const out = [];
  for (const [k, r] of Object.entries(state.pq)) {
    if (!r || !r.m || r.s >= r.m) continue;
    const [code, part] = k.split('/'); const s = subjOfCode(code); if (!s) continue;
    out.push({ kind: 'pq', key: k, s, code, part, sec: r.sec, got: r.s, max: r.m, d: r.d || '' });
  }
  for (const [id, r] of Object.entries(state.pr)) if (r && r.g < 2 && r.subj) out.push({ kind: 'pr', key: id, s: r.subj, sec: r.sec, got: r.g, max: 2, d: r.d || '' });
  return out.sort((a, b) => b.d.localeCompare(a.d));
}

/* ---------- spaced review of lessons ---------- */
const REVIEW_GAPS = [1, 3, 7, 14, 30];
function lessonsDue() {
  const t = todayISO(); const out = [];
  for (const [k, r] of Object.entries(state.nl)) {
    if (!r || !r.d) continue;
    const gap = REVIEW_GAPS[Math.min(REVIEW_GAPS.length - 1, (r.n || 1) - 1)];
    if (addDays(r.d, gap) <= t) { const [s, sec] = k.split('/'); if (DATA.map[s] && DATA.map[s].secs[sec]) out.push({ s, sec, due: addDays(r.d, gap) }); }
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
function cardsDue() {
  const t = todayISO(); return Object.entries(state.quiz).filter(([, r]) => r && r.d && r.d <= t).map(([id]) => id);
}

/* ---------- the daily plan ----------
   A short, ordered list built fresh each day from the exams coming up, the weakest sections
   with the most marks, what is due for review, and your mistakes. Ticks are kept per day. */
function todaysPlan() {
  const t = todayISO();
  const tasks = [];
  const subs = studySubjects();
  const next = Model.next(subs, 8);
  const up = upcomingExams();
  const soon = up.length ? up[0] : null;
  const due = cardsDue();
  if (due.length) tasks.push({ id: `recall-${t}`, kind: 'recall', title: 'Warm up with recall cards', sub: `${plural(Math.min(due.length, 20), 'card')} due today`, min: 8, xp: 15 });
  else tasks.push({ id: `recall-${t}`, kind: 'recall', title: 'Warm up with recall cards', sub: 'Ten quick cards from your weak topics', min: 8, xp: 15 });
  const learn = next[0];
  if (learn) tasks.push({ id: `learn-${learn.s}-${learn.sec}`, kind: 'learn', s: learn.s, sec: learn.sec, title: `Learn: ${learn.name}`, sub: `${SHORT[learn.s]} · ${learn.known ? `${pct(learn.ready)}% ready` : 'not started'} · high marks`, min: 20, xp: 25 });
  const rv = lessonsDue()[0];
  if (rv) tasks.push({ id: `review-${rv.s}-${rv.sec}`, kind: 'review', s: rv.s, sec: rv.sec, title: `Review: ${DATA.map[rv.s].secs[rv.sec].n}`, sub: `${SHORT[rv.s]} · due for a check so it sticks`, min: 10, xp: 15 });
  if (soon && Packs.has(soon.s)) {
    const dd = daysBetween(t, soon.date);
    if (dd <= 10) tasks.push({ id: `paper-${soon.s}-${t}`, kind: 'exam', s: soon.s, title: `Sit a timed ${SHORT[soon.s]} paper`, sub: `${soon.title} is in ${plural(dd, 'day')}`, min: 60, xp: 60 });
    else tasks.push({ id: `pp-${soon.s}-${t}`, kind: 'pp', s: soon.s, title: `Past-paper questions: ${SHORT[soon.s]}`, sub: `On your weakest topics · first exam ${fmtDate(soon.date)}`, min: 20, xp: 30 });
  } else if (next[1]) {
    const x = next[1];
    tasks.push({ id: `prac-${x.s}-${x.sec}`, kind: 'learn', s: x.s, sec: x.sec, title: `Practise: ${x.name}`, sub: `${SHORT[x.s]} · quick questions`, min: 15, xp: 20 });
  }
  const m = mistakes();
  if (m.length >= 3) tasks.push({ id: `fix-${t}`, kind: 'fix', title: 'Fix three past mistakes', sub: `${plural(m.length, 'question')} in your journal`, min: 10, xp: 20 });
  return tasks.slice(0, 5);
}

/* ---------- habits ---------- */
function setHabit(key, val) { const t = todayISO(); const h = { ...(state.hab[t] || {}) }; h[key] = val; setRec(`hb/${t}`, h); commit(); }
const gardenCount = () => Object.values(state.hab).reduce((n, h) => n + (h.move || 0) + (h.breathe || 0), 0);
