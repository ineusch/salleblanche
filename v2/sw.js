/* La version 2.4 est retirée : ce service worker efface son cache et se retire. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sb2-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.registration.unregister(); }));
});
