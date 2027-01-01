/* Uptimopolis : réseau d'abord, cache en secours. Ne touche qu'à ses propres caches. */
var PREFIX = 'salle-blanche-', CACHE = PREFIX + '0.28.0';
var FILES = ['./', 'index.html', 'boot.js', 'lang.js', 'engine.js', 'save.js', 'depart.js', 'pages.css', 'manifest.webmanifest', 'icons/logo-ligne-clair.svg', 'icons/logo-ligne-sombre.svg', 'icons/favicon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'beta/', 'confidentialite/', 'mentions-legales/'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.open(CACHE).then(function (c) { return c.match(req, { ignoreSearch: true }).then(function (r) { return r || c.match('index.html'); }); }); }));
});
