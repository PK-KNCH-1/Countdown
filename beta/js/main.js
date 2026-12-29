/* Start-up: load records, connect sync, open the first screen. */
'use strict';
(async function boot() {
  applyTheme();
  Store.load();
  Sync.init();
  rebuild();
  Sync.onChange(() => { if (App.route[0] === 'settings') App.rerender(); });
  const h = location.hash;
  if (/[#&?]k=([A-Za-z0-9_-]{20,})/.test(h)) {
    const key = h.match(/k=([A-Za-z0-9_-]{20,})/)[1];
    history.replaceState(null, '', location.pathname + location.search + '#/today');
    await joinSync(key);
  } else if (Sync.enabled()) { Sync.syncNow().then(() => { rebuild(); App.rerender(); }); Sync.startPolling(); }
  await Packs.ready;
  if (h.startsWith('#duel=')) { openDuel(h.slice(1)); }
  else App.render();
  const refresh = () => { if (['practice', 'packs', 'today', 'learn'].includes(App.route[0]) && !$('input:focus, textarea:focus')) App.rerender(); };
  setTimeout(() => Packs.autoload(refresh), 1500);
  Sync.onChange(() => { if (Sync.status === 'ok' && !Packs.auto.busy && Packs.auto.available !== false) Packs.autoload(refresh); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
