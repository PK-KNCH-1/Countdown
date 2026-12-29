/* Grady, the water bear (a tardigrade). Real tardigrades survive almost anything by curling into a
   dry "tun" and coming back to life with water. Grady does the same: miss a few days and Grady
   curls up; one study session brings Grady back. Drawn in code, so it stays sharp at every size. */
'use strict';
function grady(mood = 'calm', size = 96, opt = {}) {
  const tun = mood === 'tun';
  const cls = `grady g-${mood}${opt.still ? ' still' : ''}`;
  const eyes = {
    calm: '<g class="g-eyes"><circle cx="40" cy="45" r="3.6"/><circle cx="60" cy="45" r="3.6"/><circle class="g-shine" cx="41.3" cy="43.6" r="1.1"/><circle class="g-shine" cx="61.3" cy="43.6" r="1.1"/></g>',
    happy: '<g class="g-eyes"><path class="g-line" d="M35.8 46.5q4.2-5.2 8.4 0"/><path class="g-line" d="M55.8 46.5q4.2-5.2 8.4 0"/></g>',
    proud: '<g class="g-eyes"><path class="g-line" d="M35.8 46.5q4.2-5.2 8.4 0"/><path class="g-line" d="M55.8 46.5q4.2-5.2 8.4 0"/></g>',
    sad: '<g class="g-eyes"><circle cx="40" cy="47" r="3.2"/><circle cx="60" cy="47" r="3.2"/><path class="g-line" d="M34 39.5l9-2.6"/><path class="g-line" d="M66 39.5l-9-2.6"/></g>',
    wow: '<g class="g-eyes"><circle cx="40" cy="44.5" r="4.4"/><circle cx="60" cy="44.5" r="4.4"/><circle class="g-shine" cx="41.6" cy="42.8" r="1.4"/><circle class="g-shine" cx="61.6" cy="42.8" r="1.4"/></g>',
    think: '<g class="g-eyes"><circle cx="40" cy="45" r="3.4"/><path class="g-line" d="M56 45.5h8"/><path class="g-line" d="M55 38.5l9 1.5"/></g>',
    focus: '<g class="g-eyes"><circle cx="40" cy="46" r="3.2"/><circle cx="60" cy="46" r="3.2"/><path class="g-line" d="M34.5 40.5l9 .8"/><path class="g-line" d="M65.5 40.5l-9 .8"/></g>',
    sleepy: '<g class="g-eyes"><path class="g-line" d="M36 46.5q4 2.6 8 0"/><path class="g-line" d="M56 46.5q4 2.6 8 0"/></g>',
  }[tun ? 'sleepy' : mood] || '';
  const mouth = {
    happy: '<path class="g-line" d="M46.6 61.4q3.4 2.6 6.8 0"/>',
    proud: '<path class="g-line" d="M46.6 61.4q3.4 2.6 6.8 0"/>',
    sad: '<path class="g-line" d="M46.8 62.6q3.2-2 6.4 0"/>',
    wow: '<ellipse class="g-mouth" cx="50" cy="61" rx="2.6" ry="3"/>',
  }[mood] || '<ellipse class="g-mouth" cx="50" cy="60.6" rx="2.3" ry="1.7"/>';
  const extra = mood === 'focus' ? '<path class="g-band" d="M17.5 31.5Q50 19 82.5 31.5"/>'
    : mood === 'proud' ? '<g class="g-spark"><path d="M86 16l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><path d="M14 22l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"/></g>'
    : (mood === 'sleepy' || tun) ? '<g class="g-z"><path d="M78 14h7l-7 8h7"/><path d="M88 6h5l-5 6h5"/></g>' : '';
  if (tun) {
    return `<svg class="${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="Grady curled up asleep">
      <ellipse class="g-shadow" cx="50" cy="88" rx="30" ry="4"/>
      <g class="g-body-g"><path class="g-body" d="M50 34c22 0 34 12 34 27s-12 25-34 25-34-10-34-25 12-27 34-27z"/>
      <path class="g-seg" d="M22 55q28-8 56 0"/><path class="g-seg" d="M19 68q31-6 62 0"/>
      <g transform="translate(0 16)">${eyes}<ellipse class="g-cheek" cx="31" cy="54" rx="4" ry="2.3"/><ellipse class="g-cheek" cx="69" cy="54" rx="4" ry="2.3"/></g></g>${extra}</svg>`;
  }
  return `<svg class="${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="Grady the water bear">
    <ellipse class="g-shadow" cx="50" cy="93" rx="27" ry="3.6"/>
    <g class="g-legs">
      <ellipse class="g-leg l1" cx="9.5" cy="48" rx="6.2" ry="8.2"/><ellipse class="g-leg r1" cx="90.5" cy="48" rx="6.2" ry="8.2"/>
      <ellipse class="g-leg l2" cx="13" cy="69" rx="6.4" ry="8"/><ellipse class="g-leg r2" cx="87" cy="69" rx="6.4" ry="8"/>
      <g class="g-foot f1"><ellipse class="g-leg" cx="36" cy="86.5" rx="7.4" ry="6.4"/><path class="g-claw" d="M31.5 91.5v2.6M36 92.4v2.6M40.5 91.5v2.6"/></g>
      <g class="g-foot f2"><ellipse class="g-leg" cx="64" cy="86.5" rx="7.4" ry="6.4"/><path class="g-claw" d="M59.5 91.5v2.6M64 92.4v2.6M68.5 91.5v2.6"/></g>
    </g>
    <g class="g-body-g">
      <path class="g-body" d="M50 13c26 0 40 16 40 38 0 23-14 36-40 36S10 74 10 51c0-22 14-38 40-38z"/>
      <path class="g-seg" d="M15.5 37q34.5-10 69 0"/><path class="g-seg" d="M12.5 58q37.5-8 75 0"/><path class="g-seg" d="M16 76q34-6 68 0"/>
      <ellipse class="g-cheek" cx="30" cy="55" rx="4.4" ry="2.5"/><ellipse class="g-cheek" cx="70" cy="55" rx="4.4" ry="2.5"/>
      <ellipse class="g-snout" cx="50" cy="58.5" rx="8" ry="6.3"/>
      ${mouth}${eyes}
    </g>${extra}</svg>`;
}

/* What Grady says. Lines are chosen from the situation, never at random from a long list. */
function gradyLine(ctx) {
  const h = new Date().getHours();
  const late = h < 5 || h >= 23;
  if (ctx.away >= 2) return { mood: 'tun', text: `Grady curled up into a tun while you were away. One short session brings Grady back.` };
  if (ctx.examToday) return { mood: 'focus', text: `${ctx.examToday} today. You have done the work. Read every question twice.` };
  if (ctx.examTomorrow) return { mood: 'think', text: `${ctx.examTomorrow} is tomorrow. Light revision tonight, then sleep.` };
  if (ctx.goalDone) return { mood: 'proud', text: ctx.streak > 1 ? `Daily goal done. That makes ${ctx.streak} days in a row.` : 'Daily goal done. Anything more today is a bonus.' };
  if (ctx.xpToday > 0) return { mood: 'happy', text: `Good start. ${ctx.goalLeft} more points reaches today's goal.` };
  if (late) return { mood: 'sleepy', text: 'It is late. Sleep helps memory more than one more hour. A quick recall round, then rest.' };
  if (h < 12) return { mood: 'calm', text: ctx.firstTask ? `Morning. ${ctx.firstTask} is the best place to start.` : 'Morning. Pick one small thing and begin.' };
  if (h < 18) return { mood: 'calm', text: ctx.firstTask ? `${ctx.firstTask} is waiting. Twenty minutes is enough.` : 'One focused block now makes tonight easier.' };
  if (h < 21) return { mood: 'calm', text: 'An evening session counts just as much. Start with the warm-up.' };
  return { mood: 'calm', text: 'A late session still counts. Keep it short, then sleep.' };
}
