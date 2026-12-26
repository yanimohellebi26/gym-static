const CACHE_NAME = 'serie-pwa-v21';
const POSE_CACHE = 'serie-pose-v1-mp01014';
const IMAGE_CACHE = 'serie-images-v3';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './domain.js',
  './dashboard.js',
  './pose-coach.js',
  './pose-analysis.js',
  './rep-counter.js',
  './manifest.webmanifest',
  './manifest.en.webmanifest',
  './privacy.html',
  './privacy.js',
  './i18n.js',
  './data/exercises.json',
  './data/exercises-en.json',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/fonts/archivo.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== IMAGE_CACHE && key !== POSE_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept API routes or Supabase requests
  if (url.pathname.startsWith('/api/') || url.hostname.includes('supabase.co') || url.hostname.includes('googleapis.com')) {
    return;
  }

  // Load the large local model lazily, then allow analysis offline. Failed model
  // requests must stay failures, never become an image placeholder.
  if (url.origin === self.location.origin && (url.pathname.includes('/models/') || url.pathname.includes('/vendor/mediapipe/'))) {
    event.respondWith(caches.open(POSE_CACHE).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    }));
    return;
  }

  // Cache-first for exercise images (local & Free Exercise DB GitHub raw) and fonts
  if (
    url.pathname.startsWith('/assets/') ||
    (url.hostname === 'raw.githubusercontent.com' && url.pathname.includes('/free-exercise-db/'))
  ) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return caches.match('./assets/favicon.svg');
        }
      })
    );
    return;
  }

  // Same-origin app shell & catalog: Network-first with offline cache fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./index.html');
          throw new Error('Offline');
        })
    );
  }
});
