// Service worker : met l'app en cache pour qu'elle marche sans connexion.
// Changez VERSION à chaque mise en ligne pour que les téléphones récupèrent la nouvelle version.
const VERSION = 'calepin-1.0.1';
const FICHIERS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/main.js',
  'js/model/store.js',
  'js/model/partie.js',
  'js/model/tarot.js',
  'js/model/belote.js',
  'js/model/yams.js',
  'js/view/ecrans.js',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-ext-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-ext-700-normal.woff2',
  'fonts/patrick-hand-latin-400-normal.woff2',
  'fonts/patrick-hand-latin-ext-400-normal.woff2',
  'icons/icone.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(c => c !== VERSION).map(c => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(reponse => reponse || fetch(event.request))
  );
});
