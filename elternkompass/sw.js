/* ELTERNKOMPASS · klickwinkel apps – Offline-Speicher (Service Worker), Version e39b60efb9
   Beim ersten Öffnen wird alles auf dem Gerät gespeichert; danach startet ELTERNKOMPASS ohne Internet.
   Neue Versionen werden im Hintergrund geladen und gelten ab dem nächsten Start. */
const CACHE = 'elternkompass-e39b60efb9';
const FILES = ["./","index.html","manifest.webmanifest","icons/icon-1024.png","icons/icon-152.png","icons/icon-167.png","icons/icon-180.png","icons/icon-192.png","icons/icon-32.png","icons/icon-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('elternkompass-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url); if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => { const hit = await c.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true }); if (hit) return hit;
    try { const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; } catch (err) { return (await c.match('index.html')) || Response.error(); } }));
});
