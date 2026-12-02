const CACHE_NAME = 'nexus-orion-shell-v14';
const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/lib/orionCore.js',
  '/lib/stateObserver.js',
  '/lib/nexusTelemetry.js',
  '/lib/voiceCore.js',
  '/modules/earthGlobe.js',
  '/modules/minePc.js',
  '/modules/accountsUi.js',
  '/modules/skills.js',
  '/modules/systemManager.js',
  '/modules/mapsView.js',
  '/modules/solarSystem.js',
  '/modules/mahoraga.js',
  '/modules/nexusExtras.js',
  '/modules/arvionPanel.js',
  '/modules/musicHub.js',
  '/modules/flockUi.js',
  '/vendor/topojson-client/topojson-client.min.js',
  '/vendor/world-atlas/land-50m.json',
  '/vendor/world-atlas/countries-110m.json',
  '/manifest.webmanifest',
  '/assets/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Network-first for app shell so browsers always receive latest UI updates immediately, with offline cache fallback
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && APP_SHELL.includes(url.pathname)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/index.html')))
  );
});
