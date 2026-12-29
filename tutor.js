/* Countdown tutor (v26): the study buddy.
   - Sprout, an original mascot drawn in code, who grows as you earn XP and reacts to how you do.
   - XP, a daily goal and a study streak (from quiz cards, past-paper questions, practice and lessons).
   - Exam dates you confirm or correct, and a daily plan built from the time left and your weak spots.
   - Private question packs: past-paper questions stored only on this device (IndexedDB), played in the app
     with live multiple choice, mark schemes and in-a-row streaks. Packs are Cambridge material for personal
     revision: they are never part of this public site. */

/* ───────── exam dates: your corrections win over the built-in timetable ───────── */
(function applyExamOverrides() {
  try {
    const ns = (document.querySelector('meta[name="cd-ns"]') || {}).content || '';
    const rec = JSON.parse(localStorage.getItem(ns + 'cd.rec') || '{}');
    let changed = false;
    for (const [k, r] of Object.entries(rec)) {
      if (!k.startsWith('ex/') || !r || !r.v) continue;
      const [, s, p] = k.split('/');
      const x = EXAMS.find((e) => e.s === s && e.p === p);
      if (x && r.v.date) { x.date = r.v.date; if (r.v.time) x.time = r.v.time; changed = true; }
    }
    if (changed) EXAMS.sort((a, b) => a.date.localeCompare(b.date) || (a.session === 'Afternoon') - (b.session === 'Afternoon'));
  } catch (e) { /* keep the built-in timetable */ }
})();

/* ───────── Sprout ───────── */
const TU_LEVELS = [[0, 'Seed'], [120, 'Sprout'], [400, 'Seedling'], [1000, 'Sapling'], [2200, 'Young tree'], [4000, 'Tree'], [7000, 'Blossom tree']];
function tuLevel(total) {
  let i = 0;
  while (i + 1 < TU_LEVELS.length && total >= TU_LEVELS[i + 1][0]) i++;
  const next = TU_LEVELS[i + 1];
  return { i, name: TU_LEVELS[i][1], next: next ? next[0] : null, nextName: next ? next[1] : null, from: TU_LEVELS[i][0] };
}

/* mood: happy | cheer | sad | sleepy | think | wow. lvl: 0..6 (more leaves, then a flower). */
function mascotSVG(mood = 'happy', size = 96, lvl = 1) {
  const leaves = Math.min(5, 1 + lvl);
  const leaf = (a, l) => `<path d="M0 0 C ${-l * 0.45} ${-l * 0.35} ${-l * 0.35} ${-l} 0 ${-l} C ${l * 0.35} ${-l} ${l * 0.45} ${-l * 0.35} 0 0 Z" transform="rotate(${a})" class="ms-leaf"/>`;
  let crown = '';
  const angs = [[0], [-28, 28], [-40, 0, 40], [-50, -16, 16, 50], [-60, -30, 0, 30, 60]][leaves - 1];
  angs.forEach((a, k) => { crown += leaf(a, k % 2 ? 26 : 30); });
  const flower = lvl >= 6 ? '<g transform="translate(0,-30)"><circle r="7" class="ms-pet"/><circle cx="7" r="5" class="ms-pet"/><circle cx="-7" r="5" class="ms-pet"/><circle cy="-7" r="5" class="ms-pet"/><circle r="3.5" class="ms-mid"/></g>' : '';
  const eyes = {
    happy: '<circle cx="-13" cy="-4" r="6" class="ms-eye"/><circle cx="13" cy="-4" r="6" class="ms-eye"/><circle cx="-11" cy="-6" r="2" class="ms-shine"/><circle cx="15" cy="-6" r="2" class="ms-shine"/>',
    cheer: '<path d="M-19 -3 Q-13 -11 -7 -3" class="ms-line"/><path d="M7 -3 Q13 -11 19 -3" class="ms-line"/>',
    wow: '<circle cx="-13" cy="-5" r="7" class="ms-eye"/><circle cx="13" cy="-5" r="7" class="ms-eye"/><circle cx="-10" cy="-8" r="2.4" class="ms-shine"/><circle cx="16" cy="-8" r="2.4" class="ms-shine"/>',
    sad: '<circle cx="-13" cy="-2" r="5.5" class="ms-eye"/><circle cx="13" cy="-2" r="5.5" class="ms-eye"/><path d="M-20 -9 L-8 -13" class="ms-line"/><path d="M20 -9 L8 -13" class="ms-line"/><path d="M-18 4 q-3 7 0 9 q3 -2 0 -9" class="ms-tear"/>',
    sleepy: '<path d="M-19 -3 Q-13 2 -7 -3" class="ms-line"/><path d="M7 -3 Q13 2 19 -3" class="ms-line"/>',
    think: '<circle cx="-11" cy="-7" r="5.5" class="ms-eye"/><circle cx="15" cy="-7" r="5.5" class="ms-eye"/><circle cx="-9" cy="-9" r="1.8" class="ms-shine"/><circle cx="17" cy="-9" r="1.8" class="ms-shine"/>',
  }[mood] || '';
  const mouth = {
    happy: '<path d="M-8 10 Q0 17 8 10" class="ms-line"/>',
    cheer: '<path d="M-10 8 Q0 22 10 8 Z" class="ms-mouth"/>',
    wow: '<ellipse cx="0" cy="13" rx="5" ry="6" class="ms-mouth"/>',
    sad: '<path d="M-8 15 Q0 9 8 15" class="ms-line"/>',
    sleepy: '<path d="M-5 12 h10" class="ms-line"/>',
    think: '<path d="M-6 13 Q2 10 8 12" class="ms-line"/>',
  }[mood] || '';
  const arms = mood === 'cheer' ? '<path d="M-34 6 Q-46 -10 -42 -22" class="ms-arm"/><path d="M34 6 Q46 -10 42 -22" class="ms-arm"/>'
    : mood === 'think' ? '<path d="M-34 10 Q-44 18 -38 26" class="ms-arm"/><path d="M33 12 Q22 18 14 20" class="ms-arm"/>'
      : mood === 'sad' ? '<path d="M-33 12 Q-40 24 -36 32" class="ms-arm"/><path d="M33 12 Q40 24 36 32" class="ms-arm"/>'
        : '<path d="M-34 8 Q-44 16 -40 26" class="ms-arm"/><path d="M34 8 Q44 16 40 26" class="ms-arm"/>';
  const extra = mood === 'sleepy' ? '<text x="26" y="-30" class="ms-z">z</text><text x="36" y="-42" class="ms-z small">z</text>'
    : mood === 'cheer' ? '<path d="M-44 -38 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 Z" class="ms-spark"/><path d="M44 -44 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 Z" class="ms-spark"/>' : '';
  return `<svg class="mascot m-${mood}" viewBox="-60 -78 120 128" width="${size}" height="${Math.round(size * 128 / 120)}" role="img" aria-label="Sprout, your study buddy, looking ${mood === 'cheer' ? 'delighted' : mood === 'sad' ? 'a bit sad' : mood}">
    <g class="ms-crown" transform="translate(0,-34)">${crown}${flower}</g>
    <path d="M0 -36 v8" class="ms-stem"/>
    <g class="ms-body-g">${arms}<ellipse cx="0" cy="4" rx="36" ry="34" class="ms-body"/><ellipse cx="0" cy="12" rx="22" ry="17" class="ms-belly"/>
    ${eyes}<circle cx="-22" cy="7" r="5" class="ms-cheek"/><circle cx="22" cy="7" r="5" class="ms-cheek"/>${mouth}</g>
    <ellipse cx="-14" cy="39" rx="9" ry="4" class="ms-foot"/><ellipse cx="14" cy="39" rx="9" ry="4" class="ms-foot"/>${extra}${typeof tuAccSVG === 'function' && typeof state !== 'undefined' && state.act ? tuAccSVG(tuOutfit()) : ''}</svg>`;
}

/* A line from a list, the same all day (so it doesn't change on every redraw). */
function tuPick(list, salt = '') {
  const key = todayISO() + salt;
  let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length];
}
const tuRand = (list) => list[Math.floor(Math.random() * list.length)];

/* ───────── XP, daily goal, streak ───────── */
const TU_GOAL = 60;
function tuDayXP(d) {
  const a = state.act[d], q = state.qdays[d];
  return (a ? a.x || 0 : 0) + (q ? (q.n || 0) * 2 + (q.c || 0) : 0);
}
function tuTotalXP() {
  let t = 0;
  for (const a of Object.values(state.act)) t += a.x || 0;
  for (const q of Object.values(state.qdays)) t += (q.n || 0) * 2 + (q.c || 0);
  return t;
}
function tuStreak() {
  let n = 0, d = todayISO();
  if (tuDayXP(d) < 10) d = addDays(d, -1);
  while (tuDayXP(d) >= 10) { n++; d = addDays(d, -1); }
  return n;
}
function tuBestStreak() {
  const days = new Set([...Object.keys(state.act), ...Object.keys(state.qdays)].filter((d) => tuDayXP(d) >= 10));
  let best = 0;
  for (const d of days) { if (days.has(addDays(d, -1))) continue; let n = 0, x = d; while (days.has(x)) { n++; x = addDays(x, 1); } best = Math.max(best, n); }
  return best;
}
/* Add XP for today. task: an id of a plan task done today. */
function tuXP(n, task) {
  const t = todayISO(), a = state.act[t] || { x: 0 };
  const before = tuDayXP(t), lvBefore = tuLevel(tuTotalXP()).i;
  const v = { ...a, x: (a.x || 0) + n };
  if (task) v.t = { ...(a.t || {}), [task]: 1 };
  setRec(`ac/${t}`, v);
  stInvalidate && stInvalidate();
  commit({ noRender: true });
  const after = tuDayXP(t);
  if (n > 0) tuFloat(`+${n} XP`);
  if (before < TU_GOAL && after >= TU_GOAL) setTimeout(() => tuCelebrate('goal'), 500);
  else if (tuLevel(tuTotalXP()).i > lvBefore) setTimeout(() => tuCelebrate('level'), 500);
}
const tuTaskDone = (id) => !!((state.act[todayISO()] || {}).t || {})[id];

function tuFloat(text) {
  const el = document.createElement('div');
  el.className = 'tu-float'; el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function tuConfetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'tu-confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#FF9F0A', '#34C759', '#0A84FF', '#FF375F', '#BF5AF2', '#FFD60A'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}%`; p.style.background = cols[i % cols.length];
    p.style.animationDelay = `${Math.random() * 0.4}s`; p.style.animationDuration = `${1.6 + Math.random() * 1.2}s`;
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3400);
}

function tuCelebrate(kind) {
  const L = tuLevel(tuTotalXP());
  tuConfetti();
  const st = tuStreak();
  const msg = kind === 'goal'
    ? { h: 'Daily goal done!', p: st > 1 ? `That's ${st} days in a row. Sprout is growing because you keep showing up.` : 'You showed up and did the work today. Come back tomorrow to start a streak.' }
    : { h: `Sprout is now a ${L.name}!`, p: `${tuTotalXP()} XP so far. Every question you try makes it grow.` };
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="sheet-bg tu-cele" data-act="sheet-bg"><div class="sheet tu-cele-s" role="dialog" aria-modal="true" aria-label="${esc(msg.h)}">
    <div class="tu-cele-m">${mascotSVG('cheer', 140, L.i)}</div><h2>${esc(msg.h)}</h2><p>${esc(msg.p)}</p>
    <button class="btn primary wide" data-act="tu-close">Keep going</button></div></div>`;
}

/* ───────── what Sprout says ───────── */
function tuGreeting() {
  const h = new Date().getHours();
  const hi = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const nx = nextExams()[0];
  const days = nx ? daysUntil(nx.date) : null;
  const st = tuStreak(), x = tuDayXP(todayISO());
  const weak = stNext(stSubjects(), 1)[0];
  const weakName = weak ? `${SUBJ[weak.s].name}: ${ST.M[weak.s].secs[weak.sec].n}` : '';
  let mood = 'happy', line;
  const gap = typeof tuLastActive === 'function' ? tuLastActive() : 0;
  if (gap >= 2 && tuTotalXP() > 0 && x === 0) { mood = 'sad'; line = `I missed you! It’s been ${plural(gap, 'day')}. Five minutes today gets us going again.`; }
  else if (x >= TU_GOAL) { mood = 'cheer'; line = tuPick([`Goal smashed today. Anything more is a bonus for ${nx ? SUBJ[nx.s].name : 'your exams'}.`, 'You hit today’s goal. Rest is part of revision too.', 'That’s today done. Future you says thanks.']); }
  else if (h >= 23 || h < 5) { mood = 'sleepy'; line = 'Sleep helps memory stick. A few quiz cards, then bed?'; }
  else if (x > 0) { mood = 'happy'; line = tuPick([`Nice start. ${TU_GOAL - x} XP to today’s goal.`, `You’re on your way: ${TU_GOAL - x} XP left for today.`, `Keep the momentum: ${TU_GOAL - x} XP to go.`], 'p'); }
  else if (st > 0) { mood = 'think'; line = tuPick([`Your ${st}-day streak is waiting. Ten minutes keeps it alive.`, `Don’t break a ${st}-day streak now. One short session counts.`]); }
  else if (days != null && days <= 14) { mood = 'wow'; line = `${plural(days, 'day')} to ${SUBJ[nx.s].name} ${nx.title}. Small steps today make that paper easier.`; }
  else line = tuPick([weakName ? `Today’s best use of time: ${weakName}. Shall we?` : 'Pick one thing from the plan and start. Starting is the hardest part.', 'Ten focused minutes beats an hour of scrolling. Let’s go.', 'Every question you try tells me how to help you better.', `${days != null ? `${plural(days, 'day')} to your first paper. ` : ''}Let’s make today count.`], 'g');
  return { hi, mood, line };
}

/* ───────── question packs (IndexedDB, this device only) ───────── */
const PK = { Q: {}, meta: {}, urls: {}, ready: null };
function pkDB() {
  if (PK.db) return PK.db;
  PK.db = new Promise((res, rej) => {
    const r = indexedDB.open('cd-packs', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('img'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return PK.db;
}
const pkTx = async (store, mode, fn) => { const db = await pkDB(); return new Promise((res, rej) => { const tx = db.transaction(store, mode); const out = fn(tx.objectStore(store)); tx.oncomplete = () => res(out && out.result !== undefined ? out.result : out); tx.onerror = () => rej(tx.error); }); };

async function pkLoadMeta() {
  try {
    const db = await pkDB();
    const all = await new Promise((res) => { const out = {}; const c = db.transaction('meta').objectStore('meta').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; c.onerror = () => res(out); });
    PK.meta = {};
    for (const [s, m] of Object.entries(all)) {
      PK.meta[s] = { code: m.code, built: m.built, of: m.of, parts: m.parts || [], n: (m.qs || []).length };
      const Q = new Map();
      for (const q of m.qs || []) Q.set(`${q[0]}|${q[1]}`, q);
      PK.Q[s] = Q;
    }
  } catch (e) { PK.meta = {}; }
  return PK.meta;
}
PK.ready = (typeof indexedDB !== 'undefined') ? pkLoadMeta() : Promise.resolve({});

async function pkImport(files) {
  let done = 0, msgs = [];
  for (const f of files) {
    try {
      const head = new TextDecoder().decode(await f.slice(0, 16).arrayBuffer());
      if (!head.startsWith('CDPK1\n')) { msgs.push(`${f.name} isn’t a Countdown question pack.`); continue; }
      const n = Number(head.slice(6, 16));
      const h = JSON.parse(new TextDecoder().decode(await f.slice(16, 16 + n).arrayBuffer()));
      const base = 16 + n;
      const db = await pkDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(['img', 'meta'], 'readwrite');
        const img = tx.objectStore('img');
        for (const [name, off, len] of h.imgs) img.put(f.slice(base + off, base + off + len, 'image/webp'), name);
        const meta = tx.objectStore('meta');
        const g = meta.get(h.s);
        g.onsuccess = () => {
          const m = g.result && g.result.built === h.built ? g.result : { s: h.s, code: h.code, built: h.built, of: h.of, parts: [], qs: [] };
          if (h.qs) m.qs = h.qs;
          if (!m.parts.includes(h.part)) m.parts.push(h.part);
          meta.put(m, h.s);
        };
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
      done++;
    } catch (e) { msgs.push(`${f.name}: ${e && e.message ? e.message : 'couldn’t be read'}.`); }
  }
  await pkLoadMeta();
  return { done, msgs };
}
async function pkRemove(s) {
  const m = PK.Q[s];
  const db = await pkDB();
  await new Promise((res) => {
    const tx = db.transaction(['img', 'meta'], 'readwrite');
    const names = new Set();
    if (m) for (const q of m.values()) for (const n of (q[13] || '').split(',')) if (n) names.add(n);
    for (const n of names) tx.objectStore('img').delete(n);
    tx.objectStore('meta').delete(s);
    tx.oncomplete = res; tx.onerror = res;
  });
  await pkLoadMeta();
}
async function pkImgURL(name) {
  if (PK.urls[name]) return PK.urls[name];
  const b = await pkTx('img', 'readonly', (st) => st.get(name));
  if (!b) return '';
  PK.urls[name] = URL.createObjectURL(b);
  return PK.urls[name];
}
const pkHas = (s) => !!(PK.Q[s] && PK.Q[s].size);
const pkQ = (s, code, part) => PK.Q[s] && PK.Q[s].get(`${code}|${part}`);
const pkComplete = (s) => PK.meta[s] && PK.meta[s].parts.length >= PK.meta[s].of;

/* ───────── today's plan ───────── */
function tuMistakes(s) {
  const out = [];
  for (const [k, r] of Object.entries(state.pq)) {
    if (!r || r.s >= r.m) continue;
    const m = k.match(/^([^/]+)\/(.+)$/); if (!m) continue;
    const code = m[1], subj = Object.keys(ST.M).find((x) => ST.M[x].code === code.slice(0, 4));
    if (!subj || (s && subj !== s)) continue;
    if (r.redo && r.redo >= r.d) continue;
    out.push({ s: subj, code, part: m[2], d: r.d });
  }
  return out.sort((a, b) => b.d.localeCompare(a.d));
}

function tuPlan() {
  const subs = stSubjects();
  const nx = nextExams();
  const first = nx[0] ? daysUntil(nx[0].date) : 60;
  const tasks = [];
  const due = (typeof qzTodayQueue === 'function') ? qzTodayQueue().length : 0;
  const qd = state.qdays[todayISO()];
  if (due || (qd && qd.n)) tasks.push({ id: 'quiz', ico: '⚡️', t: 'Warm up with today’s quiz', m: `${due ? plural(due, 'card') : 'Done'} · about ${Math.max(3, Math.round(due * 0.3))} min`, act: 'go', tab: 'quiz', done: !!(qd && qd.done) });
  // the subject whose exam comes first, unless you're well ahead there
  const soon = nx.slice(0, 4).map((x) => x.s).filter((s, i, a) => a.indexOf(s) === i && ST.M[s]);
  const learn = stNext(subs, 3)[0];
  if (learn) tasks.push({ id: `learn:${learn.s}:${learn.sec}`, ico: '📖', t: `Learn: ${ST.M[learn.s].secs[learn.sec].n}`, m: `${SUBJ[learn.s].name} ${learn.sec} · notes, flip cards · 12 min`, act: 'st-sec', s: learn.s, sec: learn.sec, tab2: 'notes', done: tuTaskDone(`learn:${learn.s}:${learn.sec}`) });
  const ppS = soon.find((s) => (ST.M[s].secs && Object.values(ST.M[s].secs).some((x) => x.q))) || (learn && learn.s);
  if (ppS) {
    const n = first <= 14 ? 12 : first <= 35 ? 10 : 8;
    tasks.push({ id: `sprint:${ppS}`, ico: '🎯', t: `Past-paper sprint: ${SUBJ[ppS].name}`, m: `${n} questions on your weak spots · ${Math.round(n * 1.5)} min${pkHas(ppS) ? '' : ' · needs your question pack'}`, act: 'tu-sprint', s: ppS, n, done: tuTaskDone(`sprint:${ppS}`) });
  }
  const rev = typeof tuReviewsDue === 'function' ? tuReviewsDue() : [];
  if (rev.length) { const r = rev[0]; tasks.push({ id: `rev:${r.s}:${r.sec}`, ico: '🧠', t: `Review: ${ST.M[r.s].secs[r.sec].n}`, m: `${SUBJ[r.s].name} · due for a refresh so it sticks · 6 min`, act: 'st-sec', s: r.s, sec: r.sec, tab2: 'notes', done: tuTaskDone(`rev:${r.s}:${r.sec}`) }); }
  if (stSubjects().filter(pkHas).length > 1 && first <= 40) tasks.push({ id: 'mixed', ico: '🔀', t: 'Mixed practice', m: '12 questions across subjects, like the real thing · 18 min', act: 'tu-mixed', done: tuTaskDone('mixed') });
  const mis = tuMistakes();
  if (mis.length) tasks.push({ id: 'fix', ico: '🔁', t: 'Fix your mistakes', m: `${plural(Math.min(10, mis.length), 'question')} you got wrong before · 10 min`, act: 'tu-fix', done: tuTaskDone('fix') });
  return { tasks, first, nx: nx[0] };
}

/* ───────── home: buddy card, exam check, plan ───────── */
function tuHomeHTML() {
  const g = tuGreeting();
  const total = tuTotalXP(), L = tuLevel(total);
  const x = tuDayXP(todayISO()), st = tuStreak();
  const pct = Math.min(1, x / TU_GOAL);
  const C = 2 * Math.PI * 26;
  const week = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(todayISO(), -i); week.push(`<i class="${tuDayXP(d) >= 10 ? 'on' : ''}${i === 0 ? ' today' : ''}" title="${fmtDate(d)}"><b>${'SMTWTFS'[new Date(`${d}T12:00:00`).getDay()]}</b></i>`); }
  const plan = tuPlan();
  const done = plan.tasks.filter((t) => t.done).length;
  const tasks = plan.tasks.map((t) => `<li><button class="tu-task${t.done ? ' done' : ''}" data-act="${t.act}"${t.tab ? ` data-tab="${t.tab}"` : ''}${t.s ? ` data-s="${t.s}"` : ''}${t.sec ? ` data-sec="${esc(t.sec)}"` : ''}${t.tab2 ? ` data-tab2="${t.tab2}"` : ''}${t.n ? ` data-n="${t.n}"` : ''}>
      <span class="tu-ico" aria-hidden="true">${t.done ? '✓' : t.ico}</span><span class="tu-tt"><b>${esc(t.t)}</b><small>${esc(t.m)}</small></span><span class="st-go" aria-hidden="true">›</span></button></li>`).join('');
  return `<section class="tu-buddy">
      <div class="tu-mascot" data-act="tu-poke" role="button" tabindex="0" aria-label="Sprout">${mascotSVG(g.mood, 104, L.i)}</div>
      <div class="tu-bubble"><p class="tu-hi">${esc(g.hi)}!</p><p>${esc(g.line)}</p></div>
    </section>
    <section class="block tu-stats">
      <div class="tu-stat"><span class="tu-flame" aria-hidden="true">🔥</span><b>${st}</b><small>day streak</small></div>
      <div class="tu-stat"><svg viewBox="0 0 60 60" class="tu-ring" aria-hidden="true"><circle cx="30" cy="30" r="26" class="bg"/><circle cx="30" cy="30" r="26" class="fg" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 30 30)"/></svg><b>${x}<span>/${TU_GOAL}</span></b><small>XP today</small></div>
      <div class="tu-stat"><span class="tu-flame" aria-hidden="true">🌱</span><b>${esc(L.name)}</b><small>${L.next ? `${L.next - total} XP to ${esc(L.nextName)}` : `${total} XP`}</small></div>
      <div class="tu-week" aria-label="Last 7 days">${week.join('')}</div>
    </section>
    ${tuExamCheckHTML()}
    <section class="block tu-plan">
      <div class="st-hero-h"><h3 class="h">Today’s plan</h3><span class="fine">${done}/${plan.tasks.length} done</span></div>
      <p class="fine">${plan.nx ? `${plural(plan.first, 'day')} to ${esc(SUBJ[plan.nx.s].name)} ${esc(plan.nx.title)}. ` : ''}Built from your exam dates, weak topics and past mistakes. It changes as you go.</p>
      <ol class="tu-tasks">${tasks}</ol>
    </section>
    ${typeof tuToolsHTML === 'function' ? tuToolsHTML() : ''}
    ${typeof tuHabitsHTML === 'function' ? tuHabitsHTML() : ''}`;
}

function tuExamCheckHTML() {
  const cfg = state.sset || {};
  const last = cfg.exChecked;
  if (last && addDays(last, 14) > todayISO()) return '';
  const nx = nextExams().slice(0, 3);
  if (!nx.length) return '';
  return `<section class="block tu-excheck">
    <div class="tu-ex-h">${mascotSVG('think', 52, 1)}<div><h3 class="h">Are these still your exam dates?</h3><p class="fine">I plan your days around them, so tell me if anything moved.</p></div></div>
    <ul class="tu-exlist">${nx.map((x) => `<li><span class="st-chip" style="--sc:${col(x.s).bg}">${fmtDate(x.date)}</span>${esc(SUBJ[x.s].name)} ${esc(x.title)}</li>`).join('')}</ul>
    <div class="btn-row"><button class="btn primary" data-act="tu-exok">Yes, still right</button><button class="btn" data-act="tu-exedit">Change a date</button></div></section>`;
}

function tuExamEditHTML() {
  const rows = EXAMS.slice().sort((a, b) => a.date.localeCompare(b.date)).map((x) => `<li class="tu-exrow"><span><b>${esc(SUBJ[x.s].name)}</b> ${esc(x.title)}<small>${esc(x.code)}${x.time ? ` · ${esc(x.time)}` : ''}</small></span>
    <input type="date" value="${x.date}" data-s="${x.s}" data-p="${x.p}" aria-label="Date of ${esc(SUBJ[x.s].name)} ${esc(x.title)}"></li>`).join('');
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle('Your exam dates', 'Change any date that moved. Countdowns, the calendar and your plan follow it.')}
    <section class="block flush"><ul class="tu-exrows">${rows}</ul></section>
    <button class="btn primary wide" data-act="tu-exsave">Save dates</button>
    <p class="fine st-center">Got a new timetable? Send a photo of it to Claude in your Countdown chat and the dates can be updated for you.</p>`;
}

/* ───────── packs UI ───────── */
function tuPackHTML(compact) {
  const subs = stSubjects();
  const rows = subs.map((s) => {
    const m = PK.meta[s];
    const st = !m ? 'Not added' : pkComplete(s) ? `${m.n} questions` : `${m.parts.length} of ${m.of} files added`;
    return `<li><span class="st-dot" style="--sc:${col(s).bg}"></span><span>${esc(SUBJ[s].name)}</span><small class="${m && pkComplete(s) ? 'ok' : ''}">${st}</small>${m ? `<button class="link" data-act="tu-pkdel" data-s="${s}">Remove</button>` : ''}</li>`;
  }).join('');
  return `<section class="block tu-packs" id="tuPacks">
    <h3 class="h">Past-paper questions on this device</h3>
    <p class="fine">Your question packs keep real past-paper questions, mark schemes and examiner comments on this phone or iPad only, so you can answer them inside Countdown. Download the pack files from your Countdown chat, then add them here (pick several at once). Add them once on each device.</p>
    ${compact ? '' : `<ul class="tu-pklist">${rows}</ul>`}
    <label class="btn primary wide tu-pkbtn">Add question pack files<input type="file" accept=".cdpk,application/octet-stream" multiple data-act="tu-pkfile" hidden></label>
  </section>`;
}

/* ───────── the question player ───────── */
function tuQueueFor(s, secs, n, opts = {}) {
  const refs = ST.Q[s] || {};
  const mine = new Set((SUBJ[s].papers || []).map((p) => String(p.n)));
  let pool = [];
  for (const sec of secs) for (const r of refs[sec] || []) {
    if (!pkQ(s, r[0], r[1])) continue;
    if (opts.mine !== false && mine.size && !mine.has(r[0].split('_')[2][0])) continue;
    pool.push({ s, code: r[0], part: r[1], sec, diff: r[4] });
  }
  const done = (x) => state.pq[stPartKey(x.code, x.part)];
  const fresh = pool.filter((x) => !done(x));
  pool = (fresh.length >= n ? fresh : pool);
  return QZ.shuffle(pool).slice(0, n);
}

function tuStartPlay(queue, title, task) {
  if (!queue.length) { toast('No questions to play here yet.'); return; }
  ui.tu = { q: queue, i: 0, combo: 0, best: 0, right: 0, wrong: 0, got: 0, max: 0, title, task, ans: null, xp: 0 };
  const prev = ui.st || {};
  const plain = prev.s || prev.sec || !Object.keys(prev).length;
  ui.st = { play: true, back: prev.play ? (prev.back || {}) : plain ? { ...prev } : {} };
  if (ui.tab !== 'study') { ui.tab = 'study'; renderChrome(); }
  renderStudy(); window.scrollTo({ top: 0 });
}

const TU_RIGHT = ['Yes! That’s it.', 'Spot on.', 'Nailed it.', 'Exactly right.', 'Brilliant.', 'Correct, and quick too.'];
const TU_WRONG = ['Not this time, and that’s fine. Now you know.', 'Close. Read the right answer once and it’ll stick.', 'Mistakes here mean fewer in the exam.', 'That one’s tricky for lots of students. You’ll get it next time.'];
const TU_COMBO = { 3: 'Three in a row!', 5: 'Five in a row! You’re on fire.', 8: 'Eight straight. Examiner-proof!', 10: 'Ten in a row. Incredible.' };

function tuPlayHTML() {
  const T = ui.tu;
  if (!T) return stHomeHTML();
  if (T.i >= T.q.length) return tuDoneHTML();
  const it = T.q[T.i];
  const q = pkQ(it.s, it.code, it.part);
  const d = ST.M[it.s];
  if (!q) return '<p class="fine">This question isn’t in your pack.</p>';
  const [code, part, qn, marks, type, lvl, sec, diff, text, opts, ans, ms, er, img, pic] = q;
  const [, se, cv] = code.split('_');
  const mcq = type === 'MCQ' && ans;
  const A = T.ans;
  const showPic = pic || T.pic;
  const prog = Math.round((T.i / T.q.length) * 100);
  let mood = 'happy', line = '';
  if (A) {
    if (A.ok) { mood = 'cheer'; line = TU_COMBO[T.combo] || tuRand(TU_RIGHT); }
    else if (A.ok === false) { mood = 'sad'; line = tuRand(TU_WRONG); }
    else { mood = A.got >= marks ? 'cheer' : A.got > 0 ? 'happy' : 'think'; line = A.got >= marks ? 'Full marks!' : A.got > 0 ? `${A.got} of ${marks}. Check what the mark scheme wanted.` : 'Read the mark scheme points carefully, they repeat a lot.'; }
  } else if (T.i > 0 && T.i % 5 === 0) { mood = 'wow'; line = `${T.i} done, ${T.q.length - T.i} to go. Keep going!`; }
  const optHTML = mcq ? `<div class="tu-opts">${['A', 'B', 'C', 'D'].map((L, k) => {
    const cls = A ? (L === ans ? ' right' : A.pick === L ? ' wrong' : ' dim') : '';
    return `<button class="tu-opt${cls}" data-act="tu-pick" data-v="${L}" ${A ? 'disabled' : ''}><span class="tu-L">${L}</span>${opts && !showPic ? `<span>${esc(opts[k])}</span>` : ''}</button>`;
  }).join('')}</div>` : '';
  const body = showPic
    ? `<div class="tu-pic" data-imgs="${esc(img)}"><p class="fine">Loading the question…</p></div>${!pic && text ? '<button class="link" data-act="tu-pictog">Show as text</button>' : ''}`
    : `<div class="tu-text">${esc(text).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>').replace(/^/, '<p>').replace(/$/, '</p>')}</div>${img ? '<button class="link" data-act="tu-pictog">Show the original page</button>' : ''}`;
  let after = '';
  if (A && !mcq) {
    after = `<div class="st-ans"><p class="st-ans-h">Mark scheme</p><div class="tu-ms">${esc(ms || 'No mark scheme text for this part.').replace(/\n/g, '<br>')}</div></div>`;
  }
  if (A && er) after += `<details class="tu-er"><summary>What the examiners said</summary><p>${esc(er)}</p></details>`;
  const markBtns = !mcq && A && A.got == null ? `<p class="st-rate-l">How many marks did you get?</p><div class="tu-marks">${Array.from({ length: Math.min(marks, 12) + 1 }, (_, k) => k).map((k) => `<button class="tu-mk" data-act="tu-mark" data-v="${k}">${k}</button>`).join('')}</div>` : '';
  const next = A && (mcq || A.got != null) ? `<button class="btn primary wide tu-next" data-act="tu-next">${T.i + 1 < T.q.length ? 'Next question' : 'See results'}</button>` : '';
  const reveal = !mcq && !A ? `<button class="btn primary wide" data-act="tu-reveal">I’ve written my answer: show the mark scheme</button>${img ? `<button class="btn wide tu-wbtn" data-act="tu-write" data-s="${it.s}" data-code="${esc(code)}" data-part="${esc(part)}">⏱ Timed answer with a photo</button>` : ''}` : '';
  return `<div class="tu-top"><button class="tu-x" data-act="tu-quit" aria-label="Stop and go back">✕</button><div class="tu-prog"><i style="width:${prog}%"></i></div><span class="tu-combo${T.combo >= 3 ? ' hot' : ''}" aria-label="${T.combo} in a row">🔥 ${T.combo}</span></div>
    <section class="block tu-q">
      <div class="tu-q-h"><span class="st-chip" style="--sc:${col(it.s).bg}">${esc(SUBJ[it.s].name)} ${esc(sec)}</span><span class="fine">20${esc(se.slice(1))} ${SER_NAME[se[0]]} · Paper ${esc(cv)} · Q${esc(part)} · ${plural(marks, 'mark')}</span></div>
      ${body}${optHTML}${reveal}
    </section>
    ${A || line ? `<section class="tu-react ${A && A.ok === false ? 'bad' : A ? 'good' : ''}">${mascotSVG(mood, 64, tuLevel(tuTotalXP()).i)}<p>${esc(line)}${A && A.ok === false ? ` The answer is <b>${esc(ans)}</b>.` : ''}</p></section>` : ''}
    ${after}${markBtns}${next}
    <p class="fine st-center tu-credit">Past-paper question © Cambridge University Press &amp; Assessment, from your private question pack on this device.</p>`;
}

function tuDoneHTML() {
  const T = ui.tu;
  const n = T.q.length;
  const acc = T.max ? Math.round((T.got / T.max) * 100) : 0;
  const mood = acc >= 70 ? 'cheer' : acc >= 40 ? 'happy' : 'think';
  const line = acc >= 85 ? 'Outstanding. You’re exam-ready on these.' : acc >= 70 ? 'Strong work. A few slips to tidy up.' : acc >= 40 ? 'Good effort. Your mistakes are saved, so we’ll fix them together.' : 'Tough set. That’s exactly why we practise. Your mistakes are saved to review.';
  let duel = '';
  if (T.duel) {
    T.duel.end = T.duel.end || Date.now();
    const secs = Math.round((T.duel.end - T.duel.start) / 1000), V = T.duel.vs;
    const win = V ? (T.got > V.sc || (T.got === V.sc && secs < V.t)) : null;
    duel = `<section class="block tu-duelres"><h3 class="h">${V ? (win ? `You beat ${esc(V.n)}! 🏆` : T.got === V.sc && secs === V.t ? 'A perfect tie!' : `${esc(V.n)} wins this time`) : 'Your duel score'}</h3>
      <p>You: <b>${T.got}/5</b> in ${secs}s${V ? ` · ${esc(V.n)}: <b>${V.sc}/5</b> in ${V.t}s` : ''}</p>
      <button class="btn primary wide" data-act="tu-duelshare">${V ? 'Send your score back' : 'Challenge a friend'}</button></section>`;
  }
  return `<section class="tu-donebox">${mascotSVG(mood, 150, tuLevel(tuTotalXP()).i)}<h2>${esc(T.title || 'Set complete')}</h2><p>${esc(line)}</p></section>${duel}
    <section class="block tu-sum"><div><b>${T.got}/${T.max}</b><small>marks</small></div><div><b>${acc}%</b><small>accuracy</small></div><div><b>🔥 ${T.best}</b><small>best streak</small></div><div><b>+${T.xp}</b><small>XP</small></div></section>
    <div class="btn-row"><button class="btn primary wide" data-act="tu-quit">Done</button>${tuMistakes().length ? '<button class="btn wide" data-act="tu-fix">Fix my mistakes</button>' : ''}</div>`;
}

async function tuFillPics() {
  const box = document.querySelector('.tu-pic');
  if (!box) return;
  const names = (box.dataset.imgs || '').split(',').filter(Boolean);
  const urls = await Promise.all(names.map(pkImgURL));
  if (!document.body.contains(box)) return;
  box.innerHTML = urls.filter(Boolean).map((u) => `<img src="${u}" alt="The question as printed in the paper">`).join('') || '<p class="fine">The picture for this question isn’t on this device. Add every file of the pack.</p>';
}

function tuRecord(it, got, max) {
  setRec(stPartKey(it.code, it.part), { s: got, m: max, sec: it.sec, d: todayISO(), ...(got >= max ? {} : {}) });
}

/* ───────── actions ───────── */
function tutorClick(el, act, d) {
  const T = ui.tu;
  switch (act) {
    case 'tu-close': closeSheet(); break;
    case 'tu-poke': {
      const m = el.querySelector('.mascot');
      if (m) { m.classList.remove('poke'); void m.getBBox(); m.classList.add('poke'); }
      break;
    }
    case 'tu-exok': setRec('ss/cfg', { ...(state.sset || {}), exChecked: todayISO() }); commit({ noRender: true }); renderStudy(); toast('Great, your plan stays on track.'); break;
    case 'tu-exedit': studyGo({ exams: true }); break;
    case 'tu-exsave': {
      let n = 0;
      document.querySelectorAll('.tu-exrows input[type=date]').forEach((inp) => {
        const x = EXAMS.find((e) => e.s === inp.dataset.s && e.p === inp.dataset.p);
        if (x && inp.value && inp.value !== x.date) { setRec(`ex/${x.s}/${x.p}`, { date: inp.value }); n++; }
      });
      setRec('ss/cfg', { ...(state.sset || {}), exChecked: todayISO() });
      commit({ noRender: true });
      if (n) { toast(`${plural(n, 'date')} changed. Reloading so every countdown uses them.`); setTimeout(() => location.reload(), 1400); }
      else { toast('Dates confirmed.'); studyGo({}); }
      break;
    }
    case 'tu-sprint': {
      if (!pkHas(d.s)) { studyGo({ packs: true }); break; }
      const weak = ST.M[d.s].secIds.map((x) => ({ x, S: stSec(d.s, x) })).filter((o) => ST.M[d.s].secs[o.x].q).sort((a, b) => b.S.pri - a.S.pri).slice(0, 6).map((o) => o.x);
      ST.need('q', d.s).then(() => tuStartPlay(tuQueueFor(d.s, weak, Number(d.n) || 8), `${SUBJ[d.s].name} sprint`, `sprint:${d.s}`));
      break;
    }
    case 'tu-fix': {
      const mis = tuMistakes().filter((m) => pkHas(m.s)).slice(0, 10);
      if (!mis.length) { toast(tuMistakes().length ? 'Add your question pack first to retry them here.' : 'No mistakes to fix. Nice!'); break; }
      tuStartPlay(mis.map((m) => ({ s: m.s, code: m.code, part: m.part, sec: (state.pq[stPartKey(m.code, m.part)] || {}).sec || '' })), 'Mistakes fixed', 'fix');
      break;
    }
    case 'tu-playsec': {
      ST.need('q', d.s).then(() => {
        const f = ui.stPast || {};
        const q = tuQueueFor(d.s, [d.sec], 10, { mine: f.mine !== false });
        tuStartPlay(q, `${ST.M[d.s].secs[d.sec].n}`, null);
      });
      break;
    }
    case 'tu-playone': tuStartPlay([{ s: d.s, code: d.code, part: d.part, sec: d.sec }], 'Question done', null); break;
    case 'tu-pick': {
      const it = T.q[T.i], q = pkQ(it.s, it.code, it.part);
      const ok = d.v === q[10];
      T.ans = { pick: d.v, ok };
      T.max += 1; if (ok) { T.got += 1; T.right++; T.combo++; T.best = Math.max(T.best, T.combo); } else { T.wrong++; T.combo = 0; }
      tuRecord(it, ok ? 1 : 0, 1);
      const xp = ok ? 10 + Math.min(10, T.combo >= 3 ? T.combo : 0) : 3; T.xp += xp;
      tuXP(xp);
      renderStudy();
      if (ok && T.combo >= 3 && TU_COMBO[T.combo]) tuConfetti();
      break;
    }
    case 'tu-reveal': T.ans = { got: null }; renderStudy(); break;
    case 'tu-mark': {
      const it = T.q[T.i], q = pkQ(it.s, it.code, it.part), mk = q[3], g = Number(d.v);
      T.ans.got = g; T.got += g; T.max += mk;
      if (g >= mk) { T.combo++; T.best = Math.max(T.best, T.combo); T.right++; } else { T.combo = 0; T.wrong++; }
      tuRecord(it, g, mk);
      const xp = 4 + g * 3; T.xp += xp; tuXP(xp);
      const y = window.scrollY; renderStudy(); window.scrollTo({ top: y });
      break;
    }
    case 'tu-next': T.i++; T.ans = null; T.pic = false; renderStudy(); window.scrollTo({ top: 0 }); if (T.i >= T.q.length) { if (T.task) tuXP(15, T.task); else tuXP(10); tuConfetti(); } break;
    case 'tu-pictog': T.pic = !T.pic; renderStudy(); break;
    case 'tu-quit': { const back = ui.st && ui.st.back; ui.tu = null; studyGo(back || {}); break; }
    case 'tu-pkdel': confirmTap(el, () => pkRemove(d.s).then(() => { renderStudy(); renderData && ui.tab === 'data' && renderData(); toast('Removed from this device.'); }), 'Tap again to remove'); break;
    default: tutor2Click(el, act, d); break;
  }
}

document.addEventListener('change', (ev) => {
  const inp = ev.target;
  if (inp.matches && inp.matches('input[data-act="tu-photo"]') && inp.files[0] && ui.tuWrite) {
    if (ui.tuWrite.photo) URL.revokeObjectURL(ui.tuWrite.photo);
    ui.tuWrite.photo = URL.createObjectURL(inp.files[0]);
    renderStudy(); return;
  }
  if (!inp.matches || !inp.matches('input[data-act="tu-pkfile"]')) return;
  const files = [...inp.files];
  if (!files.length) return;
  toast(`Adding ${plural(files.length, 'file')}…`);
  pkImport(files).then(({ done, msgs }) => {
    toast(msgs.length ? msgs.join(' ') : `${plural(done, 'file')} added. Past papers now open inside the app.`);
    if (ui.tab === 'study') renderStudy(); else if (ui.tab === 'data') renderData();
  });
  inp.value = '';
});

PK.ready.then(() => { try { if (ui.tab === 'study' || ui.tab === 'data') render(); } catch (e) { /* app not up yet */ } });
/* Hide-answers mode: tap a blurred definition to check it. */
document.addEventListener('click', (ev) => {
  const b = ev.target.closest && ev.target.closest('.mn.recall .mn-b.memo, .mn.recall .mn-b.know, .mn.recall .mn-fx');
  if (b) b.classList.toggle('rev');
});
