// Simple service worker for offline support
const CACHE = 'nogginbrains-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './questions.js',
  './leaderboard.js',
  './share-card.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './mascot-celebrate.png',
  './mascot-thinking.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const respClone = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, respClone));
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
