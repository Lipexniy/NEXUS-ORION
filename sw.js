const CACHE_NAME = 'nexus-orion-no-private-cache-v3';
self.addEventListener('install', (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
// Private app pages and API responses must always be checked by the server; never serve cached authenticated content.
self.addEventListener('fetch', () => {});
