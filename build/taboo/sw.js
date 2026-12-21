// Offline support for the Taboo app. Bump VERSION when files change.
var VERSION = 'taboo-v1';
var FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'fonts/GoogleSans-Regular.woff2', 'fonts/GoogleSans-Medium.woff2', 'fonts/GoogleSans-Bold.woff2',
  'fonts/InterUI-Regular.woff2', 'fonts/InterUI-Medium.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url = new URL(req.url);
  // Only handle this app's own files; Claude API calls always go to the network.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.indexOf('/taboo/') !== 0) return;
  if (req.mode === 'navigate' || /\/taboo\/(index\.html)?$/.test(url.pathname)) {
    // The page: try the network first so updates show up, fall back to the saved copy offline.
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put('index.html', copy); });
      return res;
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }
  // Fonts and icons: use the saved copy.
  e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req); }));
});
