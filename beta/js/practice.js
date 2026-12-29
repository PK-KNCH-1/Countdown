/* Practice: the question player (recall cards, quick questions, real past-paper questions),
   timed exam mode and the mistake journal. */
'use strict';
const LET = ['A', 'B', 'C', 'D'];

/* ---------- starting sessions ---------- */
function newSession(title, items, opt = {}) {
  if (!items.length) { App.toast('No questions here yet.'); return; }
  App.session = { title, items, i: 0, streak: 0, best: 0, right: 0, scored: 0, max: 0, log: [], cur: {}, ...opt };
  App.go('play');
}
async function startRecall(opt = {}) {
  const subs = studySubjects().filter(hasDeck);
  const due = cardsDue();
  const need = new Set();
  for (const id of due) for (const s of subs) if (DATA.map[s].cards[id] || DATA.map[s].cards[id.replace(/^m-/, '')]) need.add(s);
  const weak = Model.next(subs, 4);
  for (const w of weak) need.add(w.s);
  App.toast('Getting your cards ready…', { ms: 1200 });
  await Promise.all([...need].map((s) => Loader.need('deck', s)));
  const items = [];
  for (const id of due) { const s = [...need].find((x) => cardById(x, id)); if (s) items.push({ t: 'card', s, id }); if (items.length >= 20) break; }
  for (const w of weak) { if (items.length >= 10) break; for (const c of shuffle(cardsOfSec(w.s, w.sec).filter((c) => !state.quiz[c.id])).slice(0, 3)) items.push({ t: 'card', s: w.s, id: c.id }); }
  newSession('Recall cards', items.slice(0, 20), { kind: 'recall', taskId: opt.taskId });
}
async function startPracSession(s, sec) {
  await Loader.need('prac', s);
  const qs = (DATA.prac[s] || []).filter((q) => q.sec === sec);
  newSession(DATA.map[s].secs[sec].n, shuffle(qs.slice()).map((q) => ({ t: 'prac', s, q })), { kind: 'prac' });
}
function startPastSession(qs, title, opt = {}) {
  const sorted = shuffle(qs.slice()).sort((a, b) => (state.pq[`${a.code}/${a.part}`] ? 1 : 0) - (state.pq[`${b.code}/${b.part}`] ? 1 : 0));
  newSession(title, sorted.slice(0, opt.n || 10).map((q) => ({ t: 'past', id: q.id })), { kind: 'past', ...opt });
}
function startPastPractice(s, opt = {}) {
  const weak = Model.next([s], 6);
  let pool = [];
  for (const w of weak) pool = pool.concat(Packs.ofSec(s, w.sec));
  if (pool.length < 10) pool = pool.concat(Packs.all(s));
  const live = pool.filter((q) => q.live), rest = pool.filter((q) => !q.live);
  const mix = shuffle(live).slice(0, 6).concat(shuffle(rest).slice(0, 4));
  startPastSession(mix, `${SHORT[s]}: weak topics`, opt);
}
function startMistakes(opt = {}) {
  const items = [];
  for (const m of mistakes().slice(0, 12)) {
    if (m.kind === 'pq') { const q = Packs.get(`${m.code}|${m.part}`); if (q) items.push({ t: 'past', id: q.id }); }
  }
  if (!items.length) { App.go('mistakes'); return; }
  newSession('Fix your mistakes', items.slice(0, 8), { kind: 'fix', taskId: opt.taskId });
}
async function startMixed() {
  const subs = studySubjects();
  const weak = Model.next(subs, 8);
  const items = [];
  await Promise.all([...new Set(weak.map((w) => w.s))].map((s) => Promise.all([Loader.need('prac', s), hasDeck(s) ? Loader.need('deck', s) : 0])));
  for (const w of weak) {
    const past = shuffle(Packs.ofSec(w.s, w.sec).filter((q) => q.live)).slice(0, 1).map((q) => ({ t: 'past', id: q.id }));
    const pr = shuffle((DATA.prac[w.s] || []).filter((q) => q.sec === w.sec)).slice(0, 1).map((q) => ({ t: 'prac', s: w.s, q }));
    const cd = hasDeck(w.s) ? shuffle(cardsOfSec(w.s, w.sec)).slice(0, 1).map((c) => ({ t: 'card', s: w.s, id: c.id })) : [];
    items.push(...past, ...pr, ...cd);
  }
  newSession('Mixed practice', shuffle(items).slice(0, 15), { kind: 'mixed' });
}

/* ---------- practice home ---------- */
Screens.practice = {
  tab: 'practice',
  render(p) {
    if (p[0]) return practiceSubject(p[0]);
    const subs = studySubjects();
    const missing = ['chem', 'phys', 'bio', 'maths', 'econ', 'ict'].filter((s) => !Packs.has(s));
    const m = mistakes().length;
    return `<div class="page"><header class="page-head"><div><h1 class="h1">Practice</h1><p class="lede">Real exam questions, answered right here, with marks and examiner notes.</p></div></header>
      ${missing.length === 6 ? packsPromo() : ''}
      <section><button class="card" style="display:flex;align-items:center;gap:16px;width:100%;text-align:left" data-act="mixed">
        <span class="ic" style="width:52px;height:52px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:var(--accent-ink);flex:none">${icon('bolt')}</span><div style="flex:1"><div class="h2">Mixed practice</div><p class="lede" style="font-size:14.5px">Fifteen questions from your weakest topics, mixed across subjects so they stick.</p></div>${icon('chev', 'chev')}</button></section>
      <section class="section"><div class="tools">
        <button class="tool" data-act="recall"><span class="ic">${icon('cards')}</span><span><span class="tt">Recall cards</span><br><span class="ts">${plural(cardsDue().length, 'card')} due</span></span></button>
        <button class="tool" data-go="mistakes"><span class="ic">${icon('journal')}</span><span><span class="tt">Mistakes</span><br><span class="ts">${plural(m, 'question')}</span></span></button>
        <button class="tool" data-go="papers-pick"><span class="ic">${icon('timer')}</span><span><span class="tt">Timed paper</span><br><span class="ts">Exam conditions</span></span></button>
        <button class="tool" data-go="duel"><span class="ic">${icon('users')}</span><span><span class="tt">Challenge a friend</span><br><span class="ts">Same ten questions</span></span></button>
      </div></section>
      <section class="section"><div class="section-head"><h2 class="h3">By subject</h2></div><div class="list">${subs.map((s) => {
        const n = Packs.has(s) ? Packs.meta[s].n : 0;
        return `<a class="row" href="#/practice/${s}">${dotOf(s)}<div class="grow"><div class="t1">${esc(SUBJ[s].name)}</div><div class="t2">${n ? `${n.toLocaleString()} past-paper questions` : 'Quick questions'}${Packs.has(s) && !Packs.complete(s) ? ' · pictures still being added' : ''}</div></div>${icon('chev', 'chev')}</a>`;
      }).join('')}</div></section>
      ${missing.length && missing.length < 6 ? `<section class="section"><a class="card flat" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit" href="#/packs">${icon('upload')}<div style="flex:1"><div class="t1" style="font-weight:600">Add the rest of your past papers</div><div class="muted" style="font-size:13.5px">${missing.map((s) => SHORT[s]).join(', ')}</div></div>${icon('chev', 'chev')}</a></section>` : ''}</div>`;
  },
};
function packsPromo() {
  return `<section style="margin-bottom:20px"><div class="card tint" style="display:flex;gap:14px;align-items:center">${grady('wow', 64)}<div style="flex:1"><div class="h3">Add your past papers</div><p class="lede" style="font-size:14.5px">Over 32,000 real questions from 2021 to 2026, kept privately on this device. It takes about a minute.</p><button class="btn sm" style="margin-top:10px" data-go="packs">Set up past papers</button></div></div></section>`;
}
Actions.mixed = () => startMixed();
function practiceSubject(s) {
  const d = DATA.map[s]; if (!d) return `<div class="page">${topbar('Practice')}</div>`;
  const has = Packs.has(s);
  const groups = {};
  for (const sec of d.secIds) (groups[d.secs[sec].t] = groups[d.secs[sec].t] || []).push(sec);
  return `<div class="page">${topbar(`${SUBJ[s].name} practice`)}
    <div class="grid2"><button class="card" style="text-align:left" data-act="pp-weak" data-s="${s}" ${has ? '' : 'disabled'}><span class="ic" style="color:var(--accent)">${icon('bolt')}</span><div class="h3" style="margin-top:8px">Weak topics</div><div class="muted" style="font-size:13.5px">Ten questions where you lose most marks</div></button>
      <button class="card" style="text-align:left" data-go="papers-pick/${s}" ${has ? '' : 'disabled'}><span class="ic" style="color:var(--accent)">${icon('timer')}</span><div class="h3" style="margin-top:8px">Full paper</div><div class="muted" style="font-size:13.5px">Timed, then marked</div></button></div>
    ${has ? '' : `<div class="card tint" style="margin-top:12px"><div class="h3">Past papers for ${SHORT[s]} are not on this device yet</div><p class="lede" style="font-size:14.5px">Quick questions still work below.</p><button class="btn sm" style="margin-top:10px" data-go="packs">Add past papers</button></div>`}
    ${Object.entries(groups).map(([t, secs]) => `<div class="topic-h">${esc(t)}. ${esc(d.topics[t] || '')}</div><div class="list">${secs.map((sec) => {
      const n = Packs.ofSec(s, sec).length; const S = Model.sec(s, sec);
      return `<button class="row" data-act="${n ? 'play-past' : 'play-prac'}" data-s="${s}" data-sec="${sec}"><div class="grow"><div class="t1">${esc(sec)} ${esc(d.secs[sec].n)}</div><div class="t2">${n ? plural(n, 'past-paper question') : 'Quick questions'} · ${S.known ? `${pct(S.ready)}% ready` : 'not tried'}</div></div><div class="bar" style="width:56px">${meter(S.ready, tone(S.ready, S.known))}</div></button>`;
    }).join('')}</div>`).join('')}</div>`;
}
Actions['pp-weak'] = (d) => startPastPractice(d.s);

/* ---------- the player ---------- */
const COMBO = { 3: 'Three in a row.', 5: 'Five in a row. You are warming up.', 8: 'Eight in a row.', 10: 'Ten in a row. That is exam form.', 15: 'Fifteen in a row.' };
function qText(t) { return esc(t).replace(/_{3,}/g, '<span class="blank"></span>').replace(/\n/g, '<br>'); }
function srcLine(q) { const c = codeParts(q.code); return `<div class="src"><span class="badge">${esc(SHORT[c.s])}</span><span>${esc(codeLabel(q.code))} · Q${esc(q.part)} · ${plural(q.marks, 'mark')}</span></div>`; }
Screens.play = {
  tab: 'practice', focus: true,
  render() {
    const S = App.session;
    if (!S) return `<div class="page">${topbar('Practice', 'close')}<div class="card empty">${grady('calm', 72)}<p class="h3">No session open</p><button class="btn" data-go="practice">Go to Practice</button></div></div>`;
    if (S.i >= S.items.length) return doneHTML(S);
    const it = S.items[S.i];
    const head = `<div class="p-top"><button class="icon-btn" data-act="end-session" aria-label="End">${icon('x')}</button>${meter(S.i / S.items.length)}<span class="p-streak num" aria-label="In a row">${S.streak >= 2 ? `${icon('flame', 'sm')}${S.streak}` : ''}</span></div>`;
    let body = '';
    if (it.t === 'card') body = cardItem(it, S);
    else if (it.t === 'prac') body = pracItem(it, S);
    else body = pastItem(it, S);
    return `<div class="player">${head}${body}</div>`;
  },
};
function reaction(ok, S, explain) {
  const combo = ok && COMBO[S.streak];
  const mood = ok ? (S.streak >= 3 ? 'proud' : 'happy') : 'sad';
  const title = ok ? (combo || pick(['Correct.', 'Right.', 'Yes, that is it.'])) : pick(['Not this time.', 'Close, but no.', 'That one is tricky.']);
  const sub = ok ? '' : (S.lastStreak >= 3 ? `That ended a run of ${S.lastStreak}. Read why, and the next one is yours.` : 'Read why below. Mistakes go to your journal so you can fix them later.');
  return `<div class="feedback ${ok ? 'good' : 'low'}">${grady(mood, 52)}<div><div class="ft">${title}</div>${sub ? `<div class="fb">${sub}</div>` : ''}${explain ? `<div class="fb" style="margin-top:6px">${explain}</div>` : ''}</div></div>`;
}
const nextBtn = (S) => `<div class="sticky-act"><button class="btn block" data-act="next-q">${S.i + 1 >= S.items.length ? 'See results' : 'Continue'}</button></div>`;
function scoreOne(S, ok, max = 1, got = ok ? 1 : 0) {
  S.max += max; S.scored += got;
  if (ok) { S.right++; S.streak++; S.best = Math.max(S.best, S.streak); } else { S.lastStreak = S.streak; S.streak = 0; }
}

/* recall card */
function cardItem(it, S) {
  const c = cardById(it.s, it.id); if (!c) return `<p class="muted">This card is missing.</p>${nextBtn(S)}`;
  const C = S.cur;
  if (!C.v && c.mcq.length) {
    const [p, right, wrongs, sets] = pick(c.mcq);
    const three = sets ? pick(sets).map((i) => wrongs[i]) : shuffle(wrongs.slice()).slice(0, 3);
    const opts = shuffle([right, ...three]); C.v = { p, opts, ans: opts.indexOf(right) };
  }
  const head = `<div class="src"><span class="badge">${esc(SHORT[it.s])}</span><span>Recall card</span></div>`;
  if (C.v) {
    const { p, opts, ans } = C.v;
    return `${head}<div class="qtext">${p}</div><div class="opts">${opts.map((o, i) => `<button class="opt${C.pick != null ? (i === ans ? ' right' : i === C.pick ? ' wrong' : '') : ''}" data-act="pick-card" data-i="${i}" ${C.pick != null ? 'disabled' : ''}><span class="L">${LET[i]}</span><span>${o}</span></button>`).join('')}</div>
      ${C.pick != null ? `${reaction(C.pick === ans, S, c.a)}${nextBtn(S)}` : ''}`;
  }
  return `${head}<div class="qtext">${c.q}</div>${C.flip ? `<div class="ms"><span class="lab">Answer</span>${c.a}</div><div class="grid2" style="margin-top:14px"><button class="btn ghost" data-act="grade-rc" data-g="0">Not yet</button><button class="btn" data-act="grade-rc" data-g="2">I knew it</button></div>` : `<div class="sticky-act"><button class="btn block" data-act="flip-rc">Show answer</button></div>`}`;
}
Actions['pick-card'] = (d, el) => {
  const S = App.session, it = S.items[S.i], C = S.cur; if (C.pick != null) return;
  C.pick = Number(d.i); const ok = C.pick === C.v.ans; const g = ok ? 2 : 0;
  setRec(`q/${it.id}`, qzNext(state.quiz[it.id], g, todayISO())); bumpQuizDay(g);
  scoreOne(S, ok); S.log.push({ ok, it }); App.rerender();
};
Actions['flip-rc'] = () => { App.session.cur.flip = true; App.rerender(); };
Actions['grade-rc'] = (d) => { const S = App.session, it = S.items[S.i]; const g = Number(d.g); setRec(`q/${it.id}`, qzNext(state.quiz[it.id], g, todayISO())); bumpQuizDay(g); scoreOne(S, g === 2); S.log.push({ ok: g === 2, it }); Actions['next-q'](); };

/* written practice question */
function pracItem(it, S) {
  const q = it.q, C = S.cur;
  const head = `<div class="src"><span class="badge">${esc(SHORT[it.s])}</span><span>Quick question · ${esc(DATA.map[it.s].secs[q.sec] ? DATA.map[it.s].secs[q.sec].n : q.sec)}</span></div>`;
  if (q.opts) return `${head}<div class="qtext">${q.q}</div><div class="opts">${q.opts.map((o, i) => `<button class="opt${C.pick != null ? (i === q.a ? ' right' : i === C.pick ? ' wrong' : '') : ''}" data-act="pick-prac" data-i="${i}" ${C.pick != null ? 'disabled' : ''}><span class="L">${LET[i]}</span><span>${o}</span></button>`).join('')}</div>${C.pick != null ? reaction(C.pick === q.a, S, q.m) + nextBtn(S) : ''}`;
  return `${head}<div class="qtext">${q.q}</div>${C.rev ? `<div class="ms"><span class="lab">Model answer</span>${q.a != null ? q.a : ''}${q.m ? `<br>${q.m}` : ''}</div><p class="eyebrow" style="margin:14px 0 0">How did you do?</p><div class="grid2" style="margin-top:8px;grid-template-columns:repeat(3,1fr)"><button class="btn ghost sm" data-act="grade-prac" data-g="0">Missed it</button><button class="btn ghost sm" data-act="grade-prac" data-g="1">Partly</button><button class="btn sm" data-act="grade-prac" data-g="2">Got it</button></div>` : `<textarea class="answer" placeholder="Write your answer here (optional)"></textarea><div class="sticky-act"><button class="btn block" data-act="rev-prac">Show the answer</button></div>`}`;
}
Actions['pick-prac'] = (d) => { const S = App.session, it = S.items[S.i], C = S.cur; if (C.pick != null) return; C.pick = Number(d.i); const ok = C.pick === it.q.a; setRec(`pr/${it.q.id}`, { g: ok ? 2 : 0, sec: it.q.sec, subj: it.s, d: todayISO() }); commit(); scoreOne(S, ok); S.log.push({ ok, it }); App.rerender(); };
Actions['rev-prac'] = () => { App.session.cur.rev = true; App.rerender(); };
Actions['grade-prac'] = (d) => { const S = App.session, it = S.items[S.i]; const g = Number(d.g); setRec(`pr/${it.q.id}`, { g, sec: it.q.sec, subj: it.s, d: todayISO() }); commit(); scoreOne(S, g === 2, 2, g); S.log.push({ ok: g === 2, it }); Actions['next-q'](); };

/* real past-paper question */
function pastItem(it, S) {
  const q = Packs.get(it.id); if (!q) return `<p class="muted">This question is not on this device. Add the past papers again in Settings.</p>${nextBtn(S)}`;
  const C = S.cur;
  const imgs = q.imgs.map((n) => `<div class="qimg"><img data-pk="${esc(n)}" alt="Question ${esc(q.part)} as printed in the paper"></div>`).join('');
  const showImg = q.pic || C.orig;
  const textBlock = q.pic ? `<div class="qtext pic-fallback" hidden>${qText(q.text)}<p class="muted" style="font-size:13.5px">The picture for this question is not on this device yet. Add the remaining pack files to see it.</p></div>` : `<div class="qtext">${qText(q.text)}</div>${!C.orig && q.imgs.length ? '<button class="btn quiet sm" data-act="orig" style="margin-top:6px;padding:0">' + icon('eye', 'sm') + ' See it as printed</button>' : ''}`;
  let ans = '';
  if (q.mcq) {
    const right = LET.indexOf(q.ans);
    const opts = q.live ? `<div class="opts">${q.opts.map((o, i) => `<button class="opt${C.pick != null ? (i === right ? ' right' : i === C.pick ? ' wrong' : '') : ''}" data-act="pick-past" data-i="${i}" ${C.pick != null ? 'disabled' : ''}><span class="L">${LET[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>`
      : `<div class="letters">${LET.map((L, i) => `<button class="opt${C.pick != null ? (i === right ? ' right' : i === C.pick ? ' wrong' : '') : ''}" data-act="pick-past" data-i="${i}" ${C.pick != null ? 'disabled' : ''}>${L}</button>`).join('')}</div>`;
    ans = opts + (C.pick != null ? reaction(C.pick === right, S, q.er ? `<b>Examiner:</b> ${esc(trimEr(q.er))}` : '') + nextBtn(S) : '');
    if (right < 0) ans = `${opts}<p class="muted" style="font-size:13.5px">The answer key for this one is missing, so it is not scored.</p>${nextBtn(S)}`;
  } else {
    const W = C.timed;
    if (!C.rev) {
      ans = W ? timedBlock(q, C) : `<textarea class="answer" placeholder="Write your answer, or answer on paper" style="margin-top:16px"></textarea>
        <div class="grid2" style="margin-top:12px"><button class="btn ghost" data-act="timed">${icon('timer', 'sm')} Timed on paper</button><button class="btn" data-act="rev-past">Mark scheme</button></div>`;
    } else {
      const marks = Math.min(q.marks, 20);
      ans = `${C.photo ? `<div class="qimg"><img src="${C.photo}" alt="Your written answer"></div>` : ''}
        <div class="ms"><span class="lab">Mark scheme</span>${esc(q.ms || 'The mark scheme for this part is missing.')}</div>
        ${q.er ? `<div class="ms"><span class="lab">What the examiners said</span>${esc(trimEr(q.er))}</div>` : ''}
        <p class="eyebrow" style="margin:16px 0 0">Mark yourself out of ${q.marks}</p>
        <div class="marks">${Array.from({ length: marks + 1 }, (_, i) => `<button data-act="mark-past" data-m="${i}">${i}</button>`).join('')}</div>`;
    }
  }
  return `${srcLine(q)}${textBlock}${showImg ? imgs : ''}${ans}`;
}
const trimEr = (t) => String(t).replace(/\s+/g, ' ').slice(0, 700);
Actions.orig = () => { App.session.cur.orig = true; App.rerender(); };
Actions['pick-past'] = (d) => {
  const S = App.session, q = Packs.get(S.items[S.i].id), C = S.cur; if (C.pick != null) return;
  C.pick = Number(d.i); const right = LET.indexOf(q.ans); const ok = C.pick === right;
  if (right >= 0) { setRec(`pq/${q.code}/${q.part}`, { s: ok ? q.marks : 0, m: q.marks, sec: q.sec, d: todayISO() }); commit(); scoreOne(S, ok, q.marks, ok ? q.marks : 0); }
  S.log.push({ ok, it: S.items[S.i] }); App.rerender();
};
Actions['rev-past'] = () => { const C = App.session.cur; clearInterval(C.tick); C.rev = true; App.rerender(); };
Actions['mark-past'] = (d) => {
  const S = App.session, q = Packs.get(S.items[S.i].id); const m = Number(d.m);
  setRec(`pq/${q.code}/${q.part}`, { s: m, m: q.marks, sec: q.sec, d: todayISO() }); commit();
  scoreOne(S, m >= q.marks * 0.7, q.marks, m); S.log.push({ ok: m >= q.marks * 0.7, it: S.items[S.i] });
  Actions['next-q']();
};
/* Timed answer on paper: a timer at about 1.2 minutes a mark, then a photo of what you wrote next to the mark scheme. */
function timedBlock(q, C) {
  const left = Math.max(0, C.end - Date.now());
  return `<div class="card center" style="margin-top:16px"><div class="eyebrow">Write your answer on paper</div><div class="big-timer" id="wt-timer">${fmtClock(left)}</div>
    <p class="muted" style="font-size:14px">About 1.2 minutes a mark, like the real exam.</p>
    <label class="btn ghost" style="margin-top:6px">${icon('camera', 'sm')} ${C.photo ? 'Retake photo' : 'Photo of my answer'}<input type="file" accept="image/*" capture="environment" hidden data-photo></label>
    ${C.photo ? `<div class="qimg"><img src="${C.photo}" alt="Your written answer"></div>` : ''}
    <button class="btn block" style="margin-top:12px" data-act="rev-past">I'm done: show mark scheme</button></div>`;
}
const fmtClock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
Actions.timed = () => {
  const S = App.session, q = Packs.get(S.items[S.i].id), C = S.cur;
  C.timed = true; C.end = Date.now() + Math.max(1, q.marks) * 72000;
  clearInterval(C.tick); C.tick = setInterval(() => { const el = $('#wt-timer'); if (!el) return clearInterval(C.tick); const l = C.end - Date.now(); el.textContent = l > 0 ? fmtClock(l) : 'Time'; }, 500);
  App.rerender();
};
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-photo]') && e.target.files[0] && App.session) { App.session.cur.photo = URL.createObjectURL(e.target.files[0]); App.rerender(); }
});
Actions['next-q'] = () => { const S = App.session; clearInterval(S.cur.tick); S.i++; S.cur = {}; App.rerender(); window.scrollTo(0, 0); };
Actions['end-session'] = () => { const S = App.session; if (S && S.i > 0 && S.i < S.items.length && !S.ended) { S.items = S.items.slice(0, S.i); S.ended = true; App.rerender(); } else { App.session = null; App.back('practice'); } };

function doneHTML(S) {
  if (!S.paid) {
    S.paid = true;
    const n = S.items.length; const xp = Math.max(5, S.right * 3 + (n >= 8 ? 10 : 0));
    App.xp(xp, S.taskId || null);
    S.xp = xp;
  }
  const n = S.log.length || S.items.length; const r = n ? S.right / n : 0;
  const mood = r >= 0.8 ? 'proud' : r >= 0.5 ? 'happy' : 'calm';
  const msg = r >= 0.8 ? 'Excellent. These topics are getting solid.' : r >= 0.5 ? 'Good work. The ones you missed are in your journal for later.' : 'Hard set. Every miss shows exactly what to learn next, and that is progress.';
  const duel = S.duel ? duelResultHTML(S) : '';
  return `<div class="player"><div class="center" style="padding-top:24px">${grady(mood, 120)}<h1 class="h1" style="margin-top:12px">${S.right} of ${n} right</h1><p class="lede">${msg}</p></div>
    <div class="stats" style="margin-top:22px"><div class="stat center"><div class="v num">${pct(r)}%</div><div class="l">score</div></div><div class="stat center"><div class="v num">${S.best}</div><div class="l">best run</div></div><div class="stat center"><div class="v num">+${S.xp || 0}</div><div class="l">points</div></div></div>
    ${duel}
    <div class="stack" style="margin-top:22px">${!S.duel && S.kind !== 'recall' ? `<button class="btn block ghost" data-act="duel-from">${icon('users', 'sm')} Challenge a friend with these</button>` : ''}
      <button class="btn block" data-act="finish">Done</button></div></div>`;
}
Actions.finish = () => { App.session = null; App.go('today'); };

/* ---------- choosing a paper and exam mode ---------- */
Screens['papers-pick'] = {
  tab: 'practice',
  render([s0]) {
    const subs = studySubjects().filter((s) => Packs.has(s));
    const s = s0 && Packs.has(s0) ? s0 : subs[0];
    if (!s) return `<div class="page">${topbar('Timed paper')}<div class="card empty">${grady('think', 72)}<p class="h3">Add your past papers first</p><p class="muted">Timed papers use the real questions from your packs.</p><button class="btn" data-go="packs">Set up past papers</button></div></div>`;
    const papers = Packs.papers(s);
    const comps = [...new Set(papers.map((p) => p.c.n))].sort();
    const comp = Number(App.ui.comp && App.ui.comp[s]) || comps[comps.length - 1];
    const list = papers.filter((p) => p.c.n === comp);
    return `<div class="page">${topbar('Timed paper')}
      <div class="pill-row">${subs.map((x) => `<button class="pill" aria-pressed="${x === s}" data-go="papers-pick/${x}">${dotOf(x)}${esc(SHORT[x])}</button>`).join('')}</div>
      <div class="pill-row" style="margin-top:10px">${comps.map((c) => `<button class="pill" aria-pressed="${c === comp}" data-act="comp" data-s="${s}" data-c="${c}">Paper ${c}</button>`).join('')}</div>
      <p class="muted" style="font-size:14px;margin:14px 2px">Pick a paper. You get the real time limit, no hints, and your marks and timing at the end.</p>
      <div class="list">${list.map((p) => { const x = state.xm[p.code]; const mk = p.qs.reduce((a, q) => a + q.marks, 0);
        return `<button class="row" data-act="exam-start" data-code="${p.code}"><div class="grow"><div class="t1">${SER_LONG[p.c.ser]} ${p.c.y} · variant ${p.c.v}</div><div class="t2">${p.code.replace('_', '/')} · ${plural(p.qs.length, 'question')} · ${mk} marks · ${durLabel(examMinutes(s, p))}</div></div>${x ? `<span class="badge ${tone(x.got / x.max)}">${pct(x.got / x.max)}%</span>` : icon('chev', 'chev')}</button>`; }).join('')}</div></div>`;
  },
};
Actions.comp = (d) => { App.ui.comp = { ...(App.ui.comp || {}), [d.s]: d.c }; App.rerender(); };
function examMinutes(s, p) {
  const comp = SUBJ[s].papers.find((x) => x.n === p.c.n);
  const e = comp && EXAMS.find((x) => x.s === s && x.p === comp.id);
  if (e && e.dur) { const h = /(\d+)h/.exec(e.dur), m = /(\d+)m/.exec(e.dur); return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0); }
  const mk = p.qs.reduce((a, q) => a + q.marks, 0);
  return p.qs.every((q) => q.mcq) ? 45 : Math.round(mk * 1.2 / 5) * 5;
}
const durLabel = (m) => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
Actions['exam-start'] = (d) => {
  const s = subjOfCode(d.code); const p = Packs.papers(s).find((x) => x.code === d.code); if (!p) return;
  const mins = examMinutes(s, p);
  App.exam = { code: p.code, s, qs: p.qs.map((q) => q.id), i: 0, ans: {}, t: {}, start: Date.now(), end: Date.now() + mins * 60000, mins, at: Date.now(), done: false };
  App.go('exam');
};
Screens.exam = {
  tab: 'practice', focus: true,
  render() {
    const X = App.exam; if (!X) return `<div class="page">${topbar('Timed paper', 'close')}<p>No paper open.</p></div>`;
    if (X.done) return examResultHTML(X);
    const q = Packs.get(X.qs[X.i]);
    const a = X.ans[q.id];
    const imgs = q.imgs.map((n) => `<div class="qimg"><img data-pk="${esc(n)}" alt="Question ${esc(q.part)} as printed"></div>`).join('');
    let ansUI;
    if (q.mcq) ansUI = `<div class="letters">${LET.map((L, i) => `<button class="opt${a === i ? ' right' : ''}" data-act="ex-pick" data-i="${i}">${L}</button>`).join('')}</div>`;
    else ansUI = `<textarea class="answer" data-ex-text placeholder="Write your answer, or answer on paper" style="margin-top:14px">${esc(a || '')}</textarea>`;
    return `<div class="player"><div class="p-top"><button class="icon-btn" data-act="ex-quit" aria-label="Stop">${icon('x')}</button>${meter(X.i / X.qs.length)}<span class="badge num" id="ex-clock">${fmtClock(X.end - Date.now())}</span></div>
      <div class="src"><span class="badge">Question ${X.i + 1} of ${X.qs.length}</span><span>${esc(q.part)} · ${plural(q.marks, 'mark')}</span></div>
      ${q.live ? `<div class="qtext">${qText(q.text)}</div><div class="list" style="margin-top:14px">${q.opts.map((o, i) => `<div class="row" style="min-height:0;padding:11px 14px"><b style="width:18px">${LET[i]}</b><div class="grow">${esc(o)}</div></div>`).join('')}</div>`
        : q.pic || q.mcq ? imgs : `<div class="qtext">${qText(q.text)}</div>${imgs ? `<details style="margin-top:8px"><summary class="muted" style="font-size:14px;cursor:pointer">See it as printed</summary>${imgs}</details>` : ''}`}
      ${ansUI}
      <div class="grid2 sticky-act"><button class="btn ghost" data-act="ex-move" data-d="-1" ${X.i === 0 ? 'disabled' : ''}>Back</button>${X.i + 1 < X.qs.length ? '<button class="btn" data-act="ex-move" data-d="1">Next</button>' : '<button class="btn" data-act="ex-finish">Finish paper</button>'}</div></div>`;
  },
  after() {
    const X = App.exam; if (!X || X.done) return;
    clearInterval(X.tick);
    X.tick = setInterval(() => { const el = $('#ex-clock'); if (!el) return clearInterval(X.tick); const l = X.end - Date.now(); el.textContent = l > 0 ? fmtClock(l) : 'Time up'; if (l <= 0) { clearInterval(X.tick); App.toast('Time is up. Finish the question you are on.'); } }, 1000);
  },
};
function exLog() { const X = App.exam; const id = X.qs[X.i]; X.t[id] = (X.t[id] || 0) + (Date.now() - X.at); X.at = Date.now(); const ta = $('[data-ex-text]'); if (ta) X.ans[id] = ta.value; }
Actions['ex-pick'] = (d) => { const X = App.exam; X.ans[X.qs[X.i]] = Number(d.i); App.rerender(); };
Actions['ex-move'] = (d) => { exLog(); const X = App.exam; X.i = clamp(X.i + Number(d.d), 0, X.qs.length - 1); App.rerender(); window.scrollTo(0, 0); };
Actions['ex-quit'] = () => { if (confirm('Stop this paper? Your answers so far will be lost.')) { clearInterval(App.exam.tick); App.exam = null; App.back('practice'); } };
Actions['ex-finish'] = () => {
  exLog(); const X = App.exam; clearInterval(X.tick); X.done = true; X.used = Math.round((Date.now() - X.start) / 60000); X.marks = {};
  X.skip = {};
  for (const id of X.qs) { const q = Packs.get(id); if (q.mcq) { if (/^[ABCD]$/.test(q.ans)) X.marks[id] = X.ans[id] === LET.indexOf(q.ans) ? q.marks : 0; else X.skip[id] = 1; } }
  App.rerender(); window.scrollTo(0, 0);
};
function examResultHTML(X) {
  const qs = X.qs.map((id) => Packs.get(id)).filter((q) => !(X.skip || {})[q.id]);
  const unmarked = qs.filter((q) => X.marks[q.id] == null);
  const got = Object.values(X.marks).reduce((a, b) => a + b, 0);
  const max = qs.filter((q) => X.marks[q.id] != null).reduce((a, q) => a + q.marks, 0);
  const tot = qs.reduce((a, q) => a + q.marks, 0);
  const maxT = Math.max(...qs.map((q) => X.t[q.id] || 0), 1);
  const per = (X.mins * 60000) / Math.max(1, tot);
  if (unmarked.length) {
    const q = unmarked[0];
    return `<div class="player"><div class="p-top"><span class="eyebrow">Marking: ${qs.length - unmarked.length + 1} of ${qs.length}</span></div>
      ${srcLine(q)}${q.pic ? '' : `<div class="qtext">${qText(q.text)}</div>`}${q.pic ? q.imgs.map((n) => `<div class="qimg"><img data-pk="${esc(n)}" alt=""></div>`).join('') : ''}
      <div class="ms"><span class="lab">Your answer</span>${esc(X.ans[q.id] || 'Answered on paper')}</div>
      <div class="ms"><span class="lab">Mark scheme</span>${esc(q.ms || 'Missing for this part.')}</div>
      <p class="eyebrow" style="margin:16px 0 0">Mark yourself out of ${q.marks}</p>
      <div class="marks">${Array.from({ length: Math.min(q.marks, 20) + 1 }, (_, i) => `<button data-act="ex-mark" data-id="${q.id}" data-m="${i}">${i}</button>`).join('')}</div></div>`;
  }
  if (!X.saved) {
    X.saved = true; const t = todayISO();
    for (const q of qs) setRec(`pq/${q.code}/${q.part}`, { s: X.marks[q.id], m: q.marks, sec: q.sec, d: t });
    setRec(`xm/${X.code}`, { got, max: tot, min: X.mins, used: X.used, d: t, t: qs.map((q) => Math.round((X.t[q.id] || 0) / 1000)) });
    const lk = codeToLib(X.code);
    if (lk) { const prev = state.lib[lk]; setRec(`p/${lk}`, { ...(prev || {}), done: true, marksObtained: got, marksTotal: tot, score: Math.round(100 * got / Math.max(1, tot)), date: t, markedAt: (prev && prev.markedAt) || Date.now() }); }
    commit(); App.xp(clamp(X.used, 5, 60), todaysPlan().find((x) => x.kind === 'exam' && x.s === X.s) ? todaysPlan().find((x) => x.kind === 'exam' && x.s === X.s).id : null);
  }
  const r = got / Math.max(1, tot);
  const slow = qs.filter((q) => (X.t[q.id] || 0) > per * q.marks * 1.6);
  return `<div class="player"><div class="center" style="padding-top:18px">${grady(r >= 0.7 ? 'proud' : r >= 0.5 ? 'happy' : 'calm', 110)}<h1 class="h1" style="margin-top:10px">${got} / ${tot} marks</h1><p class="lede">${pct(r)}% · ${X.used} of ${X.mins} minutes used</p></div>
    <section class="card" style="margin-top:20px"><div class="h3">Where your time went</div><p class="muted" style="font-size:13.5px;margin:4px 0 0">Each bar is one question. Orange bars took much longer than their marks are worth.</p>
      <div class="timebars">${qs.map((q) => `<i class="${slow.includes(q) ? 'slow' : ''}" style="height:${Math.max(3, 100 * (X.t[q.id] || 0) / maxT)}%" title="Question ${esc(q.part)}: ${Math.round((X.t[q.id] || 0) / 1000)} s"></i>`).join('')}</div>
      ${slow.length ? `<p style="font-size:14.5px;margin:12px 0 0">Slowest for its marks: question ${slow.slice(0, 3).map((q) => esc(q.part)).join(', ')}. In the real exam, move on and come back.</p>` : '<p style="font-size:14.5px;margin:12px 0 0">Your pace matched the marks well.</p>'}</section>
    <button class="btn block" style="margin-top:18px" data-act="ex-close">Done</button></div>`;
}
Actions['ex-mark'] = (d) => { App.exam.marks[d.id] = Number(d.m); App.rerender(); window.scrollTo(0, 0); };
Actions['ex-close'] = () => { App.exam = null; App.go('today'); };

/* ---------- mistake journal ---------- */
Screens.mistakes = {
  tab: 'practice',
  render() {
    const m = mistakes();
    const bySub = {}; for (const x of m) (bySub[x.s] = bySub[x.s] || []).push(x);
    return `<div class="page">${topbar('Mistake journal')}
      <p class="lede" style="margin:0 0 16px">Every question you lost marks on lands here. Fixing old mistakes is one of the fastest ways to gain marks.</p>
      ${m.length ? `<button class="btn block" data-act="fix-start">${icon('play', 'sm')} Retry up to eight now</button>
      ${Object.entries(bySub).map(([s, xs]) => `<div class="topic-h">${esc(SUBJ[s].name)} · ${xs.length}</div><div class="list">${xs.slice(0, 30).map((x) => {
        const sec = DATA.map[s] && DATA.map[s].secs[x.sec];
        return `<div class="row"><div class="grow"><div class="t1">${x.kind === 'pq' ? esc(codeLabel(x.code)) + ' · Q' + esc(x.part) : 'Quick question'}</div><div class="t2">${sec ? esc(sec.n) : ''} · ${x.got} of ${x.max} · ${x.d ? fmtDate(x.d) : ''}</div></div>${x.kind === 'pq' && Packs.get(`${x.code}|${x.part}`) ? `<button class="btn sm soft" data-act="fix-one" data-id="${x.code}|${x.part}">Retry</button>` : ''}</div>`;
      }).join('')}</div>`).join('')}`
      : `<div class="card empty">${grady('happy', 84)}<p class="h3">Nothing to fix</p><p class="muted">Questions you get wrong will appear here.</p></div>`}</div>`;
  },
};
Actions['fix-start'] = () => startMistakes({ taskId: todaysPlan().find((t) => t.kind === 'fix') ? todaysPlan().find((t) => t.kind === 'fix').id : null });
Actions['fix-one'] = (d) => newSession('Retry', [{ t: 'past', id: d.id }], { kind: 'fix' });
