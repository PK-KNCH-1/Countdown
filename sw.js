/* Countdown service worker: keeps the app usable offline.
   App files: network first, falling back to the saved copy.
   Fonts: saved copy first. Sync calls are never cached. */
const VERSION = 'countdown-v27';
// Caches are shared by everything on the same website, so name them after this copy's folder
// and only ever clear this copy's old ones (and the unscoped names used before v8).
const SCOPE = new URL(self.registration.scope).pathname;
const CACHE = `${SCOPE}|${VERSION}`;
const SHELL = ['./', 'index.html', 'style.css?v=27', 'glass.css?v=27', 'katex/katex.min.css?v=27', 'data.js?v=27', 'sync.js?v=27', 'quiz.js?v=27', 'qn-phys.js?v=27', 'qn-chem.js?v=27', 'qn-bio.js?v=27', 'qn-maths.js?v=27', 'qn-econ.js?v=27', 'qn-ict.js?v=27', 'study.js?v=27', 'tutor.js?v=27', 'tutor2.js?v=27', 'study/chem.js?v=27', 'study/phys.js?v=27', 'study/bio.js?v=27', 'study/maths.js?v=27', 'study/econ.js?v=27', 'study/ict.js?v=27', 'study/eng.js?v=27', 'study/tamil.js?v=27', 'app.js?v=27', 'config.js?v=27', 'manifest.webmanifest', 'icons/icon-192.png', 'katex/fonts/KaTeX_Main-Regular.woff2', 'katex/fonts/KaTeX_Math-Italic.woff2', 'katex/fonts/KaTeX_Main-Bold.woff2', 'katex/fonts/KaTeX_Size1-Regular.woff2', 'katex/fonts/KaTeX_Size2-Regular.woff2', 'katex/fonts/KaTeX_AMS-Regular.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && (k.startsWith(`${SCOPE}|`) || /^countdown-v\d+$/.test(k))).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(
      caches.open(CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { c.put(req, res.clone()); return res; })))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || caches.match('index.html')))
  );
});
