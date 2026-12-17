// Release an update by bumping APP_VERSION. The new version applies on the next launch.
const APP_VERSION = '1.0.1';
const CACHE = 'nightlog-' + APP_VERSION;

const CORE = [
  './', 'index.html', 'css/app.css',
  'js/app.js', 'js/wheel.js', 'js/economy.js', 'js/store.js', 'js/lexicon.js',
  'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];

self.addEventListener('install', (e) => {
  // No skipWaiting: the old version keeps running until the app is closed.
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    try {
      await cache.add('cases/index.json');
      const idx = await (await cache.match('cases/index.json')).json();
      for (const c of idx.cases) {
        if (/^[\w\-.]+\.json$/.test(c.file)) await cache.add('cases/' + c.file);
      }
    } catch (err) { /* cases are cached on first use instead */ }
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('nightlog-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && !url.pathname.includes('/tests/')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const shell = await cache.match('index.html');
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
