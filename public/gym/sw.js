// Offline support that does not keep you waiting in a basement gym with one bar of signal:
// - The page itself: the network if it answers within NAV_TIMEOUT_MS, else the saved copy; the network
//   answer still lands in the cache for next time.
// - Built files (assets/*-<hash>.*) never change under the same name: the saved copy, no network at all.
// - Anything else (icons, mascots, fonts): the saved copy at once, refreshed in the background.
const CACHE = 'gym-v1';
const NAV_TIMEOUT_MS = 2500;
const HASHED = /\/assets\/[^/]+-[\w-]{8,}\.\w+$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// Fetches and keeps a copy. Only complete, readable answers are kept: opaque ones (cross-site without CORS)
// weigh megabytes each in the storage quota, and errors would replace a good copy.
function fromNetwork(request) {
  return fetch(request).then((response) => {
    if (response.ok && response.type !== 'opaque') {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
    }
    return response;
  });
}

async function page(event) {
  const network = fromNetwork(event.request);
  // The cache write must finish even when the saved copy answered first.
  event.waitUntil(network.catch(() => {}));
  const cached = await caches.match(event.request);
  if (!cached) return network.catch(() => Response.error());
  const slow = new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS));
  return Promise.race([network.catch(() => cached), slow]);
}

async function file(event) {
  const cached = await caches.match(event.request);
  if (!cached) return fromNetwork(event.request).catch(() => Response.error());
  if (!HASHED.test(new URL(event.request.url).pathname)) event.waitUntil(fromNetwork(event.request).catch(() => {}));
  return cached;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(event.request.mode === 'navigate' ? page(event) : file(event));
});
