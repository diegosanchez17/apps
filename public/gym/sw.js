// Offline support: network first, cached copy when there is no signal (gyms are often basements).
const CACHE = 'gym-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Only complete, readable answers are kept: opaque ones (cross-site without CORS) weigh megabytes each
        // in the storage quota, and errors would replace a good copy.
        if (response.ok && response.type !== 'opaque') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached ?? Response.error())),
  );
});
