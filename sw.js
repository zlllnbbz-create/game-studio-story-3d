const CACHE_NAME = 'studio-dev-story-3d-v3';
const PROFILE_MIME = 'application/x-apple-aspen-config';

const FAST_SHELL = [
  './install.html',
  './game-studio-story-3d.mobileconfig',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png'
];

const APP_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './vendor/three-bundle.js',
  './assets/studio-models-bundle.js',
  './studio-data.js',
  './studio-3d.js',
  './studio-app.js',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(FAST_SHELL);
      cache.addAll(APP_ASSETS).catch(() => {});
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('.mobileconfig')) {
    event.respondWith(
      (async () => {
        const cleanPath = './' + (url.pathname.split('/').pop() || 'game-studio-story-3d.mobileconfig');
        const cached = await caches.match(cleanPath);
        const source = cached || await fetch(cleanPath, { cache: 'no-store' });
        const body = await source.arrayBuffer();
        const filename = url.pathname.split('/').pop() || 'game-studio-story-3d.mobileconfig';
        return new Response(body, {
          status: 200,
          headers: {
            'Content-Type': PROFILE_MIME,
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Cache-Control': 'no-store'
          }
        });
      })()
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const net = fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200 && resp.type === 'basic') {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
