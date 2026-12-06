// Offline support and a fast start (travel often means little or no signal).
// - Built files under /assets/ have the content hash in their name, so a cached copy is always right: cache first.
// - The app's own pages and files open from the cache at once and are refreshed in the background; a new
//   version shows the next time the app is opened. Waiting for the network here delayed every launch.
// - Other sites (map tiles, photos): network first, cached copy when there is no signal.
const CACHE = 'viajes-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function store(request, response) {
  if (response.ok || response.type === 'opaque') {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.includes('/assets/')) {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request).then((r) => store(request, r))));
    return;
  }
  if (sameOrigin) {
    const fresh = fetch(request).then((r) => store(request, r));
    event.waitUntil(fresh.catch(() => undefined));
    event.respondWith(
      caches.match(request, { ignoreSearch: request.mode === 'navigate' })
        .then((cached) => cached ?? fresh)
        .catch(() => Response.error()),
    );
    return;
  }
  event.respondWith(
    fetch(request)
      .then((r) => store(request, r))
      .catch(() => caches.match(request).then((cached) => cached ?? Response.error())),
  );
});
