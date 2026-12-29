/* Today: one clear next step, the plan for today, and a few honest numbers. */
'use strict';
function greetingWord() { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
const KIND = {
  recall: { icon: 'cards', label: 'Recall' }, learn: { icon: 'learn', label: 'Learn' }, review: { icon: 'sync', label: 'Review' },
  pp: { icon: 'paper', label: 'Past papers' }, exam: { icon: 'timer', label: 'Timed paper' }, fix: { icon: 'journal', label: 'Mistakes' },
};
function startTask(t) {
  App.taskId = t.id;
  if (t.kind === 'recall') return startRecall({ taskId: t.id });
  if (t.kind === 'learn' || t.kind === 'review') return App.go(`learn/${t.s}/${t.sec}`);
  if (t.kind === 'pp') return startPastPractice(t.s, { taskId: t.id });
  if (t.kind === 'exam') return App.go(`papers-pick/${t.s}`);
  if (t.kind === 'fix') return startMistakes({ taskId: t.id });
}
Screens.today = {
  tab: 'today',
  render() {
    const t = todayISO();
    const plan = todaysPlan();
    const up = upcomingExams();
    const first = up[0];
    const st = streak(), xp = dayXP(t), goal = DAILY_GOAL();
    const subs = studySubjects();
    const overall = subs.length ? subs.reduce((a, s) => a + Model.subject(s).ready, 0) / subs.length : 0;
    const nextTask = plan.find((x) => !doneTask(x.id));
    const away = daysAway();
    const examToday = up.find((e) => e.date === t), examTom = up.find((e) => e.date === addDays(t, 1));
    const line = gradyLine({ away, streak: st, xpToday: xp, goalDone: xp >= goal, goalLeft: Math.max(0, goal - xp), firstTask: nextTask && nextTask.title.replace(/^Learn: |^Review: /, ''),
      examToday: examToday && `${SHORT[examToday.s]} ${examToday.title}`, examTomorrow: examTom && `${SHORT[examTom.s]} ${examTom.title}` });
    const name = cfg().nick ? `, ${esc(cfg().nick)}` : '';
    const days = first ? daysBetween(t, first.date) : null;
    const lv = level();
    const h = new Date().getHours();
    const askSleep = h >= 5 && h < 14 && !(state.hab[t] && state.hab[t].sleep != null);
    const checkDates = !cfg().exChecked || daysBetween(cfg().exChecked, t) >= 14;

    const examLine = first ? `${esc(SHORT[first.s])} · ${esc(first.title)} · ${fmtDate(first.date).replace(/^\w+ /, '')}` : '';
    const hero = `<section class="hero">
      <div>${first ? `<div class="big num">${days === 0 ? 'Today' : days}</div><div class="cap">${days === 0 ? 'Your exam is today' : `${days === 1 ? 'day' : 'days'} to your first paper`}</div><div class="exam-line">${examLine}</div>`
        : '<div class="big">Done</div><div class="cap">No exams left on your timetable.</div>'}</div>
      ${grady(first ? line.mood : 'proud', 88)}
      <div class="next"><span class="say-mark" aria-hidden="true">G</span><span class="say-t">${esc(line.text)}</span></div></section>`;

    const upNext = nextTask ? `<section class="upnext"><div class="grow"><div class="kind">Up next · ${KIND[nextTask.kind].label}</div>
        <div class="tt">${esc(nextTask.title)}</div><div class="ts">${esc(nextTask.sub)} · about ${nextTask.min} min</div></div>
        <button class="btn" data-act="task" data-id="${nextTask.id}">${icon('play', 'sm')} Start</button></section>`
      : `<section class="upnext"><div class="grow"><div class="kind">Today's plan is done</div><div class="tt">Extra practice still counts</div><div class="ts">A timed paper or a few recall cards.</div></div><button class="btn ghost" data-go="practice">Practise</button></section>`;

    const ritual = `<section class="ritual">
      <div class="enso-w">${enso(xp / goal, 74)}<div class="v"><b class="num">${Math.min(xp, 999)}</b><span>of ${goal}</span></div></div>
      <div><div class="streak-l"><b class="num">${st}</b>${st === 1 ? 'day in a row' : 'days in a row'}</div><div style="margin-top:6px">${weekSeals(t)}</div></div>
      ${habitatHTML(lv)}</section>`;

    const doneN = plan.filter((x) => doneTask(x.id)).length;
    const planCard = `<div class="list plan" style="border:0;background:none">${plan.map((x) => { const d = doneTask(x.id); return `<div class="row${d ? ' done' : ''}">
        <button class="check${d ? ' on' : ''}" data-act="tick" data-id="${x.id}" aria-label="${d ? 'Mark not done' : 'Mark done'}">${icon('check')}</button>
        <button class="grow" style="text-align:left" data-act="task" data-id="${x.id}"><div class="t1">${esc(x.title)}</div><div class="t2">${esc(x.sub)} · ${x.min} min</div></button>
        ${x.s ? dotOf(x.s) : ''}</div>`; }).join('')}</div>`;

    const toolsCard = `<div class="mini-tools">
      <button data-go="focus"><span class="ic">${icon('timer')}</span><span><span class="tt">Focus block</span><br><span class="ts">25 min, phone down</span></span></button>
      <button data-act="recall"><span class="ic">${icon('cards')}</span><span><span class="tt">Recall cards</span><br><span class="ts">${plural(cardsDue().length, 'card')} due</span></span></button>
      <button data-go="mistakes"><span class="ic">${icon('journal')}</span><span><span class="tt">Mistakes</span><br><span class="ts">${plural(mistakes().length, 'question')}</span></span></button>
      <button data-go="eve"><span class="ic">${icon('moon')}</span><span><span class="tt">Exam eve</span><br><span class="ts">Top ten topics</span></span></button>
      <button data-go="duel"><span class="ic">${icon('users')}</span><span><span class="tt">Duel a friend</span><br><span class="ts">Same ten questions</span></span></button>
      <button data-go="garden"><span class="ic">${icon('sun')}</span><span><span class="tt">Garden</span><br><span class="ts">${plural(gardenCount(), 'flower')}</span></span></button>
    </div>`;

    const bodyCard = `${askSleep ? `<div class="row" style="flex-wrap:wrap"><div class="grow" style="min-width:60%"><div class="t1">How did you sleep last night?</div><div class="t2">A good night counts toward your streak.</div></div>
        <div class="btn-row"><button class="btn sm" data-act="sleep" data-v="1">Slept well</button><button class="btn sm ghost" data-act="sleep" data-v="0">Not great</button></div></div>` : ''}
      <button class="row" data-go="break/walk"><span class="ic" style="width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center">${icon('walk')}</span><div class="grow"><div class="t1">Two-minute walk</div><div class="t2">Grady plants a flower each time</div></div>${icon('chev', 'chev')}</button>
      <button class="row" data-go="break/breathe"><span class="ic" style="width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center">${icon('wind')}</span><div class="grow"><div class="t1">One calm minute</div><div class="t2">Slow breathing before a hard topic</div></div>${icon('chev', 'chev')}</button>
      ${h >= 21 ? `<div class="row"><span class="ic" style="width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center">${icon('moon')}</span><div class="grow"><div class="t1">Wind down</div><div class="t2">Screens off 30 minutes before bed.</div></div></div>` : ''}`;

    const datesCard = `${checkDates && up.length ? `<div class="row" style="flex-wrap:wrap"><div class="grow" style="min-width:60%"><div class="t1">Are these dates still right?</div><div class="t2">If your school moved a paper, change it.</div></div><div class="btn-row"><button class="btn sm" data-act="dates-ok">All correct</button><button class="btn sm ghost" data-go="exams">Edit</button></div></div>` : ''}
      ${up.slice(0, 5).map((e) => { const d = daysBetween(t, e.date); return `<div class="row">${dotOf(e.s)}<div class="grow"><div class="t1">${esc(SHORT[e.s])} · ${esc(e.title)}</div><div class="t2">${fmtDate(e.date)}${e.time ? ` · ${esc(e.time)}` : ''}</div></div><span class="badge${d <= 7 ? ' mid' : ''} num">${d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`}</span></div>`; }).join('')}
      <button class="row" data-go="exams"><div class="grow"><div class="t1" style="color:var(--accent)">All exam dates</div></div>${icon('chev', 'chev')}</button>`;

    const cards = [{ tab: 'Plan', n: `${doneN}/${plan.length}`, html: planCard }, { tab: 'Tools', html: toolsCard }, { tab: 'Body', html: bodyCard }, { tab: 'Dates', n: checkDates && up.length ? '!' : null, html: datesCard }];

    return `<div class="page wide fit today">
      <header class="today-head" style="display:flex;justify-content:space-between"><div><div class="eyebrow">${fmtDate(t)}</div><h1 class="h1">${greetingWord()}${name}</h1></div>
        <button class="icon-btn" data-go="settings" aria-label="Settings">${icon('settings')}</button></header>
      ${hero}${upNext}${ritual}${deck(cards, 'today')}
      <section class="ready-card wide-only"><div class="rule-h">Ready for the exam<span class="aside num">${pct(overall)}% overall</span></div>
        ${subs.map((x) => { const R = Model.subject(x); return `<a class="rd" href="#/learn/${x}"><span class="rd-n">${esc(SHORT[x])}</span><span class="rd-b"><i style="width:${Math.max(3, pct(R.ready))}%;background:${subjColor(x)}"></i></span><span class="num rd-v">${pct(R.ready)}%</span></a>`; }).join('')}</section></div>`;
  },
};
Actions.task = (d) => { const t = todaysPlan().find((x) => x.id === d.id); if (t) startTask(t); };
Actions.tick = (d) => {
  const day = todayISO(); const a = state.act[day] || { x: 0, t: {} }; const tt = { ...(a.t || {}) };
  if (tt[d.id]) delete tt[d.id]; else tt[d.id] = 1;
  setRec(`ac/${day}`, { ...a, t: tt }); commit(); App.rerender();
};
Actions.recall = () => startRecall({});
Actions.sleep = (d) => { setHabit('sleep', d.v === '1' ? 1 : 0); if (d.v === '1') App.xp(5, null); App.rerender(); };
Actions['dates-ok'] = () => { setCfg({ exChecked: todayISO() }); App.toast('Thanks. I will ask again in two weeks.'); App.rerender(); };
