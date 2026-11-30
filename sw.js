/* Offline cache. Only used when the app is served over http(s), e.g. GitHub Pages. */
const CACHE = 'varakoto-v2';
const ASSETS = [
  './', 'index.html', 'logo.png', 'manifest.webmanifest', 'css/style.css',
  'js/i18n.js', 'js/engine.js', 'js/store.js', 'js/ui.js', 'js/scenarios.js', 'js/export.js', 'js/editor.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
