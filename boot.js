/* Démarrage : réglages d'affichage appliqués avant le premier dessin, puis service worker. */
(function () {
  'use strict';
  var KEY = 'salle-blanche-reglages', p = { theme: 'auto', lang: 'auto' }, r = document.documentElement;
  // iPhone et iPad : le texte suit la taille choisie dans les réglages de l'appareil (17 px par défaut), en trois paliers
  var ios = navigator.maxTouchPoints > 1 && !!(window.CSS && CSS.supports && CSS.supports('font', '-apple-system-body'));
  try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) p.theme = o.theme; if (['auto', 'fr', 'en'].indexOf(o.lang) >= 0) p.lang = o.lang; } catch (e) { /* stockage indisponible */ }
  function theme() { if (p.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', p.theme); }
  function size() {
    var e = document.createElement('span'), z; e.style.font = '-apple-system-body'; e.style.position = 'absolute'; r.appendChild(e); z = parseFloat(getComputedStyle(e).fontSize) / 17; r.removeChild(e);
    z = z >= 1.25 ? 1.3 : z >= 1.1 ? 1.15 : 1; if (z === 1) { r.style.removeProperty('--tz'); r.removeAttribute('data-big'); } else { r.style.setProperty('--tz', z); r.setAttribute('data-big', ''); }
  }
  // langue de l'appareil : français, sinon anglais
  function lang() { return p.lang !== 'auto' ? p.lang : /^fr/i.test(navigator.language || '') ? 'fr' : 'en'; }
  theme(); r.lang = lang();
  if (ios) { size(); document.addEventListener('visibilitychange', function () { if (!document.hidden) size(); }); }
  window.Prefs = { ios: ios, lang: lang, get: function (k) { return p[k]; }, set: function (k, v) { p[k] = v; theme(); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* stockage indisponible */ } } };
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
})();
