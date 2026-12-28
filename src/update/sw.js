// The service worker: the whole game on the device, one version at a time. Devices with an
// older game only ever receive this file, so it also has to bring those up to date.
import { cacheNames, clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, getCacheKeyForURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

const files = self.__WB_MANIFEST;
const denylist = self.__PAGES__;
const former = 'grove-former';

self.skipWaiting();
// Chrome sometimes misses that. A page that sees this version wait asks once more (page.js), and
// for pages from before 1.24.35 the version does so itself (below).
self.addEventListener('message', event => { if (event.data === 'start') self.skipWaiting(); });
clientsClaim();
precacheAndRoute(files);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist }));
// The dyslexia font stays on the device after its first use.
registerRoute(/\.woff2$/, new CacheFirst({ cacheName: 'dyslexia-fonts', plugins: [
  new ExpirationPlugin({ maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 365 }),
  new CacheableResponsePlugin({ statuses: [0, 200] }),
] }));
// A child who is still playing the former version can open its other places too.
registerRoute(({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/assets/'),
  async ({ request }) => await caches.match(request.url, { cacheName: former }) || fetch(request));

// Workbox fetches one file after another, which takes a phone so long that it is often
// put away before the end. Fetch six at once from the other end of the list. What is
// here already stays, so a stopped download goes on where it was. Workbox still decides
// whether the version is complete.
async function hurry() {
  const cache = await caches.open(cacheNames.precache), rest = files.slice();
  const fetchOne = async ({ url, revision }) => {
    const key = getCacheKeyForURL(url);
    if (await cache.match(key)) return;
    const response = await fetch(url, { cache: revision ? 'reload' : 'default', credentials: 'same-origin' });
    if (response.ok && !response.redirected) await cache.put(key, response);
  };
  const line = async () => { while (rest.length) await fetchOne(rest.pop()).catch(() => {}); };
  await Promise.all(Array.from({ length: 6 }, line));
}

async function keepFormer() {
  const cache = await caches.open(cacheNames.precache), wanted = new Set(files.map(({ url }) => getCacheKeyForURL(url)));
  const old = (await cache.keys()).filter(({ url }) => url.includes('/assets/') && !wanted.has(url));
  if (!old.length) return;
  await caches.delete(former);
  const kept = await caches.open(former);
  for (const request of old) await kept.put(request, await cache.match(request));
}

self.addEventListener('install', event => event.waitUntil(Promise.all([hurry(), keepFormer().catch(() => {})]).then(() => {
  for (const seconds of [4, 8]) setTimeout(() => self.skipWaiting(), seconds * 1000);
})));

// Games from before src/update/page.js never notice a new version. Reload those pages
// once. A page that looks after itself has left a mark and is not disturbed.
self.addEventListener('activate', event => event.waitUntil((async () => {
  if (await caches.match('pages', { cacheName: 'grove-update' })) return;
  await self.clients.claim();
  // Not awaited: the reload itself waits until this worker is active.
  for (const page of await self.clients.matchAll({ type: 'window' })) page.navigate(page.url).catch(() => {});
})()));
