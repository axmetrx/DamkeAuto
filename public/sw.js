/* Damke Auto — Service Worker
 * Навигация: network-first (свежий index.html, офлайн — из кэша).
 * Статика своего домена: stale-while-revalidate.
 * Сторонние запросы (WhatsApp, Instagram, TikTok, API) не трогаем.
 */
const VERSION = 'damke-v22';
const STATIC_CACHE = `${VERSION}-static`;
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192-c.png',
  './icons/icon-512-c.png',
  './icons/apple-touch-icon-c.png',
  './icons/favicon-64-c.png',
  './icons/favicon-64-d.png',
  './icons/icon-192-d.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
