const STATIC_CACHE = 'ethiroli-static-v4';
const RUNTIME_CACHE = 'ethiroli-runtime-v4';

const PRECACHE_URLS = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.pathname.startsWith('/api/')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  const shouldCacheStatic =
    url.origin === self.location.origin &&
    ['script', 'style', 'image', 'font', 'video'].includes(request.destination);

  if (!shouldCacheStatic) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        // Range/partial responses (video streaming) cannot be stored by Cache.
        if (!response || response.status !== 200) return response;

        const responseClone = response.clone();
        caches.open(RUNTIME_CACHE)
          .then((cache) => cache.put(request, responseClone))
          .catch(() => {});
        return response;
      });
    })
  );
});
