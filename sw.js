// Release an update by bumping APP_VERSION. The app applies a new version
// the next time it shows the title screen (never in the middle of a page).
const APP_VERSION = '1.42.0';
const CACHE = 'nightlog-' + APP_VERSION;

const CORE = [
  './', 'index.html', 'css/app.css',
  'js/app.js', 'js/wheel.js', 'js/economy.js', 'js/store.js', 'js/lexicon.js', 'js/gloss.js', 'js/cosmetics.js', 'js/plate.js', 'js/letters.js', 'js/facts.js', 'js/kind.js', 'js/stamps.js', 'js/hunt.js', 'js/family.js', 'js/night.js', 'js/back.js', 'js/wheelhint.js', 'js/progress.js', 'js/notebook.js', 'data/facts.json', 'data/kind.json', 'data/also-words.txt',
  'manifest.webmanifest',
  'icons/icon.svg', 'icons/fox.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];

self.addEventListener('install', (e) => {
  // No automatic skipWaiting: the page asks for it when it is safe (title screen).
  // cache: 'reload' skips the browser's HTTP cache, so a new version never
  // stores old copies of the files.
  const fresh = (u) => new Request(u, { cache: 'reload' });
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(fresh));
    try {
      await cache.add(fresh('cases/index.json'));
      const idx = await (await cache.match('cases/index.json')).json();
      for (const c of idx.cases) {
        if (/^[\w\-.]+\.json$/.test(c.file)) await cache.add(fresh('cases/' + c.file));
        if (c.plate && /^[\w\-.]+\.json$/.test(c.plate)) await cache.add(fresh('cases/' + c.plate));
      }
    } catch (err) { /* cases are cached on first use instead */ }
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  if (e.data === 'version' && e.source) e.source.postMessage({ version: APP_VERSION });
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
