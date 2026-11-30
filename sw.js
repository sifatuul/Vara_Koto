const CACHE_NAME = 'vara-koto-pro-v1';
const ASSETS = [
  './',
  './index.html',
  './logo.png',
  './manifest.json',
  './css/styles.css',
  './js/utils/sanitize.js',
  './js/utils/currency.js',
  './js/utils/share.js',
  './js/engine/rounding.js',
  './js/engine/splitModes.js',
  './js/engine/extras.js',
  './js/engine/settle.js',
  './js/engine/calculator.js',
  './js/i18n/en.js',
  './js/i18n/bn.js',
  './js/scenarios/templates.js',
  './js/store/storage.js',
  './js/store/state.js',
  './js/ui/home.js',
  './js/ui/invoice.js',
  './js/ui/workspace.js',
  './js/ui/modals.js',
  './js/ui/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).catch(() => cached))
  );
});
