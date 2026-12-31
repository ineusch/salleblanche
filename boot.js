/* Démarrage : réglages d'affichage appliqués avant le premier dessin, puis service worker. */
(function () {
  'use strict';
  var KEY = 'salle-blanche-reglages', p = { theme: 'auto', text: 1 };
  try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) p.theme = o.theme; if ([1, 1.15, 1.3].indexOf(o.text) >= 0) p.text = o.text; } catch (e) { /* stockage indisponible */ }
  function apply() {
    var r = document.documentElement;
    if (p.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', p.theme);
    if (p.text === 1) { r.style.removeProperty('--tz'); r.removeAttribute('data-big'); } else { r.style.setProperty('--tz', p.text); r.setAttribute('data-big', ''); }
  }
  apply();
  window.Prefs = { get: function (k) { return p[k]; }, set: function (k, v) { p[k] = v; apply(); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* stockage indisponible */ } } };
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
})();
