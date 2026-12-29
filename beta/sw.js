/* Offline shell for Tardygrade. Data files are cached as they are used. Past-paper packs live in IndexedDB, not here. */
const V = 'tardygrade-1';
const SHELL = ['./', 'index.html', 'app.css?v=1', 'manifest.webmanifest', 'data/exams.js', 'js/config.js', 'js/sync.js', 'js/core.js?v=1', 'js/packs.js?v=1', 'js/mascot.js?v=1', 'js/ui.js?v=1', 'js/today.js?v=1', 'js/learn.js?v=1', 'js/practice.js?v=1', 'js/more.js?v=1', 'js/main.js?v=1', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
