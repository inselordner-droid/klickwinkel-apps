/* 3D WELTENBAUER · klickwinkel apps – Offline-Speicher. Wird von tools/build.mjs erzeugt, Version __V__.
   Grundprogramm und Vorlagen liegen sofort auf dem Gerät, weitere Modelle beim ersten Benutzen. */
const CACHE = 'weltenbauer-__V__', MODELS = 'weltenbauer-modelle';
const FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('weltenbauer-') && k !== CACHE && k !== MODELS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url); if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', location.href).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true }); if (hit) return hit;
    const m = url.pathname.includes('/assets/') ? await caches.open(MODELS) : c, old = await m.match(req, { ignoreSearch: true }); if (old) return old;
    const res = await fetch(req); if (res.ok && res.status === 200) m.put(req, res.clone()); return res;
  })());
});
