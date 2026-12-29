/* Countdown tutor, part 2 (v27): tools that are proven to help, plus a little fun.
   Mistake journal · exam mode with a time breakdown · night-before top ten · teach Sprout · voice recall
   · timed writing with a photo · friend duel by link · mixed practice · lessons back for review
   · habits (sleep, movement, breathing) · Sprout's garden and outfits · focus timer.
   Nothing here calls a paid service. Marking a photo is done by you, ticking mark points beside it;
   tuAutoMark() is the one place where an AI marker could be plugged in later. */

/* ───────── Sprout's look: outfits from your streak, scruffy after missed days ───────── */
function tuLastActive() {
  let d = todayISO();
  for (let i = 0; i < 60; i++) { if (tuDayXP(d) >= 10 || tuHabitDone(d)) return i; d = addDays(d, -1); }
  return 99;
}
function tuOutfit() {
  const st = tuStreak();
  const gap = tuLastActive();
  return { cap: st >= 21, scarf: st >= 7, band: st >= 3 && st < 21, scruffy: gap >= 2 && tuTotalXP() > 0 };
}
const TU_OUTFITS = [[3, 'a sweatband'], [7, 'a cosy scarf'], [21, 'a graduation cap']];
/* Extra SVG drawn over Sprout. */
function tuAccSVG(o) {
  let s = '';
  if (o.scruffy) s += '<path d="M-26 -18 q4 -6 8 0 M18 -22 q4 -5 8 1" class="ms-line" style="stroke-width:2;opacity:.5"/><circle cx="-24" cy="20" r="2.5" class="ms-dust"/><circle cx="26" cy="24" r="2" class="ms-dust"/>';
  if (o.band) s += '<path d="M-34 -14 Q0 -28 34 -14" class="ms-band"/>';
  if (o.scarf) s += '<path d="M-26 26 Q0 36 26 26 L24 33 Q0 42 -24 33 Z" class="ms-scarf"/><path d="M14 31 l6 14 l7 -3 l-5 -12" class="ms-scarf"/>';
  if (o.cap) s += '<g transform="translate(0,-30)"><path d="M-30 0 L0 -12 L30 0 L0 12 Z" class="ms-cap"/><path d="M-16 5 v9 q16 8 32 0 v-9" class="ms-cap"/><path d="M26 2 v14" class="ms-tassel"/></g>';
  return s;
}

/* ───────── habits: sleep, movement, breathing ───────── */
function tuHabitDone(d) { const h = state.hab && state.hab[d]; return !!(h && (h.sleep || h.move || h.breathe)); }
function tuHabit(k, v = 1) {
  const t = todayISO(), h = (state.hab && state.hab[t]) || {};
  if (h[k]) return false;
  setRec(`hb/${t}`, { ...h, [k]: v });
  tuXP(k === 'sleep' ? 10 : 8);
  return true;
}
function tuGardenCount() { let n = 0; for (const h of Object.values(state.hab || {})) n += (h.move || 0) + (h.breathe ? 1 : 0); return n; }

function tuHabitsHTML() {
  const t = todayISO(), h = (state.hab && state.hab[t]) || {};
  const hr = new Date().getHours();
  const it = (k, ico, label, sub, act) => `<button class="tu-hab${h[k] ? ' done' : ''}" data-act="${act}" data-k="${k}"><span class="tu-ico" aria-hidden="true">${h[k] ? '✓' : ico}</span><b>${label}</b><small>${h[k] ? 'Done today' : sub}</small></button>`;
  return `<section class="block tu-habits"><div class="st-hero-h"><h3 class="h">Look after yourself</h3><button class="link" data-act="tu-garden">Sprout’s garden 🌼 ${tuGardenCount()}</button></div>
    <p class="fine">Sleep, movement and calm help memory as much as revision does. They count toward your streak too.</p>
    <div class="tu-habs">${it('sleep', '😴', 'Slept 8 hours', hr < 12 ? 'Did you, last night?' : 'Log last night', 'tu-sleep')}${it('move', '🚶', '2-minute walk', 'Grows a flower', 'tu-break')}${it('breathe', '🌬️', 'Calm minute', 'Breathe with Sprout', 'tu-breathe')}</div>
    ${hr >= 22 ? '<p class="tu-wind">It’s late. A calm minute, screens away, and bed: sleep is when today’s revision sticks.</p>' : ''}</section>`;
}

/* A walk or stretch break: Sprout strolls through the garden for two minutes. */
function tuBreakHTML(kind) {
  const B = ui.tuBreak;
  const left = Math.max(0, Math.ceil((B.end - Date.now()) / 1000));
  const done = left === 0;
  const breathe = kind === 'breathe';
  const flowers = tuGardenCount();
  return `<div class="tu-top"><button class="tu-x" data-act="tu-breakstop" aria-label="Stop">✕</button><div class="tu-prog"><i style="width:${Math.round((1 - left / B.len) * 100)}%"></i></div><span class="tu-combo">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</span></div>
    <section class="block tu-scene ${breathe ? 'breathe' : 'walk'}${done ? ' done' : ''}">
      ${breathe ? `<div class="tu-breath"><div class="tu-orb"></div>${mascotSVG(done ? 'cheer' : 'happy', 120, tuLevel(tuTotalXP()).i)}</div><p class="tu-breath-l">${done ? 'Lovely. Your mind is clear.' : '<span class="in">Breathe in…</span><span class="out">…and out</span>'}</p>`
    : `<div class="tu-walkway">${tuGardenSVG(flowers + (done ? 1 : 0), true)}<div class="tu-walker">${mascotSVG(done ? 'cheer' : 'happy', 84, tuLevel(tuTotalXP()).i)}</div></div>
       <p class="tu-breath-l">${done ? 'A new flower grew in Sprout’s garden!' : 'Stand up, stretch your arms high, then walk around for two minutes. Sprout is walking too.'}</p>`}
    </section>
    ${done ? '<button class="btn primary wide" data-act="tu-breakdone">Back to studying</button>' : ''}`;
}
function tuGardenSVG(n, scene) {
  const W = 360, H = scene ? 150 : 170;
  let f = '';
  const cols = ['#FF6B8B', '#FFB340', '#BF5AF2', '#64B5FF', '#FF9F0A', '#FFD60A', '#34C759'];
  for (let i = 0; i < Math.min(n, 60); i++) {
    const x = 14 + ((i * 53) % (W - 28)), y = H - 20 - ((i * 37) % 34), c = cols[i % cols.length], s = 0.8 + ((i * 7) % 5) / 10;
    f += `<g transform="translate(${x},${y}) scale(${s})" class="tu-fl"><path d="M0 0 v14" stroke="#2F9E44" stroke-width="2"/><circle r="4" cx="-4" cy="-2" fill="${c}"/><circle r="4" cx="4" cy="-2" fill="${c}"/><circle r="4" cy="-6" fill="${c}"/><circle r="4" cy="2" fill="${c}"/><circle r="2.6" fill="#FFF3B0"/></g>`;
  }
  return `<svg class="tu-garden" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-label="Sprout's garden with ${plural(n, 'flower')}">
    <defs><linearGradient id="tuSky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#BFE6FF"/><stop offset="1" stop-color="#EAF8FF"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#tuSky)"/><circle cx="${W - 50}" cy="34" r="16" fill="#FFD60A" class="tu-sun"/>
    <g class="tu-clouds"><ellipse cx="70" cy="34" rx="26" ry="9" fill="#fff"/><ellipse cx="200" cy="22" rx="20" ry="7" fill="#fff"/></g>
    <path d="M0 ${H - 34} Q ${W / 4} ${H - 52} ${W / 2} ${H - 36} T ${W} ${H - 40} V ${H} H 0 Z" fill="#8FD694"/>
    <path d="M0 ${H - 18} Q ${W / 3} ${H - 30} ${W * 0.7} ${H - 18} T ${W} ${H - 20} V ${H} H 0 Z" fill="#6CC679"/>${f}</svg>`;
}

/* ───────── focus timer: a study block, then a break ───────── */
function tuFocusHTML() {
  const F = ui.tuFocus;
  const left = Math.max(0, Math.ceil((F.end - Date.now()) / 1000));
  return `<div class="tu-top"><button class="tu-x" data-act="tu-focusstop" aria-label="Stop">✕</button><div class="tu-prog"><i style="width:${Math.round((1 - left / F.len) * 100)}%"></i></div><span class="tu-combo">🎯</span></div>
    <section class="tu-focusbox">${mascotSVG(!left ? 'cheer' : F.woke ? 'sad' : 'sleepy', 110, tuLevel(tuTotalXP()).i)}
      <p class="tu-timer">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</p>
      <p>${!left ? `Block done${F.away ? ` (you left ${plural(F.away, 'time')})` : ', without leaving once'}! Time for a two-minute walk.` : F.woke ? `Hey, you woke me up! That’s ${plural(F.away, 'time')} you left the app. Back to it, I’ll nap again.` : 'Sprout is napping while you work. Put your phone face down and leave this page open: if you switch apps, Sprout wakes up grumpy.'}</p>
      ${left ? '' : '<button class="btn primary wide" data-act="tu-break">Take my walk</button>'}</section>`;
}

/* ───────── mistake journal ───────── */
function tuJournalHTML() {
  const mis = tuMistakes();
  const by = {};
  for (const m of mis) (by[m.s] = by[m.s] || []).push(m);
  const rows = Object.keys(by).map((s) => `<h3 class="st-sub">${esc(SUBJ[s].name)} <small class="fine">${by[s].length}</small></h3>
    <section class="block flush"><ul class="st-rows">${by[s].slice(0, 30).map((m) => {
      const r = state.pq[stPartKey(m.code, m.part)] || {};
      const [, se, cv] = m.code.split('_');
      const sec = r.sec && ST.M[s].secs[r.sec] ? `${r.sec} ${ST.M[s].secs[r.sec].n}` : '';
      return `<li><button class="st-row" data-act="${pkQ(s, m.code, m.part) ? 'tu-playone' : 'tu-nopack'}" data-s="${s}" data-code="${esc(m.code)}" data-part="${esc(m.part)}" data-sec="${esc(r.sec || '')}"><span class="st-row-n">${r.s}/${r.m}</span><span class="st-row-t">20${esc(se.slice(1))} ${SER_NAME[se[0]]} P${esc(cv)} Q${esc(m.part)}<small>${esc(sec)} · ${fmtDate(m.d)}</small></span><span class="st-go" aria-hidden="true">›</span></button></li>`;
    }).join('')}</ul></section>`).join('');
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle('Mistake journal', mis.length ? `${plural(mis.length, 'question')} you didn’t get full marks on. Get one right and it leaves the journal.` : 'Every question you get wrong lands here, so nothing slips through.')}
    ${mis.length ? `<button class="btn primary wide" data-act="tu-fix">Retry 10 now</button>${rows}` : `<section class="tu-donebox">${mascotSVG('cheer', 120, tuLevel(tuTotalXP()).i)}<p>No mistakes waiting. Play some past papers and I’ll catch the slips for you.</p></section>`}`;
}

/* ───────── night before: the ten things most likely on the paper ───────── */
function tuPanicHTML(s, comp) {
  const d = ST.M[s];
  const tally = {};
  let papers = 0;
  for (const [code, secs] of Object.entries(d.papers || {})) {
    if (comp && code.split('_')[2][0] !== comp) continue;
    papers++;
    for (const [sec, mk] of Object.entries(secs)) tally[sec] = (tally[sec] || 0) + mk;
  }
  const top = Object.entries(tally).filter(([k]) => d.secs[k]).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const total = Object.values(tally).reduce((a, b) => a + b, 0) || 1;
  const nx = EXAMS.find((x) => x.s === s && x.code.split('/')[1][0] === comp && x.date >= todayISO());
  const rows = top.map(([sec, mk], i) => {
    const S = stSec(s, sec);
    return `<li><button class="tu-panic-r" data-act="st-sec" data-s="${s}" data-sec="${esc(sec)}" data-tab2="notes"><span class="tu-rank">${i + 1}</span><span class="tu-tt"><b>${esc(d.secs[sec].n)}</b><small>${Math.round((mk / total) * 100)}% of marks in this paper · you’re ${S.known ? `${stPct(S.ready)}% ready` : 'not judged yet'}</small></span>${stBar(S)}</button></li>`;
  }).join('');
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle(`Night before: ${esc(SUBJ[s].name)}${comp ? ` Paper ${esc(comp)}` : ''}`, `The ten topics that scored the most marks across ${plural(papers, 'past paper')}${nx ? `, for ${esc(nx.title)} on ${fmtDate(nx.date)}` : ''}. Skim the weak ones, then sleep.`)}
    <section class="block flush"><ol class="tu-panic">${rows}</ol></section>
    <p class="fine st-center">Based on how often each topic came up in 2021–2026. It can’t predict the paper, but it points your last hour at what usually counts most.</p>`;
}
function tuPanicPick() {
  const nx = nextExams()[0];
  return nx ? { s: nx.s, comp: nx.code.split('/')[1][0] } : null;
}

/* ───────── exam mode: a whole real paper, timed, no help until the end ───────── */
function tuPapersFor(s) {
  const m = PK.Q[s]; if (!m) return [];
  const mine = new Set((SUBJ[s].papers || []).map((p) => String(p.n)));
  const codes = [...new Set([...m.values()].map((q) => q[0]))].filter((c) => !mine.size || mine.has(c.split('_')[2][0]));
  return codes.sort((a, b) => b.slice(6, 8).localeCompare(a.slice(6, 8)) || 'wsm'.indexOf(a[5]) - 'wsm'.indexOf(b[5]) || a.localeCompare(b));
}
function tuDurOf(code) {
  const s = Object.keys(ST.M).find((x) => ST.M[x].code === code.slice(0, 4));
  const comp = code.split('_')[2][0];
  const x = EXAMS.find((e) => e.s === s && e.code.split('/')[1][0] === comp);
  const dur = x && x.dur ? x.dur : '';
  const h = (dur.match(/(\d+)h/) || [0, 0])[1], mm = (dur.match(/(\d+)m/) || [0, 0])[1];
  const min = Number(h) * 60 + Number(mm);
  if (min) return min;
  const parts = [...(PK.Q[s] || new Map()).values()].filter((q) => q[0] === code);
  return parts[0] && parts[0][4] === 'MCQ' ? 45 : Math.max(45, Math.round(parts.reduce((a, q) => a + q[3], 0) * 1.1));
}
function tuExamPickHTML(s) {
  const subs = stSubjects().filter(pkHas);
  if (!subs.length) return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>${stTitle('Exam mode', 'Sit a whole real paper against the clock.')}${tuPackHTML(true)}`;
  s = s && pkHas(s) ? s : subs[0];
  const codes = tuPapersFor(s).slice(0, 24);
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle('Exam mode', 'A whole real paper against the clock, with everything else hidden. You see your marks and where the time went at the end.')}
    <div class="st-chips">${subs.map((x) => `<button class="st-chip${x === s ? ' on' : ''}" style="--sc:${col(x).bg}" data-act="tu-exampick" data-s="${x}">${esc(SUBJ[x].name)}</button>`).join('')}</div>
    <section class="block flush"><ul class="st-rows">${codes.map((c) => { const [, se, cv] = c.split('_'); const att = state.xm && state.xm[c]; return `<li><button class="st-row" data-act="tu-examstart" data-s="${s}" data-code="${c}"><span class="st-row-n">P${esc(cv)}</span><span class="st-row-t">20${esc(se.slice(1))} ${SER_NAME[se[0]]}<small>${tuDurOf(c)} minutes${att ? ` · last time ${att.got}/${att.max}` : ''}</small></span><span class="st-go" aria-hidden="true">›</span></button></li>`; }).join('')}</ul></section>`;
}
function tuExamStart(s, code) {
  const parts = [...PK.Q[s].values()].filter((q) => q[0] === code);
  if (!parts.length) { toast('That paper isn’t in your pack.'); return; }
  const min = tuDurOf(code);
  ui.tuExam = { s, code, parts: parts.map((q) => ({ part: q[1], ans: null, t: 0 })), i: 0, start: Date.now(), end: Date.now() + min * 60000, min, shown: Date.now(), over: false, marking: false };
  ui.st = { exam: true };
  renderStudy(); window.scrollTo({ top: 0 });
  tuTick();
}
function tuExamHTML() {
  const E = ui.tuExam;
  const left = Math.max(0, Math.ceil((E.end - Date.now()) / 1000));
  if (E.over) return tuExamResultHTML();
  const p = E.parts[E.i], q = pkQ(E.s, E.code, p.part);
  const [, , , marks, type, , , , text, opts, , , , img, pic] = q;
  const mcq = type === 'MCQ';
  return `<div class="tu-top exam"><span class="tu-exam-t${left < 300 ? ' low' : ''}">⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</span><div class="tu-prog"><i style="width:${Math.round((E.i / E.parts.length) * 100)}%"></i></div><button class="btn small" data-act="tu-examend">Finish</button></div>
    <section class="block tu-q"><div class="tu-q-h"><span class="fine">Question ${esc(p.part)} · ${plural(marks, 'mark')} · ${E.i + 1} of ${E.parts.length}</span></div>
      ${pic || !text ? `<div class="tu-pic" data-imgs="${esc(img)}"></div>` : `<div class="tu-text"><p>${esc(text).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</p></div>`}
      ${mcq ? `<div class="tu-opts">${['A', 'B', 'C', 'D'].map((L, k) => `<button class="tu-opt${p.ans === L ? ' picked' : ''}" data-act="tu-exans" data-v="${L}"><span class="tu-L">${L}</span>${opts && !pic ? `<span>${esc(opts[k])}</span>` : ''}</button>`).join('')}</div>` : '<p class="fine">Write your answer on paper. You’ll mark it against the mark scheme at the end.</p>'}
    </section>
    <nav class="st-pager"><button class="btn" data-act="tu-exnav" data-d="-1" ${E.i ? '' : 'disabled'}>‹ Back</button><button class="btn primary" data-act="tu-exnav" data-d="1">${E.i + 1 < E.parts.length ? 'Next ›' : 'Finish paper'}</button></nav>`;
}
function tuExamResultHTML() {
  const E = ui.tuExam;
  let got = 0, max = 0, pending = 0;
  const rows = E.parts.map((p) => {
    const q = pkQ(E.s, E.code, p.part), mk = q[3];
    max += mk;
    let g = p.g;
    if (q[4] === 'MCQ') g = p.ans === q[10] ? 1 : 0;
    if (g == null) pending++; else got += g;
    return { p, q, g, mk };
  });
  const tmax = Math.max(1, ...E.parts.map((p) => p.t));
  const used = Math.round((Math.min(E.end, E.doneAt || Date.now()) - E.start) / 60000);
  const theory = rows.filter((r) => r.q[4] !== 'MCQ');
  return `<section class="tu-donebox">${mascotSVG(max && got / max >= 0.6 ? 'cheer' : 'happy', 120, tuLevel(tuTotalXP()).i)}<h2>${pending ? 'Now mark your answers' : `${got} / ${max}`}</h2><p>${pending ? `${plural(pending, 'written question')} to mark against the mark scheme below.` : `You used ${used} of ${E.min} minutes.`}</p></section>
    ${theory.length ? `<section class="block"><h3 class="h">Mark your written answers</h3>${theory.map((r) => `<div class="tu-exmk"><p><b>Q${esc(r.p.part)}</b> · ${plural(r.mk, 'mark')}</p><div class="tu-ms">${esc(r.q[11] || 'No mark scheme text.').replace(/\n/g, '<br>')}</div><div class="tu-marks">${Array.from({ length: Math.min(r.mk, 12) + 1 }, (_, k) => `<button class="tu-mk${r.g === k ? ' on' : ''}" data-act="tu-exmark" data-part="${esc(r.p.part)}" data-v="${k}">${k}</button>`).join('')}</div></div>`).join('')}</section>` : ''}
    <section class="block"><h3 class="h">Where your time went</h3><p class="fine">Exam pace is about ${E.min && max ? (E.min / max).toFixed(1) : '1.2'} minutes a mark. Long bars are where to speed up.</p>
      <ul class="tu-times">${rows.map((r) => `<li><span>Q${esc(r.p.part)}</span><i style="width:${Math.round((r.p.t / tmax) * 100)}%" class="${r.g == null ? '' : r.g >= r.mk ? 'ok' : 'bad'}"></i><small>${Math.floor(r.p.t / 60)}m ${r.p.t % 60}s</small></li>`).join('')}</ul></section>
    <button class="btn primary wide" data-act="tu-examclose">${pending ? 'Save and finish later' : 'Done'}</button>`;
}
let tuTimer = null;
function tuTick() {
  clearInterval(tuTimer);
  tuTimer = setInterval(() => {
    if (ui.tab !== 'study') return;
    const el = document.querySelector('.tu-exam-t, .tu-timer, .tu-scene + *, .tu-combo');
    if (ui.st && ui.st.exam && ui.tuExam && !ui.tuExam.over) {
      if (Date.now() >= ui.tuExam.end) { tuExamFinish(); return; }
      const left = Math.ceil((ui.tuExam.end - Date.now()) / 1000);
      const t = document.querySelector('.tu-exam-t'); if (t) { t.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; t.classList.toggle('low', left < 300); }
    } else if ((ui.st && ui.st.brk && ui.tuBreak) || (ui.st && ui.st.focus && ui.tuFocus)) {
      const X = ui.st.brk ? ui.tuBreak : ui.tuFocus;
      const left = Math.ceil((X.end - Date.now()) / 1000);
      if (left <= 0 && !X.fin) { X.fin = true; renderStudy(); if (ui.st.brk) { tuHabit(X.kind === 'breathe' ? 'breathe' : 'move', X.kind === 'breathe' ? 1 : (((state.hab || {})[todayISO()] || {}).move || 0) + 1); tuConfetti(); } else tuXP(15); return; }
      const c = document.querySelector('.tu-top .tu-combo'); if (c && left > 0 && ui.st.brk) c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      const tm = document.querySelector('.tu-timer'); if (tm && left > 0) tm.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      const pr = document.querySelector('.tu-top .tu-prog i'); if (pr) pr.style.width = `${Math.round((1 - Math.max(0, left) / X.len) * 100)}%`;
    } else if (!(ui.st && ui.st.wt)) { clearInterval(tuTimer); }
    if (ui.st && ui.st.wt && ui.tuWrite) {
      const left = Math.ceil((ui.tuWrite.end - Date.now()) / 1000);
      const w = document.querySelector('.tu-wtime'); if (w) { w.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time’s up!'; w.classList.toggle('low', left < 30); }
    }
  }, 1000);
}
function tuExamFinish() {
  const E = ui.tuExam; if (!E || E.over) return;
  E.parts[E.i].t += Math.round((Date.now() - E.shown) / 1000);
  E.over = true; E.doneAt = Date.now();
  // MCQs score now and go into your record and the mistake journal
  for (const p of E.parts) {
    const q = pkQ(E.s, E.code, p.part);
    if (q[4] === 'MCQ' && p.ans) setRec(stPartKey(E.code, p.part), { s: p.ans === q[10] ? 1 : 0, m: 1, sec: q[6], d: todayISO() });
  }
  commit({ noRender: true });
  tuSaveExam();
  tuXP(40);
  { const x = state.xm[E.code]; if (x && x.max && x.got / x.max >= 0.6) tuConfetti(); }
  renderStudy(); window.scrollTo({ top: 0 });
}
function tuSaveExam() {
  const E = ui.tuExam; let got = 0, max = 0;
  for (const p of E.parts) { const q = pkQ(E.s, E.code, p.part); max += q[3]; got += q[4] === 'MCQ' ? (p.ans === q[10] ? 1 : 0) : (p.g || 0); }
  setRec(`xm/${E.code}`, { got, max, min: E.min, used: Math.round((E.doneAt - E.start) / 60000), d: todayISO(), t: E.parts.map((p) => p.t) });
  commit({ noRender: true });
}

/* ───────── teach Sprout: explain a definition back, checked by key words ───────── */
const TU_STOP = new Set('the a an and or of to in on for with by is are be as at that this it its from which when into than then their there they them these those such can may will would should has have had was were been being not no but if so do does did your you our we what how why also each other more most less very only just about over under between because through during before after per make makes made correctly used using called must able way ways like'.split(' '));
function tuKeywords(t) {
  const w = (t || '').toLowerCase().replace(/<[^>]+>/g, ' ').match(/[a-z][a-z0-9-]{2,}/g) || [];
  return [...new Set(w.filter((x) => !TU_STOP.has(x) && x.length >= 4))];
}
function tuStem(w) { return w.replace(/(ations?|ions?|ing|ed|es|s|ly)$/, ''); }
function tuCheckAnswer(answer, model) {
  const keys = tuKeywords(model);
  const said = new Set(tuKeywords(answer).map(tuStem));
  const hit = keys.filter((k) => said.has(tuStem(k)));
  const miss = keys.filter((k) => !said.has(tuStem(k)));
  return { pct: keys.length ? hit.length / keys.length : 0, hit, miss };
}
/* The one place an AI marker could be plugged in later (e.g. a free model on your own server). */
async function tuAutoMark(/* photoBlob, markScheme */) { return null; }

function tuTeachPick() {
  // a definition from your notes in one of your weaker sections
  const cand = stNext(stSubjects().filter((s) => MN.HAS.includes(s)), 8);
  for (const c of cand) {
    const D = ST.MY[c.s]; if (!D) continue;
    const items = (D.bySec[c.sec] || []).map((m) => stMyItem(c.s, m[0], m[1]));
    const cards = stCardsFrom(items);
    if (cards.length) { const k = Math.floor(Math.random() * cards.length); return { s: c.s, sec: c.sec, term: cards[k][0], model: cards[k][1] }; }
  }
  return null;
}
function tuTeachHTML() {
  const T = ui.tuTeach;
  if (!T) return '<p class="fine">Loading…</p>';
  const R = T.res;
  const mood = !R ? 'think' : R.pct >= 0.6 ? 'cheer' : R.pct >= 0.3 ? 'happy' : 'sad';
  const line = !R ? `Help! I’m confused. What does <b>${esc(T.term)}</b> mean? Explain it to me like I’m new.`
    : R.pct >= 0.6 ? 'Ohh, now I get it! You explained that really well.'
      : R.pct >= 0.3 ? 'I think I half get it. You missed a few key words.'
        : 'Hmm, I’m still lost. Have a look at your notes and try me again.';
  return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>
    ${stTitle('Teach Sprout', `${esc(SUBJ[T.s].name)} · ${esc(ST.M[T.s].secs[T.sec].n)}. Explaining something out loud is one of the best ways to find what you don’t really know yet.`)}
    <section class="tu-teach">${mascotSVG(mood, 110, tuLevel(tuTotalXP()).i)}<div class="tu-bubble"><p>${line}</p></div></section>
    ${R ? `<section class="block"><p class="tu-kicker">${esc(T.term)}: you covered ${Math.round(R.pct * 100)}% of the key words</p>
      ${R.miss.length ? `<p class="fine">Missing: ${R.miss.slice(0, 10).map((w) => `<span class="tu-kw miss">${esc(w)}</span>`).join(' ')}</p>` : ''}
      ${R.hit.length ? `<p class="fine">Got: ${R.hit.slice(0, 12).map((w) => `<span class="tu-kw hit">${esc(w)}</span>`).join(' ')}</p>` : ''}
      <div class="st-ans"><p class="st-ans-h">From your notes</p><p>${T.model}</p></div>
      <div class="btn-row"><button class="btn primary" data-act="tu-teach">Teach me another</button><button class="btn" data-act="tu-teachagain">Try this one again</button></div>
      <p class="fine">Checked by matching key words from your notes, so a correct answer in different words can score lower. Trust the notes above.</p></section>`
    : `<section class="block"><textarea class="tu-say" id="tuSay" rows="5" placeholder="Type your explanation…">${esc(T.draft || '')}</textarea>
      <div class="btn-row">${tuCanListen() ? '<button class="btn" data-act="tu-listen" data-into="tuSay">🎙 Say it</button>' : ''}<button class="btn primary" data-act="tu-teachcheck">Check my explanation</button></div></section>`}`;
}

/* ───────── voice: the browser's own free speech recognition ───────── */
const tuCanListen = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function tuListen(into, btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice input isn’t available in this browser.'); return; }
  const r = new SR(); r.lang = 'en-GB'; r.interimResults = true; r.continuous = false;
  const box = document.getElementById(into);
  const base = box ? box.value : '';
  if (btn) { btn.textContent = '🎙 Listening…'; btn.disabled = true; }
  r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(' '); if (box) box.value = (base ? `${base} ` : '') + t; };
  r.onend = () => { if (btn) { btn.textContent = '🎙 Say it'; btn.disabled = false; } if (into === 'tuVoice') tuVoiceCheck(); };
  r.onerror = (e) => toast(e.error === 'not-allowed' ? 'Allow the microphone to use voice.' : 'I didn’t catch that. Try again.');
  r.start();
}
/* Voice recall on flip cards: say the answer, I check it against the card. */
function tuVoiceCheck() {
  const box = document.getElementById('tuVoice'); if (!box || !ui.tuVC) return;
  const R = tuCheckAnswer(box.value, ui.tuVC.model);
  const out = document.getElementById('tuVoiceRes');
  if (out) out.innerHTML = `<b>${Math.round(R.pct * 100)}% of the key words.</b> ${R.pct >= 0.6 ? 'Sounds right. Flip to check.' : `Missing: ${R.miss.slice(0, 6).map(esc).join(', ')}`}`;
}

/* ───────── timed writing with a photo ───────── */
function tuWriteHTML() {
  const W = ui.tuWrite, q = pkQ(W.s, W.code, W.part);
  const left = Math.max(0, Math.ceil((W.end - Date.now()) / 1000));
  const pts = (q[11] || '').split(/\s*;\s*|\n+/).map((x) => x.trim()).filter((x) => x.length > 1).slice(0, 14);
  const ticked = W.ticks || {};
  const n = Object.values(ticked).filter(Boolean).length;
  return `<div class="tu-top"><button class="tu-x" data-act="tu-writestop" aria-label="Stop">✕</button><span class="tu-wtime${left < 30 ? ' low' : ''}">${left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time’s up!'}</span><span class="fine">${plural(q[3], 'mark')} · exam pace</span></div>
    <section class="block tu-q"><div class="tu-pic" data-imgs="${esc(q[13])}"></div></section>
    <section class="block"><h3 class="h">1. Write it on paper</h3><p class="fine">You have ${Math.round(W.len / 60)} minutes, the time this many marks gets in the real exam.</p>
      <h3 class="h">2. Snap your answer</h3>
      <label class="btn wide">📷 ${W.photo ? 'Retake photo' : 'Take a photo of my answer'}<input type="file" accept="image/*" capture="environment" data-act="tu-photo" hidden></label>
      ${W.photo ? `<img class="tu-photo" src="${W.photo}" alt="Your written answer">` : ''}
      <p class="fine">The photo stays on this device only and is gone when you leave.</p></section>
    ${W.photo || !left ? `<section class="block"><h3 class="h">3. Tick each mark point you hit</h3>
      <ul class="tu-pts">${pts.map((p, i) => `<li><label><input type="checkbox" data-act="tu-tick" data-i="${i}" ${ticked[i] ? 'checked' : ''}><span>${esc(p)}</span></label></li>`).join('')}</ul>
      <p class="fine">${n} ticked. The paper gives ${plural(q[3], 'mark')} for this part.</p>
      <button class="btn primary wide" data-act="tu-writesave">Save ${Math.min(n, q[3])} of ${q[3]} marks</button></section>` : ''}`;
}

/* ───────── friend duel: same five questions, by link (only question numbers travel) ───────── */
function tuDuelMake(s) {
  const pool = [...(PK.Q[s] || new Map()).values()].filter((q) => q[4] === 'MCQ' && q[10]);
  if (pool.length < 5) { toast('Add this subject’s question pack first.'); return; }
  const pick = QZ.shuffle(pool).slice(0, 5);
  tuStartPlay(pick.map((q) => ({ s, code: q[0], part: q[1], sec: q[6] })), 'Duel', null);
  ui.tu.duel = { s, ids: pick.map((q) => `${q[0]}|${q[1]}`), start: Date.now(), vs: null };
}
function tuDuelLink() {
  const T = ui.tu, D = T.duel;
  const payload = { s: D.s, q: D.ids, sc: T.got, t: Math.round((D.end - D.start) / 1000), n: (state.sset && state.sset.nick) || 'A friend' };
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/=+$/, '');
  return `${location.origin}${location.pathname}#duel=${code}`;
}
function tuDuelOpen(code) {
  try {
    const p = JSON.parse(decodeURIComponent(escape(atob(code))));
    PK.ready.then(() => {
      if (!pkHas(p.s)) { toast(`You need the ${SUBJ[p.s] ? SUBJ[p.s].name : ''} question pack to accept this duel.`); studyGo({ packs: true }); return; }
      const items = p.q.map((k) => { const [c, pt] = k.split('|'); const q = pkQ(p.s, c, pt); return q ? { s: p.s, code: c, part: pt, sec: q[6] } : null; }).filter(Boolean);
      ui.tab = 'study'; renderChrome();
      tuStartPlay(items, 'Duel', null);
      ui.tu.duel = { s: p.s, ids: p.q, start: Date.now(), vs: { n: p.n, sc: p.sc, t: p.t } };
    });
  } catch (e) { toast('That duel link looks broken.'); }
}
if (location.hash.startsWith('#duel=')) { const c = location.hash.slice(6); history.replaceState(null, '', location.pathname); setTimeout(() => tuDuelOpen(c), 600); }

/* ───────── mixed practice and lessons due for review ───────── */
function tuMixed(n = 12) {
  const subs = stSubjects().filter(pkHas);
  const out = [];
  for (const s of subs) {
    const weak = ST.M[s].secIds.filter((x) => ST.M[s].secs[x].q).sort((a, b) => stSec(s, b).pri - stSec(s, a).pri).slice(0, 5);
    out.push(...tuQueueFor(s, weak, Math.ceil(n / subs.length) + 1));
  }
  return QZ.shuffle(out).slice(0, n);
}
const TU_REVIEW = [1, 3, 7, 14, 30];
function tuReviewsDue() {
  const t = todayISO(), out = [];
  for (const [k, r] of Object.entries(state.nl || {})) {
    const n = r.n || 1, due = addDays(r.d, TU_REVIEW[Math.min(n, TU_REVIEW.length) - 1]);
    if (due <= t) { const [s, sec] = k.split('/'); if (ST.M[s] && ST.M[s].secs[sec]) out.push({ s, sec, due }); }
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}

/* ───────── more for the home page ───────── */
function tuToolsHTML() {
  const mis = tuMistakes().length;
  const pp = tuPanicPick();
  const days = pp ? daysUntil(nextExams()[0].date) : 99;
  const t = (act, ico, label, sub, extra = '') => `<button class="tu-tool" data-act="${act}"${extra}><span class="tu-ico" aria-hidden="true">${ico}</span><b>${label}</b><small>${sub}</small></button>`;
  return `<h3 class="st-sub">Tools</h3><div class="tu-tools">
    ${t('tu-focus', '🎯', 'Focus block', '25 minutes, then a walk')}
    ${t('tu-mixed', '🔀', 'Mixed practice', 'Topics shuffled, like the exam')}
    ${t('tu-teach', '🧑‍🏫', 'Teach Sprout', 'Explain it back')}
    ${t('tu-journal', '📒', 'Mistake journal', mis ? plural(mis, 'question') : 'Nothing yet')}
    ${t('tu-exam', '📝', 'Exam mode', 'A full paper, timed')}
    ${t('tu-duel', '⚔️', 'Duel a friend', '5 questions, by link')}
    ${pp ? t('tu-panic', '🚨', days <= 2 ? 'Night before' : 'Top ten topics', `${esc(SUBJ[pp.s].name)} Paper ${esc(pp.comp)}`, ` data-s="${pp.s}" data-comp="${pp.comp}"`) : ''}
  </div>`;
}

/* ───────── actions ───────── */
function tutor2Click(el, act, d) {
  switch (act) {
    case 'tu-journal': studyGo({ journal: true }); return true;
    case 'tu-nopack': toast('Add this subject’s question pack to retry it here.'); return true;
    case 'tu-panic': studyGo({ panic: { s: d.s, comp: d.comp } }); return true;
    case 'tu-exam': studyGo({ exampick: true }); return true;
    case 'tu-exampick': studyGo({ exampick: true, xs: d.s }); return true;
    case 'tu-examstart': tuExamStart(d.s, d.code); return true;
    case 'tu-exans': { const E = ui.tuExam; E.parts[E.i].ans = E.parts[E.i].ans === d.v ? null : d.v; renderStudy(); return true; }
    case 'tu-exnav': {
      const E = ui.tuExam, nx = E.i + Number(d.d);
      E.parts[E.i].t += Math.round((Date.now() - E.shown) / 1000); E.shown = Date.now();
      if (nx >= E.parts.length) { tuExamFinish(); return true; }
      E.i = Math.max(0, nx); renderStudy(); window.scrollTo({ top: 0 }); return true;
    }
    case 'tu-examend': confirmTap(el, tuExamFinish, 'Tap again to finish'); return true;
    case 'tu-exmark': { const E = ui.tuExam, p = E.parts.find((x) => x.part === d.part), q = pkQ(E.s, E.code, p.part); p.g = Number(d.v); setRec(stPartKey(E.code, p.part), { s: p.g, m: q[3], sec: q[6], d: todayISO() }); tuSaveExam(); const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); return true; }
    case 'tu-examclose': ui.tuExam = null; studyGo({}); return true;
    case 'tu-teach': {
      ST.need('m', 'chem').then(() => Promise.all(MN.HAS.map((s) => ST.need('m', s)))).then(() => { ui.tuTeach = tuTeachPick(); if (!ui.tuTeach) { toast('No definitions found to teach yet.'); return; } studyGo({ teach: true }); });
      return true;
    }
    case 'tu-teachagain': ui.tuTeach.res = null; renderStudy(); return true;
    case 'tu-teachcheck': {
      const v = (document.getElementById('tuSay') || {}).value || '';
      if (v.trim().length < 8) { toast('Explain it in a sentence or two first.'); return true; }
      ui.tuTeach.draft = v; ui.tuTeach.res = tuCheckAnswer(v, ui.tuTeach.model);
      tuXP(ui.tuTeach.res.pct >= 0.6 ? 12 : 5);
      if (ui.tuTeach.res.pct >= 0.6) tuConfetti();
      renderStudy(); return true;
    }
    case 'tu-listen': tuListen(d.into, el); return true;
    case 'tu-vc': {
      ui.tuVC = { model: d.model ? decodeURIComponent(d.model) : '' };
      return true;
    }
    case 'tu-write': {
      const q = pkQ(d.s, d.code, d.part);
      const len = Math.max(60, Math.round(q[3] * 1.2 * 60));
      ui.tuWrite = { s: d.s, code: d.code, part: d.part, sec: q[6], end: Date.now() + len * 1000, len, ticks: {} };
      ui.st = { ...(ui.st || {}), wt: true };
      renderStudy(); window.scrollTo({ top: 0 }); tuTick(); return true;
    }
    case 'tu-tick': { ui.tuWrite.ticks[d.i] = el.checked; const y = window.scrollY; renderStudy(); window.scrollTo({ top: y }); return true; }
    case 'tu-writesave': {
      const W = ui.tuWrite, q = pkQ(W.s, W.code, W.part);
      const g = Math.min(q[3], Object.values(W.ticks).filter(Boolean).length);
      setRec(stPartKey(W.code, W.part), { s: g, m: q[3], sec: W.sec, d: todayISO() });
      tuXP(5 + g * 3);
      if (W.photo) URL.revokeObjectURL(W.photo);
      ui.tuWrite = null; ui.st = { ...ui.st, wt: false };
      toast(`Saved ${g} of ${q[3]} marks.`); renderStudy(); return true;
    }
    case 'tu-writestop': if (ui.tuWrite && ui.tuWrite.photo) URL.revokeObjectURL(ui.tuWrite.photo); ui.tuWrite = null; ui.st = { ...ui.st, wt: false }; renderStudy(); return true;
    case 'tu-duel': {
      const subs = stSubjects().filter((s) => pkHas(s) && [...PK.Q[s].values()].some((q) => q[4] === 'MCQ'));
      if (!subs.length) { studyGo({ packs: true }); toast('Duels use multiple-choice questions from your packs.'); return true; }
      studyGo({ duelpick: true }); return true;
    }
    case 'tu-duelgo': tuDuelMake(d.s); return true;
    case 'tu-duelshare': {
      const link = tuDuelLink();
      const text = `I scored ${ui.tu.got}/5 on a Countdown duel. Beat me: ${link}`;
      if (navigator.share) navigator.share({ text }).catch(() => {}); else navigator.clipboard.writeText(text).then(() => toast('Duel link copied.')).catch(() => prompt('Copy this duel link:', link));
      return true;
    }
    case 'tu-mixed': { const q = tuMixed(12); if (!q.length) { studyGo({ packs: true }); return true; } tuStartPlay(q, 'Mixed practice', 'mixed'); return true; }
    case 'tu-review': studyGo({ s: d.s, sec: d.sec, tab2: 'notes' }); return true;
    case 'tu-sleep': if (tuHabit('sleep')) { toast('Good sleep logged. That’s when memories set.'); renderStudy(); } return true;
    case 'tu-break': ui.tuBreak = { kind: 'walk', end: Date.now() + 120000, len: 120 }; ui.tuFocus = null; studyGo({ brk: true }); tuTick(); return true;
    case 'tu-breathe': ui.tuBreak = { kind: 'breathe', end: Date.now() + 60000, len: 60 }; studyGo({ brk: true }); tuTick(); return true;
    case 'tu-breakstop': case 'tu-breakdone': ui.tuBreak = null; studyGo({}); return true;
    case 'tu-garden': studyGo({ garden: true }); return true;
    case 'tu-focus': ui.tuFocus = { end: Date.now() + 25 * 60000, len: 1500 }; studyGo({ focus: true }); tuTick(); return true;
    case 'tu-focusstop': ui.tuFocus = null; studyGo({}); return true;
    default: return false;
  }
}

function tuStudyRoute(V) {
  if (V.journal) return tuJournalHTML();
  if (V.panic) return tuPanicHTML(V.panic.s, V.panic.comp);
  if (V.exampick) return tuExamPickHTML(V.xs);
  if (V.exam && ui.tuExam) return tuExamHTML();
  if (V.teach) return tuTeachHTML();
  if (V.wt && ui.tuWrite) return tuWriteHTML();
  if (V.brk && ui.tuBreak) return tuBreakHTML(ui.tuBreak.kind);
  if (V.focus && ui.tuFocus) return tuFocusHTML();
  if (V.garden) {
    const n = tuGardenCount();
    return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>${stTitle('Sprout’s garden', `${plural(n, 'flower')}. Each break you really take plants one more.`)}
      <section class="block flush tu-gardenbox">${tuGardenSVG(n, false)}<div class="tu-gardener">${mascotSVG('happy', 80, tuLevel(tuTotalXP()).i)}</div></section>
      <div class="btn-row"><button class="btn primary" data-act="tu-break">Take a 2-minute walk</button><button class="btn" data-act="tu-breathe">Calm minute</button></div>
      <section class="block"><h3 class="h">Sprout’s outfits</h3><ul class="tu-outfits">${TU_OUTFITS.map(([d2, name]) => `<li class="${tuBestStreak() >= d2 ? 'got' : ''}">${tuBestStreak() >= d2 ? '✓' : '🔒'} ${esc(name)}<small>${d2}-day streak</small></li>`).join('')}</ul>
      <p class="fine">Sprout also grows from seed to blossom tree as you earn XP, and looks a bit scruffy if you skip a couple of days.</p></section>`;
  }
  if (V.duelpick) {
    const subs = stSubjects().filter((s) => pkHas(s) && [...PK.Q[s].values()].some((q) => q[4] === 'MCQ'));
    return `<div class="detail-head"><button class="back" data-act="st-home"><span aria-hidden="true">‹</span> Study</button></div>${stTitle('Duel a friend', 'You both answer the same five questions. Most right wins; if it’s a tie, the faster one wins. Your friend needs Countdown with the same question pack.')}
      <div class="tu-tools">${subs.map((s) => `<button class="tu-tool" data-act="tu-duelgo" data-s="${s}"><span class="tu-ico" style="background:${col(s).bg}">⚔️</span><b>${esc(SUBJ[s].name)}</b><small>5 multiple-choice questions</small></button>`).join('')}</div>`;
  }
  return null;
}

/* Focus block: the page can tell when you leave it, so Sprout notices (it can't block other apps). */
document.addEventListener('visibilitychange', () => {
  const F = ui.tuFocus;
  if (!F || !(ui.st && ui.st.focus) || Date.now() >= F.end) return;
  if (document.hidden) { F.away = (F.away || 0) + 1; F.woke = true; }
  else { renderStudy(); setTimeout(() => { if (ui.tuFocus) { ui.tuFocus.woke = false; if (ui.st && ui.st.focus) renderStudy(); } }, 6000); }
});
