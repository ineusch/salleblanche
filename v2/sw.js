/* Salle Blanche 2.4 : réseau d'abord, cache en secours. Ne touche qu'à ses propres caches. */
var PREFIX = 'sb2-', CACHE = PREFIX + '2.4.1';
var FILES = ['./', 'index.html', 'style.css', 'engine.js', 'ui.js', 'sound.js', 'icons.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.open(CACHE).then(function (c) { return c.match(req, { ignoreSearch: true }).then(function (r) { return r || c.match('index.html'); }); }); }));
});
