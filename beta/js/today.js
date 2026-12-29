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
    const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
    const lv = level();
    const h = new Date().getHours();
    const askSleep = h >= 5 && h < 14 && !(state.hab[t] && state.hab[t].sleep != null);
    const checkDates = !cfg().exChecked || daysBetween(cfg().exChecked, t) >= 14;

    const hero = first ? `<section class="hero">
      <div><div class="big num">${days === 0 ? 'Today' : days}</div><div class="cap">${days === 0 ? 'Your exam is today' : `${days === 1 ? 'day' : 'days'} until your first paper`}</div>
      <div class="next">${esc(SHORT[first.s])} · ${esc(first.title)} · ${fmtDate(first.date)}${first.time ? `, ${esc(first.time)}` : ''}</div></div>
      ${grady(line.mood, 92)}</section>`
      : `<section class="hero"><div><div class="big">Done</div><div class="cap">No exams left on your timetable.</div></div>${grady('proud', 92)}</section>`;

    const upNext = nextTask ? `<section class="section"><div class="card up-next">
        <span class="kind">${icon(KIND[nextTask.kind].icon, 'sm')} Up next · ${KIND[nextTask.kind].label}</span>
        <div><div class="h2">${esc(nextTask.title)}</div><p class="lede">${esc(nextTask.sub)} · about ${nextTask.min} min</p></div>
        <button class="btn block" data-act="task" data-id="${nextTask.id}">${icon('play', 'sm')} Start</button></div></section>`
      : `<section class="section"><div class="card tint"><div class="h3">Today's plan is done</div><p class="lede">Extra practice still counts. Try a timed paper or a few recall cards.</p></div></section>`;

    const planList = `<section class="section"><div class="section-head"><h2 class="h3">Today's plan</h2><span class="eyebrow num">${plan.filter((x) => doneTask(x.id)).length} of ${plan.length} done</span></div>
      <div class="list plan">${plan.map((x) => { const d = doneTask(x.id); return `<div class="row${d ? ' done' : ''}">
        <button class="check${d ? ' on' : ''}" data-act="tick" data-id="${x.id}" aria-label="${d ? 'Mark not done' : 'Mark done'}">${icon('check')}</button>
        <button class="grow" style="text-align:left" data-act="task" data-id="${x.id}"><div class="t1">${esc(x.title)}</div><div class="t2">${esc(x.sub)} · ${x.min} min</div></button>
        ${x.s ? dotOf(x.s) : ''}</div>`; }).join('')}</div></section>`;

    const stats = `<section class="section"><div class="stats">
      <div class="stat"><div class="v num">${st}</div><div class="l">day streak</div><div class="week">${week.map((d) => `<span class="${activeDay(d) ? 'on' : ''}" title="${fmtDate(d)}"></span>`).join('')}</div></div>
      <div class="stat"><div class="v num">${Math.min(xp, 999)}<span class="muted" style="font-size:15px;font-weight:550"> / ${goal}</span></div><div class="l">points today</div><div style="margin-top:12px">${meter(xp / goal)}</div></div>
      <div class="stat"><div class="v num">${pct(overall)}%</div><div class="l">ready overall</div><div style="margin-top:12px">${meter(overall, tone(overall))}</div></div>
    </div><p class="eyebrow" style="margin:10px 2px 0">${esc(lv.name)} · ${lv.x} points${lv.next ? ` · ${lv.next - lv.x} to the next level` : ''}</p></section>`;

    const tools = `<section class="section"><div class="section-head"><h2 class="h3">Tools</h2></div><div class="tools">
      <button class="tool" data-go="focus"><span class="ic">${icon('timer')}</span><span><span class="tt">Focus block</span><br><span class="ts">25 minutes, phone down</span></span></button>
      <button class="tool" data-act="recall"><span class="ic">${icon('cards')}</span><span><span class="tt">Recall cards</span><br><span class="ts">${plural(cardsDue().length, 'card')} due</span></span></button>
      <button class="tool" data-go="mistakes"><span class="ic">${icon('journal')}</span><span><span class="tt">Mistakes</span><br><span class="ts">${plural(mistakes().length, 'question')} to fix</span></span></button>
      <button class="tool" data-go="eve"><span class="ic">${icon('moon')}</span><span><span class="tt">Exam eve</span><br><span class="ts">Top ten topics</span></span></button>
    </div></section>`;

    const well = `<section class="section"><div class="section-head"><h2 class="h3">Body and mind</h2></div>
      ${askSleep ? `<div class="card"><div class="h3">How did you sleep last night?</div><p class="lede" style="font-size:14.5px">A good night counts toward your streak, because sleep is when memories set.</p>
        <div class="btn-row" style="margin-top:12px"><button class="btn sm" data-act="sleep" data-v="1">Slept well</button><button class="btn sm ghost" data-act="sleep" data-v="0">Not great</button></div></div>` : ''}
      <div class="list">
        <button class="row" data-go="break/walk"><span class="tool" style="all:unset"><span class="ic" style="width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('walk')}</span></span><div class="grow"><div class="t1">Two-minute walk</div><div class="t2">Grady plants a flower in the garden each time</div></div>${icon('chev', 'chev')}</button>
        <button class="row" data-go="break/breathe"><span class="ic" style="width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('wind')}</span><div class="grow"><div class="t1">One calm minute</div><div class="t2">Slow breathing before a hard topic</div></div>${icon('chev', 'chev')}</button>
        ${h >= 21 ? `<div class="row"><span class="ic" style="width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent)">${icon('moon')}</span><div class="grow"><div class="t1">Wind down</div><div class="t2">Screens off 30 minutes before bed. Tomorrow's plan is ready.</div></div></div>` : ''}
      </div></section>`;

    const coming = up.length ? `<section class="section"><div class="section-head"><h2 class="h3">Coming up</h2><button class="link" data-go="exams">All dates</button></div>
      <div class="list">${up.slice(0, 4).map((e) => { const d = daysBetween(t, e.date); return `<div class="row">${dotOf(e.s)}<div class="grow"><div class="t1">${esc(SHORT[e.s])} · ${esc(e.title)}</div><div class="t2">${fmtDate(e.date)}${e.time ? ` · ${esc(e.time)}` : ''}</div></div><span class="badge${d <= 7 ? ' mid' : ''} num">${d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`}</span></div>`; }).join('')}</div></section>` : '';

    const dateCheck = checkDates && up.length ? `<section class="section"><div class="card">
      <div class="h3">Are your exam dates still right?</div><p class="lede" style="font-size:14.5px">Your plan counts down to these dates. If your school moved a paper, change it here.</p>
      <div class="btn-row" style="margin-top:12px"><button class="btn sm" data-act="dates-ok">Yes, all correct</button><button class="btn sm ghost" data-go="exams">Check the dates</button></div></div></section>` : '';

    return `<div class="page wide">
      <header class="today-head"><div><div class="eyebrow">${fmtDate(t)}</div><h1 class="h1">${greetingWord()}${name}</h1></div>
        <button class="icon-btn" data-go="settings" aria-label="Settings">${icon('settings')}</button></header>
      <div class="today-grid"><div>
        ${hero}
        <section style="margin-top:14px"><div class="say"><div class="bubble">${esc(line.text)}</div></div></section>
        ${upNext}${planList}${dateCheck}
      </div><div>
        ${stats}${tools}${well}${coming}
      </div></div></div>`;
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
