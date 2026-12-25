/* La bêta est terminée : ce service worker efface son cache et se retire. Celui de la racine prend le relais. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sb3-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.registration.unregister(); }));
});
