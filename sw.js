// Spelersevaluatie service worker: werkt offline na het eerste bezoek.
// HTML-pagina's, handleiding en manifest: eerst netwerk, zonder browsercache (altijd de nieuwste versie als er internet is), anders uit de cache.
const CACHE = 'spelersevaluatie-2026-12-26b';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'handleiding.pdf', 'handleiding.html', 'handleiding-1.webp', 'handleiding-2.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.endsWith('.zip')) return;
  if (req.mode === 'navigate' || req.url.endsWith('.pdf') || req.url.endsWith('.webmanifest')) {
    const page = /\/handleiding\.html$/.test(new URL(req.url).pathname);
    const key = req.mode === 'navigate' ? (page ? 'handleiding.html' : 'index.html') : req;
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res;
    }).catch(() => caches.match(key).then(r => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
