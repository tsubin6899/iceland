const CACHE_NAME = 'iceland-trip-v72-payment-checks';
const APP_SHELL = [
  './assets/payment-state.js',
  './assets/payment-state.js?v=72',
  './assets/parking.css',
  './assets/parking.css?v=72',
  './assets/images/parking-reference-20261124.jpg',
  './assets/web-images/market-0210-bfe6a4ff59.jpg',
  './assets/web-images/market-0203-0401f7c770.jpg',
  './assets/web-images/market-0206-07-8d80aa2625.jpg',
  './assets/web-images/market-0209-69dcc35038.jpg',
  './assets/web-images/market-0204-2ce33bcb37.jpg',
  './assets/web-images/market-0205-afbde529fa.jpg',
  './assets/web-images/market-0211-8274972013.jpg',
  './assets/travel-guides.js?v=72',
  './assets/travel-guides.js',
  './assets/travel-guides.css?v=72',
  './assets/travel-guides.css',
  './',
  './index.html',
  './assets/styles.css',
  './assets/app.js',
  './assets/app.js?v=72',
  './assets/styles.css?v=72',
  './assets/images/kef-airport-flow.svg',
  './assets/icons/iceland-flag-192.png',
  './assets/icons/iceland-flag-512.png',
  './assets/icons/iceland-flag.svg',
  './manifest.webmanifest',
  './expense-app/index.html',
  './expense-app/styles.css',
  './expense-app/app.js',
  './expense-app/firebase-config.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin &&
      (event.request.mode === 'navigate' || url.pathname.includes('/expense-app/') || url.pathname.endsWith('/assets/app.js'))) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
      }
      return response;
    }).catch(() => caches.match(event.request)));
    return;
  }
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match('./index.html')))
  );
});
