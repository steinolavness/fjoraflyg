// Fjøraflyg – service worker: precache, cache-first med nettverks-fallback, offline navigasjon.
const CACHE_VERSION = 'fjoraflyg-v2';
const PRECACHE = [
  './index.html', './manifest.webmanifest',
  './js/core.js', './js/ord.js', './js/etappar.js', './js/render.js', './js/store.js', './js/audio.js', './js/main.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith('fjoraflyg-') && n !== CACHE_VERSION).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Sida kan spørje kva versjon som er aktiv (fangar oppdateringar som skjedde før sida lytta)
self.addEventListener('message', (e) => { if (e.data === 'versjon' && e.source) e.source.postMessage({ versjon: CACHE_VERSION }); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    // caches.match med cacheName opprettar ikkje cachen på nytt (caches.open ville gjort det)
    const treff = await caches.match(req, { cacheName: CACHE_VERSION, ignoreSearch: true });
    if (treff) return treff;
    try { return await fetch(req); }
    catch (err) {
      if (req.mode === 'navigate') { const idx = await caches.match('./index.html', { cacheName: CACHE_VERSION }); if (idx) return idx; }
      throw err;
    }
  })());
});
