// Offline support that does not keep you waiting in a basement gym with one bar of signal:
// - The page itself: the network if it answers within NAV_TIMEOUT_MS, else the saved copy; the network
//   answer still lands in the cache for next time.
// - Built files (assets/*-<hash>.*) never change under the same name: the saved copy, no network at all.
// - The app's other files (icons, mascots, fonts) and the exercise photos: the saved copy at once, refreshed in the
//   background.
// - Everything else, the account in Supabase above all, never goes through here: an old copy of it would put a
//   workout under way back to how it was, and it would stay on the phone for whoever signs in next.
const CACHE = 'gym-v1';
const NAV_TIMEOUT_MS = 2500;
const HASHED = /\/assets\/[^/]+-[\w-]{8,}\.\w+$/;
const PHOTOS = 'https://raw.githubusercontent.com';

const isKept = (url) => [self.location.origin, PHOTOS].includes(new URL(url).origin);

// Earlier versions kept every answer, the account's too.
async function dropStrangers() {
  const cache = await caches.open(CACHE);
  const requests = await cache.keys();
  await Promise.all(requests.filter((request) => !isKept(request.url)).map((request) => cache.delete(request)));
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(Promise.all([self.clients.claim(), dropStrangers().catch(() => {})])));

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
  if (event.request.method !== 'GET' || !isKept(event.request.url)) return;
  event.respondWith(event.request.mode === 'navigate' ? page(event) : file(event));
});
