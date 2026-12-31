/* Pont entre le jeu et iOS. Chargé seulement dans l'app, avant le jeu : le site n'en a pas besoin.
   Il garde la partie dans des fichiers de l'app, en plus du stockage web, qu'iOS peut vider. */
(function () {
  'use strict';
  var C = window.Capacitor, ls = window.localStorage, PRE = 'salle-blanche', KEY = PRE + '-3-beta', STAMP = KEY + '-t', VIB = PRE + '-vibrations';
  var DIR = 'LIBRARY', FILES = ['racktopia-a.json', 'racktopia-b.json'], turn = 0, last = 0, busy = null, off = false, blind = false;   // blind : fichiers présents mais illisibles pour l'instant, on n'y touche pas
  function call(plugin, method, opt) {
    if (!C || !C.nativePromise) return Promise.reject(new Error('hors de l’app'));
    return C.nativePromise(plugin, method, opt || {});
  }
  /* ---------- Partie en fichiers : deux fichiers écrits à tour de rôle, il en reste toujours un bon ---------- */
  function dump() {
    var o = {}, i, k; for (i = 0; i < ls.length; i++) { k = ls.key(i); if (k && k.indexOf(PRE) === 0 && k !== KEY + '-fenetre') o[k] = ls.getItem(k); }
    return o;
  }
  function save(now) {
    if (off || blind || busy || !now && Date.now() - last < 9000) return busy || Promise.resolve(); if (!ls.getItem(KEY)) return Promise.resolve();
    last = Date.now(); var f = FILES[turn]; turn = 1 - turn;
    busy = call('Filesystem', 'writeFile', { path: f, directory: DIR, encoding: 'utf8', data: JSON.stringify({ v: 1, t: last, keys: dump() }) }).catch(function (e) { console.warn('sauvegarde en fichier', e && e.message); }).then(function () { busy = null; });
    return busy;
  }
  function read(f) {
    return call('Filesystem', 'readFile', { path: f, directory: DIR, encoding: 'utf8' }).then(function (r) { try { var o = JSON.parse(r.data); return o && o.keys && typeof o.keys[KEY] === 'string' ? o : null; } catch (e) { return null; } },
      // pas de fichier : normal au premier lancement. Toute autre erreur : une partie existe peut-être, on ne l'écrase pas
      function (e) { if (!/0008|not exist|no such|absent/i.test((e && e.code || '') + ' ' + (e && e.message || ''))) blind = true; return null; });
  }
  // au lancement : le fichier ne reprend la main que si le stockage web est vide ou plus ancien
  function restore() {
    var slow = new Promise(function (r) { setTimeout(function () { r(null); }, 20000); });
    return Promise.race([Promise.all(FILES.map(read)), slow]).then(function (l) {
      if (!l) { blind = true; return 'lecture trop longue'; }
      var i = !l[1] || l[0] && l[0].t >= l[1].t ? 0 : 1, b = l[i], here = ls.getItem(KEY); if (!b) return blind ? 'fichier illisible' : 'aucun fichier'; turn = 1 - i;
      if (here && +(ls.getItem(STAMP) || 0) >= +(b.keys[STAMP] || 0)) return 'stockage web à jour';
      Object.keys(b.keys).forEach(function (k) { if (k.indexOf(PRE) === 0 && typeof b.keys[k] === 'string') ls.setItem(k, b.keys[k]); }); return 'partie reprise du fichier';
    }).catch(function () { blind = true; return 'lecture impossible'; });
  }
  function wipe() { off = true; return Promise.resolve(busy).then(function () { return Promise.all(FILES.map(function (f) { return call('Filesystem', 'deleteFile', { path: f, directory: DIR }).catch(function () {}); })); }); }
  /* ---------- Vibrations : iPhone seulement, iPad et Mac n'ont pas de moteur ---------- */
  var HAP = { tick: ['impact', { style: 'LIGHT' }], buy: ['impact', { style: 'MEDIUM' }], ping: ['impact', { style: 'MEDIUM' }], good: ['notification', { type: 'SUCCESS' }], alert: ['notification', { type: 'WARNING' }] }, hapAt = 0;
  var vib = /iPhone/.test(navigator.userAgent), vibOn = function () { try { return ls.getItem(VIB) !== '0'; } catch (e) { return true; } };
  function haptic(n) { var h = HAP[n], t = Date.now(); if (!vib || !h || document.hidden || !vibOn() || t - hapAt < 60) return; hapAt = t; call('Haptics', h[0], h[1]).catch(function () {}); }
  /* ---------- Partage ---------- */
  function done(p) { return p.catch(function (e) { if (/cancel/i.test(e && e.message || '')) return; throw e; }); }
  function shareText(t) { return done(call('Share', 'share', { text: t })); }
  function shareFile(name, data) {
    return call('Filesystem', 'writeFile', { path: name, directory: 'CACHE', encoding: 'utf8', data: data }).then(function (r) { return done(call('Share', 'share', { title: name, files: [r.uri] })); });
  }
  window.Native = { save: save, wipe: wipe, vib: vib, vibOn: vibOn, vibToggle: function () { ls.setItem(VIB, vibOn() ? '0' : '1'); haptic('good'); }, haptic: haptic, shareText: shareText, shareFile: shareFile };
  /* ---------- Heure et batterie lisibles sur le fond choisi dans les réglages du jeu ---------- */
  var root = document.documentElement, night = window.matchMedia('(prefers-color-scheme: dark)');
  function bars() { var t = root.getAttribute('data-theme'), d = t ? t === 'dark' : night.matches; call('SystemBars', 'setStyle', { style: d ? 'DARK' : 'LIGHT' }).catch(function () {}); }
  new MutationObserver(bars).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); night.addEventListener('change', bars);
  // le jeu respecte le bouton silence et laisse jouer la musique de l'appareil
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* ancien iOS */ }
  /* ---------- Démarrage : la partie d'abord, le jeu ensuite, puis l'écran de lancement s'efface ---------- */
  var list = (document.currentScript.getAttribute('data-suite') || '').split(' ').filter(Boolean);
  var show = function () { call('SplashScreen', 'hide', { fadeOutDuration: 250 }).catch(function () {}); };
  setTimeout(show, 22000);   // quoi qu'il arrive, l'écran de lancement ne reste pas
  restore().then(function (r) {
    window.Native.start = r; bars();
    list.forEach(function (src, i) { var s = document.createElement('script'); s.src = src; s.async = false; if (i === list.length - 1) s.onload = function () { requestAnimationFrame(function () { requestAnimationFrame(show); }); }; document.body.appendChild(s); });
  });
})();
