/* Packs setup, exam eve, teaching Grady, duels, focus and breaks, progress and settings. */
'use strict';

/* ---------- past-paper packs ---------- */
const PACK_SUBJ = ['chem', 'phys', 'bio', 'maths', 'econ', 'ict'];
Screens.packs = {
  tab: 'practice',
  render() {
    const busy = App.ui.packBusy;
    return `<div class="page">${topbar('Past papers')}
      <div class="card" style="display:flex;gap:16px;align-items:center">${grady(busy ? 'think' : 'wow', 72)}<div><div class="h2">Your past papers, inside the app</div><p class="lede" style="font-size:14.5px">Real questions from 2021 to 2026 with mark schemes and examiner notes. They stay private on this device, because Cambridge papers cannot be put on a public website.</p></div></div>
      <section class="section"><label class="dropzone" id="drop">${icon('upload')}<div class="h3" style="margin-top:8px">${busy ? esc(busy) : 'Choose your pack files'}</div><div class="muted" style="font-size:14px;margin-top:4px">${busy ? 'Keep this page open.' : 'Select all the files ending in .cdpk at once. They are in the Countdown project files.'}</div>
        <input type="file" accept=".cdpk,application/octet-stream" multiple hidden data-packs></label>
        <div class="pk-status">${PACK_SUBJ.map((s) => { const m = Packs.meta[s]; const ok = Packs.complete(s);
          return `<span class="${ok ? 'ok' : ''}">${ok ? icon('check', 'sm') : dotOf(s)} ${esc(SHORT[s])}${m && !ok ? ` · ${m.parts.length} of ${m.of}` : ''}</span>`; }).join('')}</div></section>
      <section class="section"><div class="card flat"><div class="h3">How to get them onto this device</div>
        <ol class="prose" style="font-size:15px;margin:8px 0 0;padding-left:20px"><li>Open the Countdown project in Claude on this phone, tablet or laptop and find the files named countdown-0620-chem-1of5.cdpk and so on.</li><li>Download them. On iPhone or iPad they go to the Files app, in Downloads.</li><li>Tap the box above and select all of them at once.</li></ol>
        <p class="muted" style="font-size:13.5px;margin:10px 0 0">About 420 MB in total. You can add one subject at a time. English and Tamil papers are not split into questions yet.</p></div></section>
      ${Object.keys(Packs.meta).length ? `<section class="section"><div class="section-head"><h2 class="h3">On this device</h2></div><div class="list">${Object.entries(Packs.meta).map(([s, m]) => `<div class="row">${dotOf(s)}<div class="grow"><div class="t1">${esc(SUBJ[s] ? SUBJ[s].name : s)}</div><div class="t2">${m.n.toLocaleString()} questions · pictures ${m.parts.length} of ${m.of}${m.clean < 3 ? ' · add again for the cleaner text' : ''}</div></div><button class="btn sm ghost" data-act="pack-remove" data-s="${s}">Remove</button></div>`).join('')}</div></section>` : ''}
    </div>`;
  },
  after() {
    const dz = $('#drop'); if (!dz) return;
    ['dragenter', 'dragover'].forEach((n) => dz.addEventListener(n, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((n) => dz.addEventListener(n, () => dz.classList.remove('over')));
    dz.addEventListener('drop', (e) => { e.preventDefault(); addPacks([...e.dataTransfer.files]); });
  },
};
async function addPacks(files) {
  if (!files.length) return;
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  let i = 0;
  const r = await Packs.add(files, (name) => { i++; App.ui.packBusy = `Adding ${i} of ${files.length}: ${name}`; App.rerender(); });
  App.ui.packBusy = null; Model.invalidate(); App.rerender();
  App.toast(r.msgs.length ? r.msgs[0] : `Added ${plural(r.done, 'file')}. The questions are ready.`, { ms: 4500 });
}
document.addEventListener('change', (e) => { if (e.target.matches('[data-packs]')) addPacks([...e.target.files]); });
Actions['pack-remove'] = async (d) => { if (!confirm(`Remove the ${SHORT[d.s]} past papers from this device? Your marks stay.`)) return; await Packs.remove(d.s); App.rerender(); };

/* ---------- exam eve: the ten topics worth the most marks in the next paper ---------- */
Screens.eve = {
  tab: 'practice',
  render() {
    const up = upcomingExams(); const e = up.find((x) => DATA.map[x.s]);
    if (!e) return `<div class="page">${topbar('Exam eve')}<div class="card empty">${grady('proud', 80)}<p class="h3">No papers left</p></div></div>`;
    const d = DATA.map[e.s]; const comp = paperOf(e.s, e.p);
    const marks = {};
    for (const [code, secs] of Object.entries(d.papers)) { const c = codeParts(code); if (!c || c.n !== comp.n) continue; for (const [sec, mk] of Object.entries(secs)) marks[sec] = (marks[sec] || 0) + mk; }
    const top = Object.entries(marks).filter(([sec]) => d.secs[sec]).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const tot = Object.values(marks).reduce((a, b) => a + b, 0) || 1;
    const share = top.reduce((a, [, m]) => a + m, 0) / tot;
    const days = daysBetween(todayISO(), e.date);
    return `<div class="page">${topbar('Exam eve')}
      <div class="card" style="display:flex;gap:16px;align-items:center">${grady('focus', 70)}<div><div class="eyebrow">${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}</div><div class="h2">${esc(SUBJ[e.s].name)} · ${esc(e.title)}</div><p class="lede" style="font-size:14.5px">These ten topics carried ${pct(share)}% of the marks in this paper from 2021 to 2026. Skim each one, then sleep.</p></div></div>
      <div class="list" style="margin-top:14px">${top.map(([sec, m], i) => { const S = Model.sec(e.s, sec); return `<a class="row" href="#/learn/${e.s}/${sec}"><span class="badge num">${i + 1}</span><div class="grow"><div class="t1">${esc(d.secs[sec].n)}</div><div class="t2">${pct(m / tot)}% of marks · ${S.known ? `${pct(S.ready)}% ready` : 'not tried'}</div></div><span class="dot" style="background:var(--${tone(S.ready, S.known) === 'none' ? 'line-2' : tone(S.ready, S.known)})"></span></a>`; }).join('')}</div>
      <div class="card flat" style="margin-top:14px"><div class="h3">The night before</div><ul class="prose" style="font-size:15px;margin:8px 0 0"><li>Pack pens, pencil, ruler, calculator and your admission slip tonight.</li><li>Light review only. New topics now mostly add worry.</li><li>Sleep at least eight hours. Memory needs it.</li></ul></div></div>`;
  },
};

/* ---------- teach Grady ---------- */
Screens.teach = {
  tab: 'learn',
  render([s, sec]) {
    if (!s) { const w = Model.next(studySubjects(), 1)[0]; if (w) { s = w.s; sec = w.sec; } }
    const x = DATA.map[s] && DATA.map[s].secs[sec]; if (!x) return `<div class="page">${topbar('Teach Grady')}</div>`;
    if (!DATA.notes[s]) { Loader.need('notes', s).then(() => App.rerender()); return `<div class="page">${topbar('Teach Grady')}</div>`; }
    const T = App.ui.teach && App.ui.teach.key === `${s}/${sec}` ? App.ui.teach : (App.ui.teach = { key: `${s}/${sec}` });
    const ref = stripHTML((DATA.notes[s] || {})[sec] || '') + ' ' + x.p.map((p) => p[2]).join(' ');
    if (T.result) {
      const r = T.result; const mood = r.score >= 0.6 ? 'proud' : r.score >= 0.35 ? 'happy' : 'think';
      return `<div class="page">${topbar('Teach Grady')}<div class="center">${grady(mood, 110)}<h1 class="h2" style="margin-top:8px">${r.score >= 0.6 ? 'Grady understood that.' : r.score >= 0.35 ? 'Grady got some of it.' : 'Grady is still confused.'}</h1>
        <p class="lede">You used ${r.words.filter((w) => w.hit).length} of the ${r.words.length} key ideas Grady was listening for.</p></div>
        <div class="card" style="margin-top:16px"><div class="h3">Key ideas</div><div class="kw">${r.words.map((w) => `<span class="${w.hit ? 'hit' : ''}">${esc(w.w)}</span>`).join('')}</div><p class="muted" style="font-size:13.5px;margin:10px 0 0">Green ones you explained. Grey ones are worth adding next time.</p></div>
        <div class="grid2" style="margin-top:14px"><a class="btn ghost" href="#/learn/${s}/${sec}">Open the lesson</a><button class="btn" data-act="teach-again">Teach again</button></div></div>`;
    }
    const kws = keywords(ref).slice(0, 12);
    return `<div class="page">${topbar('Teach Grady')}
      <div class="say" style="margin-bottom:16px">${grady('think', 72)}<div class="bubble left">I have never heard of <b>${esc(x.n)}</b>. Can you explain it to me like I am new to ${esc(SHORT[s])}?</div></div>
      <textarea class="answer" id="teach-text" style="min-height:180px" placeholder="Explain it in your own words. Aim for four or five sentences.">${esc(T.text || '')}</textarea>
      <div class="btn-row" style="margin-top:12px"><button class="btn" style="flex:1" data-act="teach-check" data-s="${s}" data-sec="${sec}">Teach Grady</button>${'webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? `<button class="btn ghost" data-act="teach-say">${icon('mic', 'sm')} Say it</button>` : ''}</div>
      <p class="muted" style="font-size:13.5px;margin-top:12px">Grady checks your explanation for the ${kws.length} key ideas in your notes and syllabus. It is a quick check, not a teacher's mark.</p></div>`;
  },
};
Actions['teach-check'] = (d, el) => {
  const text = $('#teach-text').value.trim(); if (text.length < 20) { App.toast('Write a little more first.'); return; }
  const x = DATA.map[d.s].secs[d.sec]; const ref = stripHTML(DATA.notes[d.s][d.sec] || '') + ' ' + x.p.map((p) => p[2]).join(' ');
  const r = keywordCheck(keywords(ref).slice(0, 12).map((k) => k.w).join(' '), text);
  App.ui.teach.result = r; App.ui.teach.text = text;
  setRec(`tc/${d.s}/${d.sec}`, { score: Math.round(r.score * 100) / 100, d: todayISO() }); commit();
  App.xp(10 + Math.round(r.score * 10), null, el); App.rerender();
};
Actions['teach-again'] = () => { App.ui.teach.result = null; App.rerender(); };
Actions['teach-say'] = () => listen((t) => { const ta = $('#teach-text'); ta.value = (ta.value ? ta.value + ' ' : '') + t; App.ui.teach.text = ta.value; });

/* ---------- duel: a friend answers the same questions; only question ids travel in the link ---------- */
Screens.duel = {
  tab: 'practice',
  render() {
    const subs = studySubjects().filter((s) => Packs.all(s).some((q) => q.live));
    return `<div class="page">${topbar('Challenge a friend')}
      <div class="card" style="display:flex;gap:16px;align-items:center">${grady('happy', 70)}<div><div class="h2">Same ten questions, best score wins</div><p class="lede" style="font-size:14.5px">You play first. Then send the link. Your friend needs the app and the same past papers on their device.</p></div></div>
      ${subs.length ? `<div class="list" style="margin-top:14px">${subs.map((s) => `<button class="row" data-act="duel-new" data-s="${s}">${dotOf(s)}<div class="grow"><div class="t1">${esc(SUBJ[s].name)}</div><div class="t2">Ten multiple-choice questions</div></div>${icon('chev', 'chev')}</button>`).join('')}</div>`
        : `<div class="card tint" style="margin-top:14px"><div class="h3">Add past papers first</div><button class="btn sm" style="margin-top:10px" data-go="packs">Set up past papers</button></div>`}</div>`;
  },
};
Actions['duel-new'] = (d) => { const qs = shuffle(Packs.all(d.s).filter((q) => q.live)).slice(0, 10); newSession(`Challenge: ${SHORT[d.s]}`, qs.map((q) => ({ t: 'past', id: q.id })), { kind: 'duel', duel: { s: d.s, mine: true } }); };
Actions['duel-from'] = () => { const S = App.session; const items = S.items.filter((x) => x.t === 'past' && Packs.get(x.id) && Packs.get(x.id).live); if (!items.length) { App.toast('Only multiple-choice past-paper questions can be shared.'); return; } shareDuel(items.map((x) => x.id), S.right, items.length); };
function duelLink(ids, score, n) { const p = { q: ids, sc: score, n, nm: cfg().nick || '' }; return `${location.href.split('#')[0]}#duel=${btoa(unescape(encodeURIComponent(JSON.stringify(p))))}`; }
async function shareDuel(ids, score, n) {
  const url = duelLink(ids, score, n); const text = `I got ${score} of ${n} on these exam questions. Can you beat me?`;
  try { if (navigator.share) { await navigator.share({ title: 'Tardygrade challenge', text, url }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); App.toast('Challenge link copied. Paste it to your friend.'); } catch (e) { prompt('Copy this link:', url); }
}
function duelResultHTML(S) {
  if (S.duel.mine) return `<div class="card tint" style="margin-top:18px"><div class="h3">Now send it</div><p class="lede" style="font-size:14.5px">Your friend gets the same ten questions and sees your score at the end.</p><button class="btn block" style="margin-top:10px" data-act="duel-share">${icon('share', 'sm')} Send the challenge</button></div>`;
  const them = S.duel.sc, me = S.right; const who = S.duel.nm || 'Your friend';
  return `<div class="card ${me > them ? 'tint' : ''}" style="margin-top:18px"><div class="h3">${me > them ? 'You win.' : me === them ? 'A draw.' : `${esc(who)} wins this one.`}</div><p class="lede" style="font-size:14.5px">You ${me} · ${esc(who)} ${them}, out of ${S.duel.n}.</p><button class="btn sm" style="margin-top:10px" data-act="duel-share">Send your score back</button></div>`;
}
Actions['duel-share'] = () => { const S = App.session; shareDuel(S.items.map((x) => x.id), S.right, S.items.length); };
async function openDuel(hash) {
  try {
    const p = JSON.parse(decodeURIComponent(escape(atob(hash.slice(5)))));
    await Packs.ready;
    const ids = (p.q || []).filter((id) => Packs.get(id));
    history.replaceState(null, '', location.pathname + location.search + '#/today');
    if (!ids.length) { App.render(); App.toast('This challenge needs past papers you have not added yet.', { ms: 5000 }); return; }
    App.render();
    newSession('Challenge', ids.map((id) => ({ t: 'past', id })), { kind: 'duel', duel: { sc: p.sc, n: p.n, nm: p.nm } });
  } catch (e) { App.toast('That challenge link is broken.'); }
}

/* ---------- focus block ---------- */
Screens.focus = {
  tab: 'today', focus: true,
  render() {
    const F = App.focusT;
    if (!F) return `<div class="page">${topbar('Focus block', 'back')}<div class="center" style="padding-top:20px">${grady('focus', 130)}<h1 class="h1" style="margin-top:10px">Phone down, one task</h1><p class="lede">Grady naps while you work. Leave this page and Grady wakes up grumpy, and the block counts the time you were away.</p></div>
      <div class="grid2" style="margin-top:22px;grid-template-columns:repeat(3,1fr)">${[15, 25, 45].map((m) => `<button class="btn ${m === 25 ? '' : 'ghost'}" data-act="focus-go" data-m="${m}">${m} min</button>`).join('')}</div></div>`;
    const left = F.end - Date.now();
    if (left <= 0) return `<div class="page"><div class="center" style="padding-top:40px">${grady('proud', 130)}<h1 class="h1" style="margin-top:10px">Block done</h1><p class="lede">${F.m} focused minutes${F.away ? `, with ${plural(F.away, 'break')} away from the page` : ', without leaving once'}. Time to move.</p>
      <div class="stack" style="margin-top:22px"><button class="btn block" data-act="focus-done" data-to="break/walk">Take a two-minute walk</button><button class="btn block ghost" data-act="focus-done" data-to="today">Back to Today</button></div></div></div>`;
    return `<div class="page"><div class="center" style="padding-top:28px">${grady(F.grumpy ? 'sad' : 'sleepy', 140)}<div class="big-timer" id="fx-clock" style="margin-top:14px">${fmtClock(left)}</div>
      <p class="lede">${F.grumpy ? 'You left the page and woke Grady. Back to it.' : 'Grady is napping. Keep going.'}</p>
      <button class="btn ghost" style="margin-top:22px" data-act="focus-stop">Stop early</button></div></div>`;
  },
  after() { const F = App.focusT; if (!F || F.end <= Date.now()) return; clearInterval(F.tick); F.tick = setInterval(() => { const el = $('#fx-clock'); if (!el) return; const l = F.end - Date.now(); if (l <= 0) { clearInterval(F.tick); App.xp(F.m, null); App.rerender(); } else el.textContent = fmtClock(l); }, 1000); },
};
document.addEventListener('visibilitychange', () => { const F = App.focusT; if (!F || F.end <= Date.now()) return; if (document.visibilityState === 'hidden') { F.away++; F.grumpy = true; } else if (App.route[0] === 'focus') App.rerender(); });
Actions['focus-go'] = (d) => { App.focusT = { m: Number(d.m), end: Date.now() + Number(d.m) * 60000, away: 0, grumpy: false }; App.rerender(); };
Actions['focus-stop'] = () => { clearInterval(App.focusT.tick); App.focusT = null; App.go('today'); };
Actions['focus-done'] = (d) => { App.focusT = null; App.go(d.to); };

/* ---------- breaks and the garden ---------- */
function gardenSVG(n) {
  const plants = Array.from({ length: Math.min(n, 40) }, (_, i) => { const x = 14 + (i * 37) % 332, h = 14 + (hash(i) % 16), c = ['#E7A2B0', '#F2C14E', '#9DB7F5', '#F29E6B', '#C3A6E8'][i % 5];
    return `<g transform="translate(${x} ${96 - (i % 3) * 6})"><path d="M0 0v-${h}" stroke="#4E8B6A" stroke-width="2"/><path d="M0 -${h * 0.5} q-6 -3 -7 -8 q6 1 7 6" fill="#6FAF8A"/><circle cy="-${h}" r="4.5" fill="${c}"/><circle cy="-${h}" r="1.6" fill="#FFF3C4"/></g>`; }).join('');
  return `<svg class="garden" viewBox="0 0 360 130" role="img" aria-label="Grady's garden with ${plural(n, 'flower')}"><rect x="0" y="104" width="360" height="26" rx="6" fill="#CFE6C8"/><path d="M0 112 Q180 104 360 112" stroke="#B4D6AA" stroke-width="5" fill="none"/>${Array.from({ length: 18 }, (_, i) => `<path d="M${10 + i * 20} 106 l-3 -9 M${10 + i * 20} 106 l3 -11 M${10 + i * 20} 106 l0 -7" stroke="#8DBF84" stroke-width="1.6" stroke-linecap="round"/>`).join('')}${plants}</svg>`;
}
Screens.break = {
  tab: 'today', focus: true,
  render([kind]) {
    const B = App.brk && App.brk.kind === kind ? App.brk : null;
    const walk = kind !== 'breathe';
    if (B && B.done) return `<div class="page"><div class="center" style="padding-top:30px">${grady('proud', 110)}<h1 class="h1" style="margin-top:8px">${walk ? 'A new flower in the garden' : 'Calmer now'}</h1><p class="lede">${walk ? `Grady's garden has ${plural(gardenCount(), 'flower')}. Moving between study blocks helps you focus for the next one.` : 'Slow breathing lowers stress before a hard topic or an exam.'}</p></div>
      <div class="card" style="margin-top:18px">${gardenSVG(gardenCount())}</div><button class="btn block" style="margin-top:18px" data-act="brk-close">Back to studying</button></div>`;
    const dur = walk ? 120 : 60;
    const left = B ? Math.max(0, B.end - Date.now()) : dur * 1000;
    return `<div class="page">${topbar(walk ? 'Two-minute walk' : 'One calm minute', 'back')}
      ${walk ? `<div class="card" style="overflow:hidden;padding:12px"><div style="position:relative;height:150px"><div style="position:absolute;inset:auto 0 0 0">${gardenSVG(gardenCount())}</div><div class="walker" style="position:absolute;bottom:22px;left:0">${grady('happy', 64)}</div></div></div>
        <p class="lede center" style="margin-top:14px">Stand up and walk around while Grady walks the garden. Stretch your arms, look out of a window.</p>`
        : `<div class="orb" aria-hidden="true"></div><p class="lede center" id="br-cue">Breathe in for four as the circle grows, hold, then out for six.</p>`}
      <div class="center"><div class="big-timer" id="br-clock" style="font-size:44px;margin-top:10px">${fmtClock(left)}</div>
      ${B ? '' : `<button class="btn" style="margin-top:14px" data-act="brk-go" data-k="${kind}" data-s="${dur}">Start</button>`}</div></div>`;
  },
  after([kind]) { const B = App.brk; if (!B || B.done || B.kind !== kind) return; clearInterval(B.tick); B.tick = setInterval(() => { const el = $('#br-clock'); if (!el) return clearInterval(B.tick); const l = B.end - Date.now(); if (l <= 0) { clearInterval(B.tick); B.done = true; const h = state.hab[todayISO()] || {}; setHabit(kind === 'breathe' ? 'breathe' : 'move', (h[kind === 'breathe' ? 'breathe' : 'move'] || 0) + 1); App.xp(5, null); App.rerender(); } else el.textContent = fmtClock(l); }, 500); },
};
Actions['brk-go'] = (d) => { App.brk = { kind: d.k, end: Date.now() + Number(d.s) * 1000 }; App.rerender(); };
Actions['brk-close'] = () => { App.brk = null; App.go('today'); };

/* ---------- progress ---------- */
Screens.progress = {
  tab: 'progress',
  render() {
    const t = todayISO(); const subs = studySubjects();
    const days = Array.from({ length: 84 }, (_, i) => addDays(t, i - 83));
    const lv = level();
    const libDone = Object.values(state.lib).filter((r) => r && r.done).length;
    const xms = Object.entries(state.xm).sort((a, b) => (b[1].d || '').localeCompare(a[1].d || '')).slice(0, 5);
    return `<div class="page"><header class="page-head"><div><h1 class="h1">Progress</h1><p class="lede">How ready you are, and how you got here.</p></div></header>
      <div class="stats"><div class="stat"><div class="v num">${streak()}</div><div class="l">day streak</div></div><div class="stat"><div class="v num">${lv.x.toLocaleString()}</div><div class="l">points · ${esc(lv.name)}</div></div><div class="stat"><div class="v num">${libDone}</div><div class="l">papers done</div></div></div>
      <section class="section"><div class="section-head"><h2 class="h3">Readiness by subject</h2></div><div class="list">${subs.map((s) => { const R = Model.subject(s); const e = nextExamOf(s);
        return `<a class="row" href="#/learn/${s}">${dotOf(s)}<div class="grow"><div class="t1">${esc(SUBJ[s].name)}</div><div class="t2">${R.seen} of ${R.total} sections tried${e ? ` · next paper ${fmtDate(e.date)}` : ''}</div></div><div style="width:84px">${meter(R.ready, tone(R.ready, R.seen > 0))}</div><span class="num" style="width:40px;text-align:right;font-weight:600">${pct(R.ready)}%</span></a>`; }).join('')}</div>
        <p class="muted" style="font-size:13px;margin:8px 2px 0">Readiness comes from your answers, recall cards, papers and how sure you said you feel, weighted by each topic's share of the marks.</p></section>
      <section class="section"><div class="section-head"><h2 class="h3">Last 12 weeks</h2><span class="eyebrow">${days.filter(activeDay).length} active days</span></div><div class="card"><div class="heat">${days.map((d) => { const x = dayXP(d); return `<i class="${x >= 60 ? 'l3' : x >= 25 ? 'l2' : x >= 10 ? 'l1' : ''}${d === t ? ' today' : ''}" title="${fmtDate(d)}: ${x} points"></i>`; }).join('')}</div></div></section>
      ${xms.length ? `<section class="section"><div class="section-head"><h2 class="h3">Timed papers</h2></div><div class="list">${xms.map(([code, x]) => `<div class="row"><div class="grow"><div class="t1">${esc(SHORT[subjOfCode(code)] || '')} · ${esc(codeLabel(code))}</div><div class="t2">${x.d ? fmtDate(x.d) : ''} · ${x.used} of ${x.min} min</div></div><span class="badge ${tone(x.got / x.max)}">${x.got}/${x.max}</span></div>`).join('')}</div></section>` : ''}
      <section class="section"><div class="list">
        <a class="row" href="#/papers">${icon('paper')}<div class="grow"><div class="t1">Past papers done</div><div class="t2">Tick off whole papers you did on paper</div></div>${icon('chev', 'chev')}</a>
        <a class="row" href="#/exams">${icon('calendar')}<div class="grow"><div class="t1">Exam timetable</div><div class="t2">${upcomingExams().length} papers to go</div></div>${icon('chev', 'chev')}</a>
        <a class="row" href="#/garden">${icon('walk')}<div class="grow"><div class="t1">Grady's garden</div><div class="t2">${plural(gardenCount(), 'flower')} from your breaks</div></div>${icon('chev', 'chev')}</a>
      </div></section></div>`;
  },
};
Screens.garden = { tab: 'progress', render() { return `<div class="page">${topbar("Grady's garden")}<div class="card">${gardenSVG(gardenCount())}</div><p class="lede">Every walk or calm minute plants a flower. ${plural(gardenCount(), 'flower')} so far.</p><div class="grid2" style="margin-top:14px"><button class="btn" data-go="break/walk">Take a walk</button><button class="btn ghost" data-go="break/breathe">Calm minute</button></div></div>`; } };

/* Past papers done (the old Paper Library records p/<s>_<p>_<y>_<ser>_<v>) */
Screens.papers = {
  tab: 'progress',
  render([s0]) {
    const s = s0 || App.ui.papS || 'chem'; App.ui.papS = s;
    const S = SUBJ[s]; const rows = [];
    const years = YEARS.concat(EXTRA_YEARS[s] || []);
    for (const p of S.papers) {
      let done = 0, tot = 0; const cells = [];
      for (const y of years) for (const ser of ['ON', 'MJ', 'FM']) for (const v of ((PP_AVAILABILITY[s] || {})[ser] || {})[p.id] || []) {
        const key = `${s}_${p.id}_${y}_${ser}_${v}`; const r = state.lib[key]; tot++; if (r && r.done) done++;
        cells.push({ key, y, ser, v, r });
      }
      rows.push({ p, done, tot, cells });
    }
    const open = App.ui.papOpen;
    return `<div class="page">${topbar('Past papers done')}
      <div class="pill-row">${ORDER.map((x) => `<button class="pill" aria-pressed="${x === s}" data-go="papers/${x}">${dotOf(x)}${esc(SHORT[x])}</button>`).join('')}</div>
      ${rows.map(({ p, done, tot, cells }) => `<div class="card" style="margin-top:14px"><button style="display:flex;width:100%;align-items:center;gap:12px;text-align:left" data-act="pap-open" data-p="${p.id}"><div style="flex:1"><div class="h3">Paper ${p.n} · ${esc(p.name)}</div><div class="muted" style="font-size:13.5px">${done} of ${tot} done</div></div><div style="width:80px">${meter(done / Math.max(1, tot))}</div>${icon(open === p.id ? 'chev' : 'chev', 'chev')}</button>
        ${open === p.id ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:14px">${cells.map((c) => `<button class="btn sm ${c.r && c.r.done ? '' : 'ghost'}" style="height:auto;padding:8px 6px;flex-direction:column;gap:0;white-space:normal" data-act="pap-tick" data-k="${c.key}"><span style="font-size:13px">${({ ON: 'O/N', MJ: 'M/J', FM: 'F/M' })[c.ser]} ${c.y}</span><span style="font-size:11.5px;opacity:.8">v${c.v}${c.r && c.r.score != null ? ` · ${c.r.score}%` : ''}</span></button>`).join('')}</div>` : ''}</div>`).join('')}</div>`;
  },
};
Actions['pap-open'] = (d) => { App.ui.papOpen = App.ui.papOpen === d.p ? null : d.p; App.rerender(); };
Actions['pap-tick'] = (d) => {
  const r = state.lib[d.k];
  if (r && r.done) { setRec(`p/${d.k}`, null); commit(); App.rerender(); App.toast('Unticked.', { action: 'Undo', onAction: () => { setRec(`p/${d.k}`, r); commit(); App.rerender(); } }); return; }
  const sc = prompt('Done. Your score in percent (leave empty if you did not mark it):', '');
  if (sc === null) return;
  const n = sc.trim() === '' ? null : clamp(Math.round(Number(sc)), 0, 100);
  setRec(`p/${d.k}`, { done: true, score: Number.isFinite(n) ? n : null, date: todayISO(), markedAt: Date.now() }); commit(); App.xp(15, null); App.rerender();
};

/* Exam timetable with editable dates */
Screens.exams = {
  tab: 'progress',
  render() {
    const t = todayISO();
    return `<div class="page">${topbar('Exam timetable')}<p class="lede" style="margin:0 0 14px">Cambridge IGCSE, Feb/March 2027, Zone 4. If your school moves a paper, tap its date to change it. Your plan follows.</p>
      <div class="list">${examList().map((e) => { const d = daysBetween(t, e.date); return `<div class="row${e.date < t ? ' done' : ''}">${dotOf(e.s)}<div class="grow"><div class="t1">${esc(SHORT[e.s])} · ${esc(e.title)}</div><div class="t2">${e.code || ''}${e.time ? ` · ${esc(e.time)}` : ''}${e.moved ? ' · changed by you' : ''}</div></div>
        <label class="badge${d >= 0 && d <= 7 ? ' mid' : ''}" style="position:relative;cursor:pointer">${fmtDate(e.date)}<input type="date" value="${e.date}" data-exdate="${e.s}/${e.p}" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div>`; }).join('')}</div>
      <button class="btn block" style="margin-top:16px" data-act="dates-ok">These dates are right</button></div>`;
  },
};
document.addEventListener('change', (e) => { if (e.target.matches('[data-exdate]')) { const k = e.target.dataset.exdate; const orig = EXAMS.find((x) => `${x.s}/${x.p}` === k); setRec(`ex/${k}`, e.target.value === orig.date ? null : { date: e.target.value }); commit(); App.rerender(); App.toast('Date saved. Your plan has been updated.'); } });

/* ---------- settings ---------- */
Screens.settings = {
  tab: 'today',
  render() {
    const theme = LS.get('tg.theme', 'auto');
    const st = { local: 'Only on this device', syncing: 'Syncing…', ok: 'Synced', offline: 'Offline, will sync later', error: Sync.message || 'Sync problem' }[Sync.status];
    return `<div class="page">${topbar('Settings')}
      <section><div class="section-head"><h2 class="h3">You</h2></div><div class="card"><label class="field-l" for="nick" style="margin-top:0">What should Tardygrade call you?</label><input class="field" id="nick" value="${esc(cfg().nick || '')}" placeholder="Your first name" data-cfg="nick">
        <label class="field-l" for="goal">Daily goal</label><select class="field" id="goal" data-cfg="goal">${[30, 60, 90, 120].map((g) => `<option value="${g}" ${DAILY_GOAL() === g ? 'selected' : ''}>${g} points, about ${Math.round(g * 0.75)} minutes</option>`).join('')}</select>
        <div class="kv" style="margin-top:14px;align-items:center"><div><div style="font-weight:550">Core topics first</div><div class="muted" style="font-size:13.5px">Put Core sections ahead of Extended-only ones</div></div><button class="switch" role="switch" aria-checked="${cfg().core !== false}" data-act="core"></button></div></div></section>
      <section class="section"><div class="section-head"><h2 class="h3">Sync between devices</h2></div><div class="card"><div class="kv"><span>Status</span><span class="${Sync.status === 'error' ? '' : 'muted'}">${esc(st)}</span></div>
        ${Sync.key ? `<div class="btn-row" style="margin-top:10px"><button class="btn sm" data-act="sync-now">${icon('sync', 'sm')} Sync now</button><button class="btn sm ghost" data-act="sync-copy">${icon('link', 'sm')} Copy private link</button><button class="btn sm ghost" data-act="sync-off">Disconnect</button></div><p class="muted" style="font-size:13px;margin:10px 0 0">Open your private link on another device to see the same progress there. Keep it to yourself.</p>`
          : `<label class="field-l">Paste your private link</label><div class="btn-row"><input class="field" id="synclink" placeholder="https://…#k=…" style="flex:1;min-width:200px"><button class="btn sm" data-act="sync-join">Connect</button></div><p class="muted" style="font-size:13px;margin:10px 0 0">The same private link you used in Countdown. Your progress carries over.</p>`}</div></section>
      <section class="section"><div class="section-head"><h2 class="h3">Past papers</h2></div><a class="card flat" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit" href="#/packs">${icon('paper')}<div style="flex:1"><div style="font-weight:550">${Object.keys(Packs.meta).length ? `${Object.keys(Packs.meta).length} subjects on this device` : 'Not added yet'}</div><div class="muted" style="font-size:13.5px">Add or remove question packs</div></div>${icon('chev', 'chev')}</a></section>
      <section class="section"><div class="section-head"><h2 class="h3">Appearance</h2></div><div class="seg">${['auto', 'light', 'dark'].map((t) => `<button aria-pressed="${theme === t}" data-act="theme" data-t="${t}">${t === 'auto' ? 'Match device' : t === 'light' ? 'Light' : 'Dark'}</button>`).join('')}</div></section>
      <section class="section"><div class="section-head"><h2 class="h3">Backup</h2></div><div class="btn-row"><button class="btn sm ghost" data-act="export">Download a backup</button><label class="btn sm ghost">Restore from backup<input type="file" accept=".json" hidden data-restore></label></div></section>
      <section class="section"><div class="card flat" style="display:flex;gap:14px;align-items:center">${grady('calm', 56, { still: true })}<div><div style="font-weight:600">Tardygrade</div><div class="muted" style="font-size:13.5px">From tardy to top grade. Grady is a tardigrade, the tiny animal that survives almost anything and comes back to life with a drop of water.</div></div></div></section></div>`;
  },
};
document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.cfg; if (k) setCfg({ [k]: k === 'goal' ? Number(e.target.value) : e.target.value.trim().slice(0, 30) }); });
Actions.core = () => { setCfg({ core: cfg().core === false }); App.rerender(); };
Actions.theme = (d) => { LS.set('tg.theme', d.t); applyTheme(); App.rerender(); };
Actions['sync-now'] = async () => { await Sync.syncNow({ full: true }); rebuild(); App.rerender(); App.toast(Sync.status === 'ok' ? 'Synced.' : Sync.message || 'Could not sync.'); };
Actions['sync-copy'] = async () => { try { await navigator.clipboard.writeText(Sync.link()); App.toast('Private link copied.'); } catch (e) { prompt('Your private link:', Sync.link()); } };
Actions['sync-off'] = () => { if (confirm('Disconnect this device? Your progress stays here, but stops syncing.')) { Sync.disconnect(); App.rerender(); } };
Actions['sync-join'] = async () => { const v = $('#synclink').value; const m = String(v).match(/[#&?]k=([A-Za-z0-9_-]{20,})/) || String(v).trim().match(/^([A-Za-z0-9_-]{20,})$/); if (!m) { App.toast('That does not look like a private link.'); return; } await joinSync(m[1]); };
async function joinSync(key) { try { await Sync.connect(key); rebuild(); App.render(); App.toast('Connected. Your progress is here.'); } catch (e) { App.toast(/unknown_vault/.test(e.message) ? 'That private link is not recognised.' : 'Could not reach the sync server. Try again.'); } }
Actions.export = () => { const blob = new Blob([JSON.stringify({ app: 'tardygrade', v: 1, at: new Date().toISOString(), rec: Object.fromEntries(Object.entries(Store.rec).filter(([, r]) => r && r.v !== null).map(([k, r]) => [k, r.v])) })], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tardygrade-backup-${todayISO()}.json`; a.click(); };
document.addEventListener('change', async (e) => {
  if (!e.target.matches('[data-restore]') || !e.target.files[0]) return;
  try { const j = JSON.parse(await e.target.files[0].text()); const rec = j.rec || j.records || j; let n = 0; for (const [k, v] of Object.entries(rec)) if (typeof k === 'string' && k.includes('/') && setRec(k, v)) n++; commit(); App.rerender(); App.toast(`Restored ${plural(n, 'record')}.`); } catch (er) { App.toast('That file is not a backup.'); }
});
