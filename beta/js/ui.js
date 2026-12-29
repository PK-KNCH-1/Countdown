/* Tardygrade — shell, router, shared components. */
'use strict';
const APP_V = '1';
const ICONS = {
  today: '<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z"/>',
  learn: '<path d="M4 5.5C6.5 4 9 4 12 6c3-2 5.5-2 8-.5V19c-2.5-1.5-5-1.5-8 .5-3-2-5.5-2-8-.5Z"/><path d="M12 6v13.5"/>',
  practice: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  progress: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', flame: '<path d="M12 21c4 0 6.5-2.6 6.5-6.3 0-3.5-2.3-5.6-3.6-8.2-.4 1.9-1.4 3-2.6 3.5.2-2.9-.9-5.6-3.3-7-.1 3.3-1.6 5.4-3 7.2-1 1.3-1.5 2.8-1.5 4.5C4.5 18.4 8 21 12 21Z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5Z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  share: '<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M5 12v7.5h14V12"/>', upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 16v4h16v-4"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  cards: '<rect x="3.5" y="6" width="13" height="14" rx="2"/><path d="M7.5 3.5h11a2 2 0 0 1 2 2V17"/>', paper: '<path d="M6 3h9l4 4v14H6Z"/><path d="M14.5 3v4.5H19M9 12h7M9 16h7"/>', timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/>',
  journal: '<path d="M6 3.5h11.5v17H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5Z"/><path d="M9 8h5.5M9 11.5h5.5"/>', moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/>', walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m10 21 2-6 3 3v3M8 12l2.5-4.5 4 1.5 2 3.5M12 15l-1-6"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>', users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.8c2 .6 3.4 2.4 4 5.2"/>', bolt: '<path d="M13 2.5 4.5 14H11l-1 7.5L19.5 10H13Z"/>',
  teach: '<path d="M3 9.5 12 5l9 4.5-9 4.5Z"/><path d="M7 11.5V16c1.5 1.4 3.2 2 5 2s3.5-.6 5-2v-4.5M21 9.5V15"/>', pen: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5Z"/><path d="M13.5 7l3.5 3.5"/>', sync: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 9M4 13a8 8 0 0 0 14.3 4.3L20 15"/><path d="M4 4.5V9h4.5M20 19.5V15h-4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>', calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', alert: '<path d="M12 3.5 2.5 20h19Z"/><path d="M12 10v4.5M12 17.5h.01"/>', link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
function ring(r, size = 52, color = 'var(--accent)', label) {
  const w = size > 60 ? 7 : 5, rad = (size - w) / 2, c = 2 * Math.PI * rad;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${rad}" stroke-width="${w}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${rad}" stroke-width="${w}" stroke="${color}" stroke-dasharray="${(c * clamp(r, 0, 1)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>${label != null ? `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central">${label}</text>` : ''}</svg>`;
}
const meter = (r, t = '') => `<div class="meter ${t}" aria-hidden="true"><i style="width:${pct(clamp(r, 0, 1))}%"></i></div>`;
const topbar = (title, back = 'back', right = '') => `<div class="topbar"><div class="inner" style="display:flex;align-items:center;gap:8px;width:100%"><button class="icon-btn" data-act="${back === 'close' ? 'close' : 'back'}" aria-label="${back === 'close' ? 'Close' : 'Back'}">${icon(back === 'close' ? 'x' : 'back')}</button><div class="t">${esc(title)}</div>${right}</div></div>`;
const dotOf = (s) => `<span class="dot" style="background:${subjColor(s)}"></span>`;

/* ---------- app ---------- */
const Screens = {};
const Actions = {};
const App = {
  route: [], session: null, ui: {},
  toast(msg, opt = {}) {
    let el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = `<span>${esc(msg)}</span>${opt.action ? `<button>${esc(opt.action)}</button>` : ''}`;
    if (opt.action) el.querySelector('button').onclick = () => { el.classList.remove('on'); opt.onAction(); };
    el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), opt.ms || 3200);
  },
  onRemoteChange() { rebuild(); this.render(); },
  go(path) { if (location.hash !== '#/' + path) location.hash = '#/' + path; else this.render(); },
  back(fallback) { if (history.length > 1 && this._moved) history.back(); else this.go(fallback || this.route[0] || 'today'); },
  parse() { const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); return h ? h.split('/') : ['today']; },
  render() {
    const r = this.parse();
    if (r[0].startsWith('k=') || r[0].startsWith('duel=')) return;
    this.route = r;
    const S = Screens[r[0]] || Screens.today;
    const focus = !!(S.focus && (typeof S.focus === 'function' ? S.focus(r) : true));
    document.body.classList.toggle('focus-mode', focus);
    $$('.nav-link').forEach((a) => a.setAttribute('aria-current', a.dataset.tab === (S.tab || r[0]) ? 'page' : 'false'));
    const main = $('#main');
    let html;
    try { html = S.render(r.slice(1)); } catch (e) { console.error(e); html = `<div class="page"><div class="card empty"><p class="h3">Something went wrong on this page.</p><p class="muted">${esc(e.message)}</p><button class="btn" data-go="today">Go to Today</button></div></div>`; }
    main.innerHTML = html;
    if (this._lastPath !== location.hash) { window.scrollTo(0, 0); this._lastPath = location.hash; }
    try { S.after && S.after(r.slice(1)); } catch (e) { console.error(e); }
    fillImages(main);
    requestAnimationFrame(() => { initBooks(main); initDecks(main); });
  },
  rerender() { const y = window.scrollY; this._lastPath = location.hash; this.render(); window.scrollTo(0, y); },
  sheet(html) {
    this.closeSheet();
    const el = document.createElement('div'); el.className = 'sheet-back'; el.id = 'sheet';
    el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    el.addEventListener('click', (e) => { if (e.target === el) this.closeSheet(); });
    document.body.appendChild(el);
  },
  closeSheet() { const s = $('#sheet'); if (s) s.remove(); },
  xp(n, taskId, el) {
    const before = level().i, goal = DAILY_GOAL(), was = dayXP(todayISO());
    addXP(n, taskId);
    const r = (el || document.body).getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'xp-pop'; p.textContent = `+${n}`;
    p.style.left = `${Math.min(window.innerWidth - 60, r.left + r.width / 2)}px`; p.style.top = `${Math.max(40, r.top)}px`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 1200);
    const now = dayXP(todayISO());
    if (level().i > before) this.toast(`New level: ${level().name}.`);
    else if (was < goal && now >= goal) this.toast(`Daily goal reached. ${streak() > 1 ? `${streak()} days in a row.` : 'Nice work.'}`);
  },
};
window.addEventListener('hashchange', () => { App._moved = true; App.render(); });
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); App.go(g.dataset.go); return; }
  const a = e.target.closest('[data-act]');
  if (a) {
    const fn = Actions[a.dataset.act];
    if (fn) { e.preventDefault(); fn(a.dataset, a, e); }
  }
});
Actions.back = () => App.back();
Actions.close = () => { App.session = null; App.back('practice'); };
Actions['sheet-close'] = () => App.closeSheet();

/* Fill pictures that come from the private packs (they live in this device's storage). */
async function fillImages(root) {
  for (const img of $$('img[data-pk]', root)) {
    const url = await Packs.img(img.dataset.pk);
    if (url) img.src = url;
    else { const box = img.closest('.qimg'); if (box) box.hidden = true; const fb = $('.pic-fallback', root); if (fb) fb.hidden = false; }
  }
}

/* Theme */
function applyTheme() {
  const t = LS.get('tg.theme', 'auto');
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* ---------- the book: long content turns sideways in pages, never a long scroll ---------- */
function book(inner, key = '', cls = '') {
  return `<div class="book ${cls}" data-key="${esc(key)}"><div class="book-flow">${inner}</div>
    <div class="book-nav" hidden><button class="icon-btn" data-act="book-turn" data-d="-1" aria-label="Previous page">${icon('back')}</button><span class="book-dots"></span><button class="icon-btn" data-act="book-turn" data-d="1" aria-label="Next page">${icon('chev')}</button></div></div>`;
}
App.bookPos = {};
function layoutBook(b) {
  const f = b.querySelector('.book-flow'), nav = b.querySelector('.book-nav');
  const wide = window.innerWidth >= 960;
  const rect = b.getBoundingClientRect();
  let bottom = window.innerHeight - (wide || document.body.classList.contains('focus-mode') ? 0 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tab-h')) || 64));
  const after = b.parentElement && [...b.parentElement.children].slice([...b.parentElement.children].indexOf(b) + 1).reduce((a, el) => a + (getComputedStyle(el).position === 'fixed' ? 0 : el.getBoundingClientRect().height + 8), 0);
  const h = Math.max(220, Math.floor(bottom - rect.top - 44 - (after || 0) - (wide ? 24 : 10)));
  f.style.height = `${h}px`;
  const w = f.clientWidth; const cols = Number(b.dataset.cols) || (w >= 1040 ? 3 : w >= 660 ? 2 : 1);
  f.style.columnCount = cols;
  const step = w + 32;
  const count = () => Math.max(1, Math.round((f.scrollWidth + 32) / step));
  const n = count();
  nav.hidden = n <= 1;
  const dots = nav.querySelector('.book-dots');
  const draw = () => {
    const i = Math.round(f.scrollLeft / step), N = count();
    dots.innerHTML = N <= 9 ? Array.from({ length: N }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('') : `${i + 1} / ${N}`;
    nav.querySelector('[data-d="-1"]').disabled = i <= 0; nav.querySelector('[data-d="1"]').disabled = i >= N - 1;
    if (b.dataset.key) App.bookPos[b.dataset.key] = i;
  };
  b._step = step; b._draw = draw;
  const start = b.dataset.key && App.bookPos[b.dataset.key] ? Math.min(App.bookPos[b.dataset.key], n - 1) : 0;
  f.scrollLeft = start * step;
  draw();
  let t; let touching = false;
  const snap = () => { const i = Math.round(f.scrollLeft / step); f.scrollTo({ left: i * step, behavior: 'smooth' }); };
  f.onscroll = () => { draw(); clearTimeout(t); t = setTimeout(() => { if (!touching) snap(); }, 110); };
  f.ontouchstart = () => { touching = true; }; f.ontouchend = () => { touching = false; clearTimeout(t); t = setTimeout(snap, 60); };
}
function initBooks(root) { $$('.book', root).forEach(layoutBook); }
Actions['book-turn'] = (d, el) => {
  const b = el.closest('.book'); const f = b.querySelector('.book-flow');
  const i = Math.round(f.scrollLeft / b._step) + Number(d.d);
  f.scrollTo({ left: Math.max(0, i) * b._step, behavior: 'smooth' });
};
let _rz; window.addEventListener('resize', () => { clearTimeout(_rz); _rz = setTimeout(() => initBooks(document), 150); });
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const b = $('.book'); if (!b || b.querySelector('.book-nav').hidden) return;
  Actions['book-turn']({ d: e.key === 'ArrowRight' ? 1 : -1 }, b.querySelector('.book-nav button'));
});

/* ---------- the deck: a few cards side by side, with tabs ---------- */
function deck(cards, key) {
  const cur = Math.min(App.ui['deck-' + key] || 0, cards.length - 1);
  return `<div class="deck" data-key="${key}"><div class="deck-tabs" role="tablist">${cards.map((c, i) => `<button role="tab" aria-pressed="${i === cur}" data-act="deck-tab" data-i="${i}">${c.tab}${c.n != null ? `<span class="n">${c.n}</span>` : ''}</button>`).join('')}</div>
    <div class="deck-track">${cards.map((c) => `<div class="deck-card">${c.html}</div>`).join('')}</div></div>`;
}
function initDecks(root) {
  for (const d of $$('.deck', root)) {
    const tr = d.querySelector('.deck-track'); const key = d.dataset.key; const tabs = $$('.deck-tabs button', d);
    const cur = App.ui['deck-' + key] || 0;
    if (cur) tr.scrollLeft = tr.children[cur] ? tr.children[cur].offsetLeft - tr.offsetLeft : 0;
    tr.onscroll = () => {
      const w = tr.children[0] ? tr.children[0].getBoundingClientRect().width + 12 : 1;
      const i = Math.round(tr.scrollLeft / w); App.ui['deck-' + key] = i;
      tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    };
  }
}
Actions['deck-tab'] = (dt, el) => {
  const d = el.closest('.deck'); const tr = d.querySelector('.deck-track'); const i = Number(dt.i);
  App.ui['deck-' + d.dataset.key] = i;
  tr.scrollTo({ left: tr.children[i].offsetLeft - tr.offsetLeft, behavior: 'smooth' });
  $$('.deck-tabs button', d).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
};

/* ---------- crafted progress marks ---------- */
/* Daily goal as an ensō, the brush circle: an open loop that the ink fills as points come in. */
function enso(r, size = 74) {
  const c = size / 2, rad = c - 7;
  const path = (rr, a0, a1) => { const p = (a) => [c + rr * Math.cos(a), c + rr * Math.sin(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${rr} ${rr} 0 1 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  const a0 = -Math.PI * 0.42, a1 = a0 + Math.PI * 1.86;
  const len = rad * Math.PI * 1.86, done = clamp(r, 0, 1);
  const off = (len * (1 - done)).toFixed(1);
  return `<svg class="enso${done >= 1 ? ' done' : ''}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <path class="base" d="${path(rad, a0, a1)}" stroke-width="6"/>
    <path class="ink" d="${path(rad, a0, a1)}" stroke-width="6.5" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${off}" filter="url(#brush)"/>
    <path class="ink thin" d="${path(rad - 2.6, a0 + .05, a1 - .1)}" stroke-width="1.6" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${off}" filter="url(#brush)"/></svg>`;
}
/* The week as seven seals: a stamped seal for every day you studied. */
function weekSeals(t) {
  const L = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return `<div class="seals">${Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)).map((d) => {
    const on = activeDay(d), rot = ((parseInt(d.slice(8), 10) * 37) % 11) - 5;
    return `<span class="seal${on ? ' on' : ''}${d === t ? ' today' : ''}" style="${on ? `transform:rotate(${rot}deg)` : ''}" title="${fmtDate(d)}">${L[new Date(d + 'T12:00').getDay()]}</span>`; }).join('')}</div>`;
}
/* Engraved line pictures for each habitat level. */
const HABITAT_ART = [
  '<ellipse cx="16" cy="21" rx="12" ry="4"/><ellipse cx="16" cy="21" rx="6" ry="1.8"/><path d="M16 6c2.5 3.4 4 5.6 4 7.6a4 4 0 0 1-8 0c0-2 1.5-4.2 4-7.6Z"/>',
  '<path d="M3 25h26"/><path d="M6 25c0-4 1.5-7 3-9M9 25c0-5 2-9 4-11M13 25c0-4 1-6 2-8M17 25c0-6 2-10 5-12M21 25c0-4 1.5-7 3-8M25 25c0-3 1-5 2-6"/><circle cx="22" cy="13" r="1"/><circle cx="13" cy="14" r="1"/>',
  '<path d="M3 12c3-2 5-2 8 0s5 2 8 0 5-2 10 0"/><path d="M3 17c3-2 5-2 8 0s5 2 8 0 5-2 10 0"/><ellipse cx="9" cy="25" rx="5" ry="2.6"/><ellipse cx="20" cy="25.5" rx="6" ry="2.2"/>',
  '<path d="M2 26 11 9l5 7 4-5 10 15Z"/><path d="M11 9l-2 6 3 1M20 11l1 4"/><path d="M8 26l3-5 3 5"/>',
  '<path d="M3 8c3-2 5-2 8 0s5 2 8 0 5-2 10 0"/><circle cx="10" cy="16" r="1.6"/><circle cx="14" cy="21" r="1"/><circle cx="21" cy="15" r="2.2"/><path d="M3 27c4-3 8-3 13-1s9 1 13-1"/>',
  '<path d="M4 27 12 13h8l8 14Z"/><path d="M12 13c1 2 3 2 4 0s3-2 4 0"/><path d="M14 8c0-2 2-3 2-5M18 9c0-2 2-2 2-4"/>',
  '<circle cx="16" cy="16" r="7"/><ellipse cx="16" cy="16" rx="14" ry="4.5" transform="rotate(-18 16 16)"/><circle cx="5" cy="6" r=".8"/><circle cx="27" cy="7" r="1"/><circle cx="25" cy="27" r=".8"/>',
];
const habitatIcon = (i) => `<span class="hb-ic"><svg viewBox="0 0 32 32" aria-hidden="true">${HABITAT_ART[i] || HABITAT_ART[0]}</svg></span>`;
function habitatHTML(lv) {
  const r = lv.next ? (lv.x - lv.from) / (lv.next - lv.from) : 1;
  return `<button class="habitat" data-act="levels" aria-label="Levels">${habitatIcon(lv.i)}<span class="hb-t"><span class="hb-n">${esc(lv.name)}<span class="num">${lv.next ? `${(lv.next - lv.x).toLocaleString()} to ${esc(lv.nextName)}` : 'Top level'}</span></span><span class="ticks"><i style="width:${pct(r)}%"></i></span></span></button>`;
}
Actions.levels = () => {
  const lv = level();
  App.sheet(`<div style="display:flex;align-items:center;gap:12px">${grady('proud', 56)}<div><div class="h2">${esc(lv.name)}</div><p class="lede" style="margin-top:2px;font-size:14.5px">${esc(lv.line)}</p></div></div>
    <p class="muted" style="font-size:14px;margin:12px 0 0">Points come from lessons, cards and questions. ${lv.x.toLocaleString()} so far.</p>
    <div class="ladder">${LEVELS.map(([n, at, line], i) => `<div class="lv habitat${i > lv.i ? ' off' : ''}${i === lv.i ? ' cur' : ''}">${habitatIcon(i)}<span class="hb-t"><span class="hb-n">${esc(n)}<span class="num">${at.toLocaleString()} points</span></span><span class="muted" style="font-size:12.5px">${esc(line)}</span></span></div>`).join('')}</div>
    <button class="btn block" style="margin-top:14px" data-act="sheet-close">Close</button>`);
};
