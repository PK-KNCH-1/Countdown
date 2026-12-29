/* Countdown — Study: the syllabus map, your readiness per syllabus section, what to do next, and
   past-paper practice by topic.

   Where things come from:
   - study/<subject>.js: the syllabus (Cambridge International, quoted with credit), how many marks each section
     earned in the 2021–2026 papers (exam weight), which quiz cards belong to which section, and the marks per
     section in every past paper. study/<subject>-q.js: a reference for every past-paper question part (paper,
     part, marks, Core/Extended, difficulty). No Cambridge question wording is in this app: the questions
     themselves open in your private question finder.
   - study/notes-<subject>.js (notes per section) and study/prac-<subject>.js (original practice questions,
     written for this app) load when they exist.

   Your records (synced like everything else):
     pq/<paper>/<part> = { s: marks you got, m: marks, sec, d: date }   a past-paper part you marked
     pr/<id>           = { g: 2 right | 1 partly | 0 wrong, sec, d }      an original practice question
     sr/<subj>/<sec>   = { c: 0–3, d }                                    how sure you feel about a section
     ss/cfg            = { core: true }                                   Core points first

   Readiness of a section blends every piece of evidence: quiz cards (your Leitner box and last answer), past-paper
   parts you marked, whole papers in the Paper Library (spread over the sections that paper tested), practice
   questions and your own rating. With little evidence it stays near the middle and says so. Priority is
   exam weight × how far from ready × a boost when examiners often report trouble there, and Core sections come
   first while that setting is on. */

const ST = (() => {
  const M = {}, Q = {}, N = {}, P = {}, MY = {};
  const waiting = {};
  const ORDER = ['chem', 'phys', 'bio', 'maths', 'econ', 'ict', 'eng', 'tamil'];
  function load(s, d) {
    d.sid = s;
    d.cardsBySec = {};
    for (const [id, sec] of Object.entries(d.cards || {})) (d.cardsBySec[sec] = d.cardsBySec[sec] || []).push(id);
    d.secIds = Object.keys(d.secs);
    for (const k of d.secIds) {
      const x = d.secs[k];
      const core = x.p.filter((p) => p[1] === 'C').length;
      x.core = x.p.length ? core / x.p.length : 1;
    }
    M[s] = d;
  }
  const loadQ = (s, refs) => { Q[s] = refs; done(`q-${s}`); };
  const loadNotes = (s, notes) => { N[s] = notes; done(`n-${s}`); };
  const loadPrac = (s, list) => { P[s] = list; done(`p-${s}`); };
  const loadMy = (s, d) => { MY[s] = d; done(`m-${s}`); };
  function done(key) { (waiting[key] || []).forEach((f) => f()); delete waiting[key]; }
  /* Load a subject's extra file once; resolves when it is there (or failed). */
  function need(kind, s) {
    const have = { q: Q, n: N, p: P, m: MY }[kind];
    if (have[s]) return Promise.resolve(true);
    const file = { q: `study/${s}-q.js`, n: `study/notes-${s}.js`, p: `study/prac-${s}.js`, m: `study/mynotes-${s}.js` }[kind];
    const key = `${kind}-${s}`;
    return new Promise((res) => {
      const first = !waiting[key];
      (waiting[key] = waiting[key] || []).push(() => res(true));
      if (!first) return;
      const el = document.createElement('script');
      el.src = `${file}?v=${ST_V}`;
      el.onerror = () => { have[s] = have[s] || (kind === 'p' ? [] : kind === 'm' ? { chapters: [], bySec: {} } : {}); done(key); };
      document.head.appendChild(el);
    });
  }
  return { M, Q, N, P, MY, ORDER, load, loadQ, loadNotes, loadPrac, loadMy, need };
})();
/* PK's own revision notes, converted from the "Complete Notes" PDFs (text only). */
const MN = { load: (s, d) => ST.loadMy(s, d), HAS: ['chem', 'phys', 'bio', 'maths', 'econ', 'ict'] };
const ST_V = 25;

/* ───────────── evidence and readiness ───────────── */

const stSubjects = () => ST.ORDER.filter((s) => ST.M[s] && SUBJ[s]);
const stCfg = () => ({ core: !(state.sset && state.sset.core === false) });
const STS = { 'FM': 'm', 'MJ': 's', 'ON': 'w' };
const SER_NAME = { m: 'Feb/March', s: 'May/June', w: 'Oct/Nov' };

/* The Paper Library key (chem_p4_2023_MJ_2) as a bank paper code (0620_s23_42). */
function stPaperCode(key) {
  const k = parseKey(key), S = SUBJ[k.s];
  if (!S || !ST.M[k.s]) return null;
  const p = paperOf(k.s, k.p);
  const code = ST.M[k.s].code;
  return `${code}_${STS[k.ser]}${String(k.y).slice(2)}_${p.n}${k.v}`;
}

/* Cards of a section: the map from the notes, plus any card whose chapter maps there (e.g. the Chemistry tests deck). */
function stCardsOf(s, sec) {
  const d = ST.M[s];
  if (!d || typeof QZ === 'undefined') return [];
  if (!d._cards) {
    d._cards = {};
    for (const c of QZ.CARDS) {
      if (c.s !== s) continue;
      const k = d.cards[c.id] || d.chs[String(c.ch)];
      if (k) (d._cards[k] = d._cards[k] || []).push(c.id);
    }
    for (const x of QZ.DEFS) {
      if (x.s !== s) continue;
      const k = d.cards[x.id] || d.chs[String(x.ch)];
      if (k) (d._defs = d._defs || {}, d._defs[k] = d._defs[k] || []).push(x.id);
    }
  }
  return d._cards[sec] || [];
}
const stDefsOf = (s, sec) => { stCardsOf(s, sec); return (ST.M[s]._defs || {})[sec] || []; };

/* How well a quiz record shows you know a card, 0–1. */
function stCardScore(r) {
  if (!r) return null;
  if (r.g === 0) return 0.15;
  if (r.g === 1) return 0.5;
  return Math.min(1, 0.55 + 0.1 * (r.b || 1));
}

let stCache = null;
function stInvalidate() { stCache = null; }

/* Evidence for every section of every subject: { s: { sec: { w, x, quiz:{seen,tot,known}, pq:{got,max,n}, lib, pr, sr } } } */
function stEvidence() {
  if (stCache) return stCache;
  const E = {};
  for (const s of stSubjects()) {
    const d = ST.M[s];
    E[s] = {};
    for (const sec of d.secIds) E[s][sec] = { w: 0, x: 0, quiz: { seen: 0, tot: 0, known: 0 }, pq: { got: 0, max: 0, n: 0 }, lib: 0, pr: { n: 0, ok: 0 }, sr: null };
    // quiz cards
    for (const sec of d.secIds) {
      const e = E[s][sec];
      const ids = stCardsOf(s, sec).concat(stDefsOf(s, sec));
      e.quiz.tot = ids.length;
      for (const id of ids) {
        const sc = stCardScore(state.quiz[id]);
        if (sc == null) continue;
        e.quiz.seen++; if (sc >= 0.75) e.quiz.known++;
        e.w += 0.5; e.x += 0.5 * sc;
      }
    }
    // whole papers in the library: spread the score over the sections that paper tested
    for (const [key, r] of Object.entries(state.lib)) {
      if (!key.startsWith(`${s}_`) || r.score == null) continue;
      const code = stPaperCode(key);
      const ps = code && d.papers[code];
      if (!ps) continue;
      const tot = Object.values(ps).reduce((a, b) => a + b, 0) || 1;
      for (const [sec, mk] of Object.entries(ps)) {
        if (!E[s][sec]) continue;
        const w = Math.min(3, 6 * mk / tot);
        E[s][sec].w += w; E[s][sec].x += w * (r.score / 100); E[s][sec].lib++;
      }
    }
  }
  // past-paper parts you marked
  for (const [k, r] of Object.entries(state.pq)) {
    const code = k.split('/')[0];
    const s = stSubjects().find((x) => code.startsWith(ST.M[x].code + '_'));
    if (!s || !r || !E[s][r.sec] || !r.m) continue;
    const e = E[s][r.sec];
    e.pq.got += r.s; e.pq.max += r.m; e.pq.n++;
    const w = Math.min(4, 0.6 * r.m);
    e.w += w; e.x += w * (r.s / r.m);
  }
  for (const r of Object.values(state.pr)) {
    const s = r && r.subj;
    if (!s || !E[s] || !E[s][r.sec]) continue;
    const e = E[s][r.sec];
    e.pr.n++; if (r.g === 2) e.pr.ok++;
    e.w += 1; e.x += r.g / 2;
  }
  for (const [k, r] of Object.entries(state.srate)) {
    const [s, sec] = k.split('/');
    if (!E[s] || !E[s][sec] || !r || r.c == null) continue;
    E[s][sec].sr = r.c;
    E[s][sec].w += 1; E[s][sec].x += [0.1, 0.4, 0.7, 0.9][r.c];
  }
  stCache = E;
  return E;
}

/* Readiness 0–1 (prior 0.4 with weight 1), how sure we are, and priority. */
function stSec(s, sec) {
  const e = stEvidence()[s][sec], x = ST.M[s].secs[sec];
  const ready = (0.4 + e.x) / (1 + e.w);
  const known = e.w >= 1.5;
  const cfg = stCfg();
  const lvl = cfg.core ? 0.55 + 0.9 * x.core : 1;
  // Exam weight relative to an average section of the same subject, so subjects with few big sections don't swamp the rest.
  const rel = Math.sqrt((x.w + 0.2) / (100 / ST.M[s].secIds.length));
  const pri = rel * (1 - ready) * (1 + 0.6 * x.er) * lvl * (known ? 1 : 0.85);
  return { e, x, ready, known, pri };
}
function stSubjReady(s) {
  const d = ST.M[s];
  let w = 0, r = 0, seen = 0;
  for (const sec of d.secIds) { const S = stSec(s, sec); const ww = d.secs[sec].w + 0.05; w += ww; r += ww * S.ready; if (S.known) seen++; }
  return { ready: w ? r / w : 0, seen, total: d.secIds.length };
}
function stDaysTo(s) {
  const t = todayISO();
  const x = EXAMS.find((e) => e.s === s && e.date >= t);
  if (!x) return null;
  return { days: Math.round((dateObj(x.date) - dateObj(t)) / 864e5), x };
}
/* Sections to work on next, across subjects (or one), most urgent first. */
function stNext(subjects, n = 6) {
  const out = [];
  for (const s of subjects) {
    const dt = stDaysTo(s);
    const urg = dt ? 1 + 25 / (dt.days + 5) : 0.8;
    for (const sec of ST.M[s].secIds) {
      const S = stSec(s, sec);
      if (ST.M[s].secs[sec].w < 0.3 && !S.e.quiz.tot) continue;
      out.push({ s, sec, ...S, score: S.pri * urg });
    }
  }
  out.sort((a, b) => b.score - a.score);
  if (subjects.length < 2) return out.slice(0, n);
  // Mix subjects: at most two from one subject in the first n, unless nothing else is left.
  const pick = [], per = {};
  for (const x of out) { if ((per[x.s] || 0) < 2) { pick.push(x); per[x.s] = (per[x.s] || 0) + 1; } if (pick.length >= n) break; }
  return pick.length >= n ? pick : pick.concat(out.filter((x) => !pick.includes(x))).slice(0, n);
}
const stPct = (r) => Math.round(r * 100);
const stTone = (S) => (!S.known ? 'unk' : S.ready >= 0.75 ? 'good' : S.ready >= 0.5 ? 'mid' : 'low');
const STONE_WORD = { unk: 'Not enough to go on', good: 'Strong', mid: 'Getting there', low: 'Weak' };

/* What to do in a section, as buttons. */
function stActions(s, sec, S, small) {
  const b = [];
  const cards = stCardsOf(s, sec);
  const notes = ST.M[s].notes && ST.M[s].notes.includes(sec);
  const prac = (ST.M[s].prac || {})[sec] || 0;
  if (notes) b.push(`<button class="btn${small ? ' small' : ''}" data-act="st-sec" data-s="${s}" data-sec="${esc(sec)}" data-tab2="notes">Read notes</button>`);
  if (cards.length) b.push(`<button class="btn${small ? ' small' : ''}" data-act="st-quiz" data-s="${s}" data-sec="${esc(sec)}">Quiz ${Math.min(10, cards.length)} card${cards.length === 1 ? '' : 's'}</button>`);
  if (prac) b.push(`<button class="btn${small ? ' small' : ''}" data-act="st-sec" data-s="${s}" data-sec="${esc(sec)}" data-tab2="prac">Practice questions</button>`);
  if (ST.M[s].secs[sec].q) b.push(`<button class="btn${small ? ' small' : ''}" data-act="st-sec" data-s="${s}" data-sec="${esc(sec)}" data-tab2="past">Past-paper parts</button>`);
  return b.join('');
}

/* ───────────── weak-topic quiz ───────────── */

/* Up to n quiz cards from the weakest sections: cards you got wrong or partly first, then new ones, then the rest. */
function stWeakCards(subjects, n = 15) {
  const secs = stNext(subjects, 40).filter((x) => stCardsOf(x.s, x.sec).length);
  const out = [];
  const t = todayISO();
  for (const x of secs) {
    const ids = stCardsOf(x.s, x.sec).filter((id) => QZ.BY_ID[id]);
    const rank = (id) => { const r = state.quiz[id]; return !r ? 1 : r.g === 0 ? 0 : r.g === 1 ? 0.5 : r.d <= t ? 1.5 : 2 + (r.b || 0); };
    const pick = QZ.shuffle(ids.slice()).sort((a, b) => rank(a) - rank(b)).filter((id) => rank(id) < 5).slice(0, 4);
    for (const id of pick) { if (out.length < n && !out.includes(id)) out.push(id); }
    if (out.length >= n) break;
  }
  return out;
}
function stStartWeakQuiz(subjects) {
  const ids = stWeakCards(subjects && subjects.length ? subjects : stSubjects());
  if (!ids.length) { toast('No quiz cards for your weakest sections yet. Try past-paper parts instead.'); return; }
  ui.tab = 'quiz'; ui.qzMode = 'quiz';
  qzStart(ids);
}

/* ───────────── rendering ───────────── */

function stRing(r, tone, size = 54) {
  const R = size / 2 - 5, C = 2 * Math.PI * R;
  return `<svg class="st-ring ${tone}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="fg" stroke-dasharray="${(C * r).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle">${stPct(r)}</text></svg>`;
}
const stBar = (S) => `<span class="st-bar ${stTone(S)}" aria-hidden="true"><i style="width:${S.known ? stPct(S.ready) : 0}%"></i></span>`;
const stWeight = (w) => `<span class="st-w" title="Share of exam marks, 2021–2026"><i style="width:${Math.min(100, w * 6)}%"></i></span>`;

function renderStudy() {
  const el = $('#v-study');
  if (!el) return;
  const V = ui.st || {};
  document.body.classList.toggle('tu-focus', !!((V.play && ui.tu) || (V.exam && ui.tuExam) || (V.brk && ui.tuBreak) || (V.focus && ui.tuFocus) || (V.wt && ui.tuWrite)));
  const R2 = typeof tuStudyRoute === 'function' ? tuStudyRoute(V) : null;
  if (R2 != null) { el.innerHTML = R2; tuFillPics(); return; }
  if (V.play && ui.tu) { el.innerHTML = tuPlayHTML(); tuFillPics(); return; }
  if (V.exams) { el.innerHTML = tuExamEditHTML(); return; }
  if (V.packs) { el.innerHTML = `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>${stTitle('Past papers in the app', 'Add your private question packs to answer real past-paper questions here.')}${tuPackHTML()}`; return; }
  if (V.s && ST.M[V.s]) {
    if (V.nc != null) el.innerHTML = stChapterHTML(V.s, V.nc);
    else if (V.notes) el.innerHTML = stNotesHomeHTML(V.s);
    else el.innerHTML = V.sec && ST.M[V.s].secs[V.sec] ? stSecHTML(V.s, V.sec) : stSubjHTML(V.s);
  } else el.innerHTML = stHomeHTML();
  if (V.s && V.sec && (V.tab2 || 'learn') === 'past') stFillPast();
}

const stToneOf = (R) => (R.seen < 3 ? 'unk' : R.ready >= 0.75 ? 'good' : R.ready >= 0.5 ? 'mid' : 'low');
const stTitle = (t, sub) => `<header class="st-title"><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</header>`;

function stHomeHTML() {
  const subs = stSubjects();
  const next = stNext(subs, 6);
  const cfg = stCfg();
  const all = !!ui.stAllPlan;
  const plan = next.slice(0, all ? 6 : 3).map((x) => {
    const d = ST.M[x.s], sx = d.secs[x.sec];
    const why = !x.known ? 'Little evidence yet' : `${stPct(x.ready)}% ready`;
    return `<li><button class="st-plan-h" data-act="st-sec" data-s="${x.s}" data-sec="${esc(x.sec)}" style="--sc:${col(x.s).bg}">
      <span class="st-chip">${esc(SUBJ[x.s].name)} ${esc(x.sec)}</span>
      <span class="st-plan-t">${esc(sx.n)}</span>
      <span class="st-plan-m">${why} · ${sx.w.toFixed(1)}% of marks${sx.er >= 0.5 ? ' · examiners report trouble' : ''}</span>
      <span class="st-go" aria-hidden="true">›</span></button></li>`;
  }).join('');
  const cards = subs.map((s) => {
    const R = stSubjReady(s), dt = stDaysTo(s);
    return `<li><button class="st-subj" data-act="st-subj" data-s="${s}" style="--sc:${col(s).bg}">
      ${stRing(R.ready, stToneOf(R), 52)}
      <span class="st-subj-t"><b>${esc(SUBJ[s].name)}</b><small>${dt ? (dt.days === 0 ? 'Exam today' : `${plural(dt.days, 'day')} to go`) : 'No exam set'}</small></span></button></li>`;
  }).join('');
  return `${tuHomeHTML()}
    <section class="block st-hero">
      <div class="st-hero-h"><h3 class="h">Weakest topics</h3>
        <button class="st-toggle" role="switch" aria-checked="${cfg.core}" data-act="st-core"><span>Core first</span><i aria-hidden="true"></i></button></div>
      <ol class="st-plan">${plan}</ol>
      ${next.length > 3 ? `<button class="link st-more" data-act="st-allplan">${all ? 'Show fewer' : `Show ${next.length - 3} more`}</button>` : ''}
      <button class="btn primary wide" data-act="st-weakquiz">Quiz my weak topics</button>
    </section>
    <h3 class="st-sub">Subjects</h3>
    <ul class="st-subjs">${cards}</ul>
    <details class="st-about"><summary>How readiness works</summary>
      <p class="fine">Each ring is your readiness across the whole syllabus, weighted by exam marks. It starts near 40% and moves as you quiz, mark past-paper parts, log papers and rate yourself. The plan weighs how much each section scores in 2021–2026 papers, how ready you are, how often examiners report trouble, and how close the exam is.${cfg.core ? ' Core points come first.' : ''}</p></details>
    ${stCreditHTML()}`;
}

function stCreditHTML(s) {
  const one = s && ST.M[s];
  const links = (one ? [s] : stSubjects()).map((x) => `<a href="${esc(ST.M[x].cambridge)}" target="_blank" rel="noopener">${esc(SUBJ[x].name)} ${esc(ST.M[x].code)}</a>`).join(' · ');
  return `<p class="fine st-credit">Syllabus headings and learning points are quoted from the Cambridge International syllabuses, and exam weights come from Cambridge past papers 2021–2026. Past papers, mark schemes and syllabuses: © Cambridge University Press &amp; Assessment, at ${links}. Notes and practice questions in this app are our own.</p>`;
}

function stSubjHTML(s) {
  const d = ST.M[s], R = stSubjReady(s), dt = stDaysTo(s);
  const sort = ui.stSort || 'syl';
  const byTopic = {};
  for (const sec of d.secIds) (byTopic[d.secs[sec].t] = byTopic[d.secs[sec].t] || []).push(sec);
  const row = (sec) => {
    const S = stSec(s, sec), x = d.secs[sec];
    const ce = x.core >= 0.999 ? 'Core' : x.core <= 0.001 ? 'Extended' : 'Core + Extended';
    return `<li><button class="st-row" data-act="st-sec" data-s="${s}" data-sec="${esc(sec)}">
      <span class="st-row-n">${esc(sec)}</span>
      <span class="st-row-t">${esc(x.n)}<small>${ce} · ${x.w.toFixed(1)}% of marks${x.er >= 0.5 ? ' · examiners report trouble' : ''}</small></span>
      <span class="st-row-r">${stBar(S)}<small>${S.known ? `${stPct(S.ready)}%` : '—'}</small></span></button></li>`;
  };
  let body;
  if (sort === 'pri') {
    const all = d.secIds.slice().sort((a, b) => stSec(s, b).pri - stSec(s, a).pri);
    const n = ui.stPriN || 10;
    body = `<section class="block flush"><ul class="st-rows">${all.slice(0, n).map(row).join('')}</ul></section>
      ${all.length > n ? `<button class="btn wide" data-act="st-primore">Show ${Math.min(10, all.length - n)} more</button>` : ''}`;
  } else {
    const open = ui.stOpenT || {};
    body = Object.keys(byTopic).sort((a, b) => Number(a) - Number(b)).map((t) => {
      const secs = byTopic[t];
      const known = secs.map((x) => stSec(s, x)).filter((S) => S.known);
      const avg = known.length ? known.reduce((a, S) => a + S.ready, 0) / known.length : null;
      const w = secs.reduce((a, x) => a + d.secs[x].w, 0);
      return `<details class="block flush st-topic" data-t="${esc(t)}"${open[t] ? ' open' : ''}><summary data-act="st-topic" data-t="${esc(t)}">
        <span class="st-topic-n">${esc(t)}</span><span class="st-topic-t">${esc(d.topics[t] || '')}<small>${plural(secs.length, 'section')} · ${w.toFixed(0)}% of marks</small></span>
        <span class="st-topic-r">${avg == null ? '—' : `${stPct(avg)}%`}</span></summary>
        <ul class="st-rows">${secs.map(row).join('')}</ul></details>`;
    }).join('');
  }
  const hasMy = MN.HAS.includes(s);
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle(`${esc(SUBJ[s].name)} <span class="st-code">${esc(d.code)}</span>`, dt ? `${plural(dt.days, 'day')} to ${esc(dt.x.title)}, ${fmtDate(dt.x.date)}` : '')}
    <section class="block st-shead" style="--sc:${col(s).bg}">
      ${stRing(R.ready, stToneOf(R), 72)}
      <div><p class="st-big">${stPct(R.ready)}% ready</p><p class="fine">${R.seen} of ${d.secIds.length} sections have enough evidence to judge.</p></div>
    </section>
    <div class="st-actions">
      ${hasMy ? `<button class="st-act" data-act="st-notes" data-s="${s}"><span class="st-ico" aria-hidden="true">📖</span>Your notes</button>` : ''}
      ${QZ.CARDS.some((c) => c.s === s) ? `<button class="st-act" data-act="st-weakquiz" data-s="${s}"><span class="st-ico" aria-hidden="true">⚡️</span>Weak-topic quiz</button>` : ''}
      <a class="st-act" href="${esc(d.finder)}" target="_blank" rel="noopener"><span class="st-ico" aria-hidden="true">🔎</span>Question finder</a>
    </div>
    <div class="qz-seg st-sort" role="radiogroup" aria-label="Order"><button role="radio" aria-checked="${sort === 'syl'}" class="${sort === 'syl' ? 'on' : ''}" data-act="st-sort" data-v="syl">By topic</button><button role="radio" aria-checked="${sort === 'pri'}" class="${sort === 'pri' ? 'on' : ''}" data-act="st-sort" data-v="pri">Most urgent</button></div>
    ${body}
    ${stCreditHTML(s)}`;
}

function stSecHTML(s, sec) {
  const d = ST.M[s], x = d.secs[sec], S = stSec(s, sec), e = S.e;
  const tab = ui.st.tab2 || 'learn';
  const ev = [];
  if (e.quiz.tot) ev.push(`Quiz: ${e.quiz.known} of ${e.quiz.tot} cards known${e.quiz.seen < e.quiz.tot ? `, ${e.quiz.tot - e.quiz.seen} not met yet` : ''}`);
  if (e.pq.n) ev.push(`Past-paper parts: ${e.pq.got}/${e.pq.max} marks over ${plural(e.pq.n, 'part')}`);
  if (e.lib) ev.push(`Whole papers logged that test it: ${e.lib}`);
  if (e.pr.n) ev.push(`Practice questions: ${e.pr.ok} of ${e.pr.n} right`);
  if (e.sr != null) ev.push(`Your own rating: ${['Not started', 'Shaky', 'OK', 'Confident'][e.sr]}`);
  const notes = (d.notes && d.notes.includes(sec)) || MN.HAS.includes(s);
  const prac = (d.prac || {})[sec] || 0;
  const tabs = [['learn', 'Overview'], notes ? ['notes', 'Notes'] : null, prac ? ['prac', 'Practice'] : null, x.q ? ['past', 'Past papers'] : null].filter(Boolean);
  let body = '';
  if (tab === 'notes') body = stNotesHTML(s, sec);
  else if (tab === 'prac') body = stPracHTML(s, sec);
  else if (tab === 'past') body = '<div id="stPast"><p class="fine">Loading the question list…</p></div>';
  else body = stLearnHTML(s, sec, S, ev);
  const ce = x.core >= 0.999 ? 'Core' : x.core <= 0.001 ? 'Extended only' : 'Core + Extended';
  return `<div class="detail-head"><button class="back" data-act="st-subj" data-s="${s}"><span aria-hidden="true">‹</span> ${esc(SUBJ[s].name)}</button></div>
    ${stTitle(`<span class="st-code">${esc(sec)}</span> ${esc(x.n)}`, `${ce} · ${x.w.toFixed(1)}% of exam marks · ${plural(x.q, 'past-paper part')}`)}
    <div class="qz-seg st-tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-act="st-tab2" data-v="${k}">${esc(t)}</button>`).join('')}</div>
    ${body}`;
}

function stLearnHTML(s, sec, S, ev) {
  const x = ST.M[s].secs[sec];
  const cards = stCardsOf(s, sec), defs = stDefsOf(s, sec);
  const rate = S.e.sr;
  const pts = x.p.map((p) => `<li class="${p[1] === 'E' ? 'ext' : ''}"><span class="st-lvl${p[1] === 'E' ? ' e' : ''}">${p[1] === 'E' ? 'E' : 'C'}</span><span>${esc(p[2])}</span></li>`).join('');
  return `<section class="block st-secsum" style="--sc:${col(s).bg}">
      <div class="st-secnums">
        ${stRing(S.known ? S.ready : 0, stTone(S), 64)}
        <div><p class="st-big">${S.known ? `${stPct(S.ready)}% ready` : 'Not judged yet'}</p><p class="fine">${STONE_WORD[stTone(S)]}${x.er >= 0.5 ? '. Examiners often comment on mistakes here.' : ''}</p></div>
      </div>
      ${ev.length ? `<details class="st-ev"><summary>Based on ${plural(ev.length, 'source')}</summary><ul>${ev.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : '<p class="fine">No evidence yet. Quiz it, try past-paper parts, or rate yourself below.</p>'}
      <p class="st-rate-l">How sure do you feel?</p>
      <div class="qz-seg st-rate" role="radiogroup">${['Not started', 'Shaky', 'OK', 'Confident'].map((t, i) => `<button role="radio" class="${rate === i ? 'on' : ''}" aria-checked="${rate === i}" data-act="st-rate" data-s="${s}" data-sec="${esc(sec)}" data-c="${i}">${t}</button>`).join('')}</div>
    </section>
    <section class="block"><h3 class="h">Practise</h3>
      <p class="fine">${cards.length ? `${plural(cards.length, 'quiz card')} cover this section${defs.length ? `, ${plural(defs.length, 'definition')} among them` : ''}.` : 'No quiz cards cover this section yet.'}</p>
      ${cards.length ? `<button class="btn primary wide" data-act="st-quiz" data-s="${s}" data-sec="${esc(sec)}">Quiz ${plural(Math.min(10, cards.length), 'card')}</button>` : ''}</section>
    <details class="block st-syl"><summary><h3 class="h">What the syllabus asks</h3><span class="fine">${plural(x.p.length, 'point')}</span></summary>
      <ol class="st-pts">${pts}</ol>
      <p class="fine">C: Core, everyone sits it. E: Extended only.</p></details>
    ${stCreditHTML(s)}`;
}

/* PK's own notes: items for one section, cut out of the chapter HTML once. */
const stMyCache = {};
function stMyItem(s, ci, anchor) {
  const key = `${s}/${ci}`;
  if (!stMyCache[key]) {
    const t = document.createElement('template');
    t.innerHTML = ST.MY[s].chapters[ci].html;
    const m = {};
    t.content.querySelectorAll('.mn-i').forEach((a) => { m[a.id] = a.outerHTML.replace(/ id="[^"]*"/, ''); });
    stMyCache[key] = m;
  }
  return stMyCache[key][anchor] || '';
}

function stNotesHTML(s, sec) {
  const hasMy = MN.HAS.includes(s);
  if (hasMy && !ST.MY[s]) { ST.need('m', s).then(() => { if (ui.tab === 'study') renderStudy(); }); return '<section class="block"><p class="fine">Loading your notes…</p></section>'; }
  const gen = ST.M[s].notes && ST.M[s].notes.includes(sec);
  if (gen && !ST.N[s]) { ST.need('n', s).then(() => { if (ui.tab === 'study') renderStudy(); }); return '<section class="block"><p class="fine">Loading notes…</p></section>'; }
  const mine = hasMy ? (ST.MY[s].bySec[sec] || []) : [];
  const genHTML = gen ? (ST.N[s][sec] || '') : '';
  const x = ST.M[s].secs[sec];
  const t = document.createElement('template'); t.innerHTML = genHTML;
  const svgs = [...t.content.querySelectorAll('svg')].map((e) => e.outerHTML);
  const extras = [...t.content.querySelectorAll('.tip, .trap')].map((e) => e.outerHTML).join('');
  const keys = [...t.content.querySelectorAll('li')].slice(0, 4).map((e) => e.innerHTML);
  const itemsHTML = mine.map((m) => stMyItem(s, m[0], m[1]));
  const cards = stCardsFrom(itemsHTML);
  const done = state.nl[`${s}/${sec}`];
  const recall = !!ui.stRecall;
  const steps = [['ls-pic', 'Picture it', svgs.length || keys.length], ['ls-read', 'Read', itemsHTML.length || genHTML], ['ls-flip', 'Flip cards', cards.length], ['ls-check', 'Check', true]].filter((x) => x[2]);
  let out = `<section class="block tu-lesson">
    <div class="tu-lesson-h">${mascotSVG(done ? 'cheer' : 'happy', 56, tuLevel(tuTotalXP()).i)}<div><p class="tu-kicker">${done ? `Lesson done ${done.d === todayISO() ? 'today' : `on ${fmtDate(done.d)}`}` : 'Lesson'}</p><h3 class="h">${esc(x.n)}</h3></div></div>
    <ol class="tu-steps">${steps.map(([id, l], i) => `<li><button data-act="st-jump" data-id="${id}"><span>${i + 1}</span>${l}</button></li>`).join('')}</ol></section>`;
  if (svgs.length || keys.length) {
    out += `<section class="block tu-pic-it" id="ls-pic"><p class="tu-kicker">Step 1 · Picture it</p>
      ${svgs.length ? `<div class="tu-diagrams">${svgs.join('')}</div>` : ''}
      ${keys.length ? `<h4>The big ideas</h4><ul class="tu-keys">${keys.map((k) => `<li>${k}</li>`).join('')}</ul>` : ''}</section>`;
  }
  if (itemsHTML.length) {
    const n = ui.stMyN || 8;
    out += `<section class="block flushx" id="ls-read"><div class="tu-read-h"><p class="tu-kicker">Step 2 · Read your notes</p>
        <button class="st-toggle" role="switch" aria-checked="${recall}" data-act="st-recall"><span>Hide answers</span><i aria-hidden="true"></i></button></div>
      ${recall ? '<p class="fine">Say each definition in your head, then tap it to check.</p>' : ''}
      <div class="mn flow${recall ? ' recall' : ''}">${itemsHTML.slice(0, n).join('')}</div>
      ${itemsHTML.length > n ? `<button class="btn wide" data-act="st-mymore">Show ${Math.min(8, itemsHTML.length - n)} more</button>` : ''}
      <div class="btn-row">${[...new Set(mine.map((m) => m[0]))].slice(0, 2).map((ci) => { const c = ST.MY[s].chapters[ci]; return `<button class="btn small" data-act="st-ch" data-s="${s}" data-nc="${ci}">Whole chapter: ${esc(c.title)}</button>`; }).join('')}</div></section>`;
  } else if (genHTML) {
    out += `<section class="block st-notes" id="ls-read"><p class="tu-kicker">Step 2 · Read</p>${genHTML.replace(/<svg[\s\S]*?<\/svg>/g, '')}</section>`;
  }
  if (cards.length) out += `<section class="block tu-flip" id="ls-flip"><p class="tu-kicker">Step 3 · Flip cards</p>${stFlipHTML(s, sec, cards)}</section>`;
  if (extras && itemsHTML.length) out += `<section class="block st-notes"><h4>Common mistakes and exam tips</h4>${extras}</section>`;
  const prac = (ST.M[s].prac || {})[sec] || 0;
  out += `<section class="block tu-check" id="ls-check"><p class="tu-kicker">Step 4 · Check yourself</p>
    <div class="tu-check-b">${prac ? `<button class="st-act" data-act="st-tab2" data-v="prac"><span class="st-ico" aria-hidden="true">✍️</span>${plural(prac, 'practice question')}</button>` : ''}
    ${x.q ? (pkHas(s) ? `<button class="st-act" data-act="tu-playsec" data-s="${s}" data-sec="${esc(sec)}"><span class="st-ico" aria-hidden="true">🎯</span>10 past-paper questions</button>` : `<button class="st-act" data-act="st-tab2" data-v="past"><span class="st-ico" aria-hidden="true">🎯</span>Past-paper questions</button>`) : ''}
    ${stCardsOf(s, sec).length ? `<button class="st-act" data-act="st-quiz" data-s="${s}" data-sec="${esc(sec)}"><span class="st-ico" aria-hidden="true">⚡️</span>Quiz cards</button>` : ''}</div>
    <button class="btn primary wide" data-act="st-lessondone" data-s="${s}" data-sec="${esc(sec)}">${done && done.d === todayISO() ? 'Lesson done today ✓' : 'I’ve finished this lesson (+20 XP)'}</button></section>`;
  if (genHTML && itemsHTML.length) out += `<details class="block st-notes"><summary><h3 class="h">Short summary</h3><span class="fine">Written for this app</span></summary>${genHTML}</details>`;
  return out;
}

/* Flip cards from your notes: the title on the front, what to memorise on the back. */
function stCardsFrom(itemsHTML) {
  const out = [];
  const t = document.createElement('template'); t.innerHTML = itemsHTML.join('');
  t.content.querySelectorAll('.mn-i').forEach((el) => {
    const h = el.querySelector('h5'); const title = h ? h.textContent.trim() : '';
    const back = el.querySelector('.mn-b.memo p, .mn-b.know p, .mn-fx');
    if (title && back && back.textContent.trim().length > 3) out.push([title, back.innerHTML]);
  });
  return out;
}
function stFlipHTML(s, sec, cards) {
  const key = `${s}/${sec}`;
  const F = (ui.stFlip && ui.stFlip.key === key) ? ui.stFlip : (ui.stFlip = { key, i: 0, k: 0, again: 0, open: false });
  if (F.i >= cards.length) {
    return `<div class="tu-flip-done">${mascotSVG(F.k >= cards.length * 0.7 ? 'cheer' : 'happy', 80, tuLevel(tuTotalXP()).i)}<p><b>You knew ${F.k} of ${cards.length}.</b> ${F.k === cards.length ? 'Perfect!' : 'Flip the ones you missed again tomorrow.'}</p><button class="btn" data-act="st-fliprestart">Go again</button></div>`;
  }
  const [front, back] = cards[F.i];
  ui.tuVC = { model: back };
  return `<div class="tu-fc-prog"><span>${F.i + 1} / ${cards.length}</span><span>Knew ${F.k}</span></div>
    <button class="tu-card${F.open ? ' open' : ''}" data-act="st-flip" aria-label="Flip the card">
      <span class="tu-face front"><small>What is…</small><b>${esc(front)}</b><em>Tap to flip</em></span>
      <span class="tu-face back"><small>${esc(front)}</small><span>${back}</span></span></button>
    ${!F.open && tuCanListen() ? `<div class="tu-voice"><input type="hidden" id="tuVoice"><button class="btn small" data-act="tu-listen" data-into="tuVoice">🎙 Say the answer</button><span id="tuVoiceRes" class="fine"></span></div>` : ''}
    ${F.open ? `<div class="tu-fc-btns"><button class="btn" data-act="st-flipgrade" data-g="0">Not yet</button><button class="btn primary" data-act="st-flipgrade" data-g="1">I knew it</button></div>` : ''}`;
}

function stNotesHomeHTML(s) {
  if (!ST.MY[s]) { ST.need('m', s).then(() => { if (ui.tab === 'study') renderStudy(); }); return '<section class="block"><p class="fine">Loading your notes…</p></section>'; }
  const D = ST.MY[s];
  const items = D.chapters.map((c, i) => {
    const n = (c.html.match(/class="mn-i"/g) || []).length;
    return `<li><button class="st-row" data-act="st-ch" data-s="${s}" data-nc="${i}"><span class="st-row-n">${esc(c.n)}</span><span class="st-row-t">${esc(c.title)}<small>${plural(n, 'item')}${c.secs.length ? ` · syllabus ${c.secs.slice(0, 4).map(esc).join(', ')}${c.secs.length > 4 ? '…' : ''}` : ''}</small></span><span class="st-go" aria-hidden="true">›</span></button></li>`;
  }).join('');
  return `<div class="detail-head"><button class="back" data-act="st-subj" data-s="${s}"><span aria-hidden="true">‹</span> ${esc(SUBJ[s].name)}</button></div>
    ${stTitle('Your notes', `${esc(SUBJ[s].name)} · ${plural(D.chapters.length, 'chapter')}. Figures are left out; your PDFs have them.`)}
    <section class="block flush"><ul class="st-rows">${items}</ul></section>`;
}

function stChapterHTML(s, ci) {
  if (!ST.MY[s]) { ST.need('m', s).then(() => { if (ui.tab === 'study') renderStudy(); }); return '<section class="block"><p class="fine">Loading your notes…</p></section>'; }
  const D = ST.MY[s], c = D.chapters[ci];
  if (!c) return '';
  const t = document.createElement('template'); t.innerHTML = c.html;
  const secs = [...t.content.querySelectorAll('.mn-s')];
  const open = ui.stOpenS || 0;
  const body = secs.map((el, k) => {
    const h = el.querySelector('h4'); const name = h ? h.textContent : 'Notes'; if (h) h.remove();
    const n = el.querySelectorAll('.mn-i').length;
    return `<details class="block flush mn-sec" id="mns-${k}"${k === open ? ' open' : ''}><summary><span>${esc(name)}</span><small>${n}</small></summary><div class="mn">${el.innerHTML}</div></details>`;
  }).join('');
  const prev = ci > 0 ? D.chapters[ci - 1] : null, next = D.chapters[ci + 1];
  return `<div class="detail-head"><button class="back" data-act="st-notes" data-s="${s}"><span aria-hidden="true">‹</span> Your notes</button></div>
    ${stTitle(`<span class="st-code">${esc(c.n)}</span> ${esc(c.title)}`, c.syl ? esc(c.syl) : '')}
    ${c.secs.length ? `<div class="st-chips">${c.secs.map((x) => ST.M[s].secs[x] ? `<button class="st-chip" data-act="st-sec" data-s="${s}" data-sec="${esc(x)}" data-tab2="learn">${esc(x)} ${esc(ST.M[s].secs[x].n)}</button>` : '').join('')}</div>` : ''}
    ${body}
    <nav class="st-pager">${prev ? `<button class="btn" data-act="st-ch" data-s="${s}" data-nc="${ci - 1}">‹ ${esc(prev.title)}</button>` : '<span></span>'}${next ? `<button class="btn" data-act="st-ch" data-s="${s}" data-nc="${ci + 1}">${esc(next.title)} ›</button>` : ''}</nav>`;
}

/* Original practice questions, one at a time. Each is { id, sec, lvl, q (html), opts?, a, m (mark points html), marks }. */
function stPracHTML(s, sec) {
  const list = ST.P[s];
  if (!list) { ST.need('p', s).then(() => { if (ui.tab === 'study') renderStudy(); }); return '<section class="block"><p class="fine">Loading practice questions…</p></section>'; }
  const qs = list.filter((q) => q.sec === sec);
  if (!qs.length) return '<section class="block"><p class="fine">No practice questions for this section yet.</p></section>';
  const i = Math.min(qs.length - 1, (ui.stPi || {})[`${s}/${sec}`] || 0);
  const q = qs[i];
  const r = state.pr[q.id];
  const shown = (ui.stOpen || {})[q.id];
  const dots = qs.map((x, k) => { const g = state.pr[x.id]; return `<button class="st-dot2${k === i ? ' cur' : ''}${g ? ` ${['low', 'mid', 'good'][g.g]}` : ''}" data-act="st-pi" data-s="${s}" data-sec="${esc(sec)}" data-i="${k}" aria-label="Question ${k + 1}${g ? `, ${['wrong', 'partly right', 'right'][g.g]}` : ''}"></button>`; }).join('');
  const opts = q.opts ? `<ol class="st-opts" type="A">${q.opts.map((o, k) => `<li class="${shown && k === q.a ? 'right' : ''}"><span class="st-opt-l">${'ABCD'[k]}</span><span>${o}</span></li>`).join('')}</ol>` : '';
  const ans = shown ? `<div class="st-ans"><p class="st-ans-h">${q.opts ? `Answer: ${'ABCD'[q.a]}` : 'Mark scheme'}</p>${q.m || ''}</div>
      <p class="st-rate-l">How did you do?</p>
      <div class="qz-seg st-mark3">${[['Wrong', 0], ['Partly', 1], ['Right', 2]].map(([t, g]) => `<button class="${r && r.g === g ? 'on' : ''}" data-act="st-prmark" data-id="${esc(q.id)}" data-s="${s}" data-sec="${esc(sec)}" data-g="${g}">${t}</button>`).join('')}</div>`
    : `<button class="btn primary wide" data-act="st-prshow" data-id="${esc(q.id)}">Show answer</button>`;
  return `<section class="block st-pq">
      <div class="st-pq-h"><span class="st-count">Question ${i + 1} of ${qs.length}</span><span class="st-lvl${q.lvl === 'E' ? ' e' : ''}">${q.lvl === 'E' ? 'Extended' : 'Core'}</span>${q.marks ? `<span class="fine">${plural(q.marks, 'mark')}</span>` : ''}</div>
      <div class="st-pq-q">${q.q}</div>${opts}${ans}
    </section>
    <nav class="st-pager"><button class="btn" data-act="st-pi" data-s="${s}" data-sec="${esc(sec)}" data-i="${i - 1}" ${i ? '' : 'disabled'}>‹ Previous</button>
      <div class="st-dots">${dots}</div>
      <button class="btn${r ? ' primary' : ''}" data-act="st-pi" data-s="${s}" data-sec="${esc(sec)}" data-i="${i + 1}" ${i < qs.length - 1 ? '' : 'disabled'}>Next ›</button></nav>
    <p class="fine st-center">Original questions in the exam’s style, written for this app. Try each on paper first.</p>`;
}

/* Past-paper parts of a section: references only, each opening in the private finder. */
function stFillPast() {
  const { s, sec } = ui.st;
  ST.need('q', s).then(() => {
    const box = $('#stPast');
    if (!box || ui.st.s !== s || ui.st.sec !== sec) return;
    box.outerHTML = stPastHTML(s, sec);
  });
}
const stPartKey = (code, part) => `pq/${code}/${part}`;
function stPastHTML(s, sec) {
  const refs = (ST.Q[s] || {})[sec] || [];
  const f = ui.stPast || { mine: true, lvl: '', diff: '', todo: true, n: 15 };
  ui.stPast = f;
  // The components you sit (Paper Library papers), e.g. 2, 4 and 6 for Extended sciences.
  const mine = new Set((SUBJ[s].papers || []).map((p) => String(p.n)));
  let list = refs.filter((r) => (!f.mine || mine.has(r[0].split('_')[2][0])) && (!f.lvl || r[3] === f.lvl) && (!f.diff || (f.diff === 'easy' ? r[4] <= 2 : f.diff === 'mid' ? r[4] === 3 : r[4] >= 4)));
  const doneN = refs.filter((r) => state.pq[stPartKey(r[0], r[1])]).length;
  if (f.todo) list = list.filter((r) => !state.pq[stPartKey(r[0], r[1])]);
  // newest first; within a paper keep question order
  list = list.slice().sort((a, b) => b[0].slice(6, 8).localeCompare(a[0].slice(6, 8)) || 'wsm'.indexOf(a[0][5]) - 'wsm'.indexOf(b[0][5]) || a[0].localeCompare(b[0]) || a[1].localeCompare(b[1], undefined, { numeric: true }));
  const shown = list.slice(0, f.n);
  const seg = (k, opts) => `<div class="qz-seg">${opts.map(([v, t]) => `<button class="${String(f[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(f[k]) === String(v)}" data-act="st-pf" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const items = shown.map((r) => {
    const [code, part, mk, lv, df] = r;
    const [, se, cv] = code.split('_');
    const rec = state.pq[stPartKey(code, part)];
    const link = `${ST.M[s].finder}#q-${code.replace(/_/g, '-')}-${part.replace(/[()]+/g, '-').replace(/-+$/, '').replace(/-+/g, '-')}`;
    const btn = (t, v) => `<button class="${rec && rec.s === v ? 'on' : ''}" data-act="st-pq" data-s="${s}" data-sec="${esc(sec)}" data-code="${esc(code)}" data-part="${esc(part)}" data-m="${mk}" data-v="${v}">${t}</button>`;
    const half = Math.max(1, Math.round(mk / 2));
    return `<li class="st-pp${rec ? ' done' : ''}">
      ${pkQ(s, code, part) ? `<button class="st-pp-l" data-act="tu-playone" data-s="${s}" data-code="${esc(code)}" data-part="${esc(part)}" data-sec="${esc(sec)}">` : `<a class="st-pp-l" href="${esc(link)}" target="_blank" rel="noopener">`}<b>20${esc(se.slice(1))} ${SER_NAME[se[0]]} · ${esc(ST.M[s].code)}/${esc(cv)} · Q${esc(part)}</b>
      <small>${plural(mk, 'mark')} · ${lv === 'E' ? 'Extended' : 'Core'} · difficulty ${df} of 5</small>${pkQ(s, code, part) ? '</button>' : '</a>'}
      <div class="st-mark"><span>Marks</span>${btn('0', 0)}${mk > 2 ? btn(String(half), half) : mk === 2 ? btn('1', 1) : ''}${btn(String(mk), mk)}${rec && ![0, half, mk].includes(rec.s) ? `<button class="on">${rec.s}</button>` : ''}</div></li>`;
  }).join('');
  return `<section class="block" id="stPast">
    ${pkHas(s) ? `<button class="btn primary wide" data-act="tu-playsec" data-s="${s}" data-sec="${esc(sec)}">Play 10 questions here</button><p class="fine">Or tap any question below to answer it in the app.` : `<button class="btn wide" data-act="st-packs">Answer these inside the app</button><p class="fine">Tap a question to open it in your private question finder (sign in to Claude), answer it on paper, check the mark scheme there, then record your marks here.`} ${doneN ? `${doneN} of ${refs.length} parts marked.` : `${refs.length} parts from 2021–2026.`}</p>
    <div class="st-filters">${seg('mine', [[true, `Your papers (${[...mine].join(', ')})`], [false, 'All papers']])}${seg('lvl', [['C', 'Core'], ['E', 'Extended'], ['', 'Both']])}${seg('diff', [['easy', 'Easier'], ['mid', 'Medium'], ['hard', 'Harder'], ['', 'Any']])}${seg('todo', [[true, 'Not marked'], [false, 'All']])}</div>
    ${items ? `<ul class="st-pps">${items}</ul>` : '<p class="fine">No parts match these filters.</p>'}
    ${list.length > shown.length ? `<button class="btn small" data-act="st-pmore">Show more (${list.length - shown.length} left)</button>` : ''}
  </section>`;
}

/* A small tile on the Stats page. */
function studyTile() {
  if (!stSubjects().length) return '';
  const next = stNext(stSubjects(), 3);
  return `<section class="wt" data-act="go" data-tab="study" aria-label="Study next. Open the Study tab.">${tileHead('Study next', 'data-act="go" data-tab="study"')}
    <p class="tu-tile">${mascotSVG(tuDayXP(todayISO()) >= TU_GOAL ? 'cheer' : 'happy', 40, tuLevel(tuTotalXP()).i)}<span><b>🔥 ${tuStreak()}</b> day streak · <b>${tuDayXP(todayISO())}</b>/${TU_GOAL} XP today</span></p>
    <ul class="st-tile">${next.map((x) => `<li><span class="st-dot" style="--sc:${col(x.s).bg}"></span><span><b>${esc(SUBJ[x.s].name)}</b> ${esc(ST.M[x.s].secs[x.sec].n)}</span></li>`).join('')}</ul></section>`;
}

/* ───────────── actions ───────────── */

function studyGo(st, opts = {}) {
  ui.st = st;
  if (st && st.sec) { ui.stPast = null; ui.stMyN = 8; }
  stInvalidate();
  renderStudy();
  if (!opts.keepScroll) window.scrollTo({ top: 0 });
}

function studyClick(el, act, d) {
  switch (act) {
    case 'st-home': studyGo({}); break;
    case 'st-subj': studyGo({ s: d.s }); break;
    case 'st-notes': studyGo({ s: d.s, notes: true }); break;
    case 'st-packs': studyGo({ packs: true }); break;
    case 'st-jump': { const t = document.getElementById(d.id); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); break; }
    case 'st-recall': ui.stRecall = !ui.stRecall; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-flip': ui.stFlip.open = !ui.stFlip.open; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-flipgrade': { const F = ui.stFlip; if (d.g === '1') F.k++; F.i++; F.open = false; tuXP(d.g === '1' ? 3 : 1); const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); break; }
    case 'st-fliprestart': ui.stFlip = null; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-lessondone': {
      const k = `${d.s}/${d.sec}`, cur = state.nl[k];
      if (cur && cur.d === todayISO()) break;
      setRec(`nl/${k}`, { d: todayISO(), n: ((cur && cur.n) || 0) + 1, k: (ui.stFlip && ui.stFlip.key === k) ? ui.stFlip.k : 0 });
      tuXP(20, `learn:${d.s}:${d.sec}`); if (cur) tuXP(0, `rev:${d.s}:${d.sec}`); tuConfetti();
      const y = window.scrollY; renderStudy(); window.scrollTo({ top: y });
      break;
    }
    case 'st-ch': ui.stOpenS = 0; studyGo({ s: d.s, nc: Number(d.nc) }); break;
    case 'st-allplan': ui.stAllPlan = !ui.stAllPlan; renderStudy(); break;
    case 'st-primore': ui.stPriN = (ui.stPriN || 10) + 10; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-mymore': ui.stMyN = (ui.stMyN || 8) + 8; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-topic': {
      // let the <details> toggle itself, just remember which topics are open
      const o = ui.stOpenT = ui.stOpenT || {};
      const det = el.closest('details');
      setTimeout(() => { o[d.t] = det && det.open; }, 0);
      return 'native';
    }
    case 'st-pi': {
      const k = `${d.s}/${d.sec}`;
      ui.stPi = { ...(ui.stPi || {}), [k]: Math.max(0, Number(d.i)) };
      renderStudy();
      const box = document.querySelector('.st-pq'); if (box && box.getBoundingClientRect().top < 60) box.scrollIntoView({ block: 'start' });
      break;
    }
    case 'st-sec':
      if (ui.tab !== 'study') { ui.tab = 'study'; renderChrome(); }
      studyGo({ s: d.s, sec: d.sec, tab2: d.tab2 || 'learn' });
      break;
    case 'st-tab2': ui.st.tab2 = d.v; ui.stMyN = 8; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: Math.min(y, 120) }); } break;
    case 'st-sort': ui.stSort = d.v; ui.stPriN = 10; renderStudy(); break;
    case 'st-core': setRec('ss/cfg', { core: !stCfg().core }); stInvalidate(); commit(); break;
    case 'st-weakquiz': stStartWeakQuiz(d.s ? [d.s] : null); break;
    case 'st-quiz': {
      const ids = QZ.shuffle(stCardsOf(d.s, d.sec).filter((id) => QZ.BY_ID[id]));
      const rank = (id) => { const r = state.quiz[id]; return !r ? 1 : r.g === 0 ? 0 : r.g === 1 ? 0.5 : 2 + (r.b || 0); };
      const pick = ids.sort((a, b) => rank(a) - rank(b)).slice(0, 10);
      if (!pick.length) { toast('No quiz cards for this section.'); break; }
      ui.tab = 'quiz'; ui.qzMode = 'quiz';
      qzStart(pick);
      break;
    }
    case 'st-rate': {
      const k = `sr/${d.s}/${d.sec}`, c = Number(d.c);
      setRec(k, state.srate[`${d.s}/${d.sec}`] && state.srate[`${d.s}/${d.sec}`].c === c ? null : { c, d: todayISO() });
      stInvalidate(); commit({ noRender: true }); renderStudy();
      break;
    }
    case 'st-pq': {
      const k = stPartKey(d.code, d.part), v = Number(d.v);
      const cur = state.pq[k];
      setRec(k, cur && cur.s === v ? null : { s: v, m: Number(d.m), sec: d.sec, d: todayISO() });
      stInvalidate(); commit({ noRender: true });
      const y = window.scrollY; renderStudy(); window.scrollTo({ top: y });
      break;
    }
    case 'st-pf': {
      const f = ui.stPast; f[d.k] = d.k === 'todo' || d.k === 'mine' ? d.v === 'true' : d.v; f.n = 15;
      const y = window.scrollY; renderStudy(); window.scrollTo({ top: y });
      break;
    }
    case 'st-pmore': { ui.stPast.n += 15; const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); break; }
    case 'st-prshow': ui.stOpen = { ...(ui.stOpen || {}), [d.id]: true }; { const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); } break;
    case 'st-prmark': {
      const cur = state.pr[d.id], g = Number(d.g);
      setRec(`pr/${d.id}`, cur && cur.g === g ? null : { g, sec: d.sec, subj: d.s, d: todayISO() });
      stInvalidate(); commit({ noRender: true });
      const y = window.scrollY; renderStudy(); window.scrollTo({ top: y });
      break;
    }
    default: break;
  }
}
