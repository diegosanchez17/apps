// Offline support and a fast start.
// - Built files under /assets/ have the content hash in their name: cache first.
// - The app's page and files open from the cache at once and are refreshed in the background.
// - Covers from the catalogue: cache first, up to a limit; a cover does not change under the same address.
// - Everything else (searches) always goes to the network and is never stored here.
const CACHE = 'biblioteca-v1';
const COVERS = 'biblioteca-covers-v1';
const MAX_COVERS = 600;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function store(request, response) {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

async function cover(request) {
  const cache = await caches.open(COVERS);
  const cached = await cache.match(request.url);
  if (cached) return cached;
  // Asked with CORS: an opaque answer would take several MB of the storage quota each.
  const response = await fetch(request.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => fetch(request));
  if (response.ok) {
    await cache.put(request.url, response.clone());
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_COVERS)).map((key) => cache.delete(key)));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'covers.openlibrary.org') {
    event.respondWith(cover(request).catch(() => Response.error()));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/')) {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request).then((r) => store(request, r))));
    return;
  }
  const fresh = fetch(request).then((r) => store(request, r));
  event.waitUntil(fresh.catch(() => undefined));
  event.respondWith(
    caches.match(request, { ignoreSearch: request.mode === 'navigate' })
      .then((cached) => cached ?? fresh)
      .catch(() => Response.error()),
  );
});
