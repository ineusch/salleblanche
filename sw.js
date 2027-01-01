/* Uptimopolis : réseau d'abord, cache en secours. Ne touche qu'à ses propres caches. */
var PREFIX = 'salle-blanche-', CACHE = PREFIX + '0.27.1';
var FILES = ['./', 'index.html', 'style.css', 'boot.js', 'lang.js', 'en.js', 'engine.js', 'scene.js', 'save.js', 'fonts/rubik.woff2', 'ui.js', 'pages.css', 'confidentialite/', 'mentions-legales/', 'sound.js', 'icons.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/logo.svg', 'icons/logo-ligne-clair.svg', 'icons/logo-ligne-sombre.svg', 'icons/favicon.svg', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'beta/', 'beta/go.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET' || new URL(req.url).pathname.indexOf('/v2/') === 0) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.open(CACHE).then(function (c) { return c.match(req, { ignoreSearch: true }).then(function (r) { return r || c.match('index.html'); }); }); }));
});
