/* Ancienne adresse : montre la partie enregistrée ici et la copie, pour la reprendre sur uptimopolis.com. Ne modifie et n'efface rien. */
(function () {
  'use strict';
  var s = null, en = document.documentElement.lang === 'en'; try { s = window.Store(localStorage, window.Engine3).open().s || null; } catch (e) { /* stockage indisponible */ }
  if (!s) return;   // aucune partie ici : il ne reste que le lien
  var txt = window.Engine3.serialize(s), h = Math.floor(s.play / 3600), m = Math.floor(s.play % 3600 / 60), t = h ? h + ' h ' + String(m).padStart(2, '0') : m + ' min', rep = window.Engine3.repLevel(s);
  var all = function (q, f) { document.querySelectorAll(q).forEach(f); };
  all('[data-info]', function (e) { e.textContent = en ? 'Chapter ' + s.ch + ', reputation ' + rep + ', ' + t + ' played' : 'Chapitre ' + s.ch + ', réputation ' + rep + ', ' + t + ' de jeu'; });
  all('[data-box], [data-steps]', function (e) { e.hidden = false; });
  all('[data-copy]', function (b) {
    var old = b.textContent, area = b.nextElementSibling;
    b.addEventListener('click', function () {
      var ok = function () { b.textContent = en ? 'Game copied' : 'Partie copiée'; setTimeout(function () { b.textContent = old; }, 4000); };
      var ko = function () { area.hidden = false; area.value = txt; area.focus(); area.select(); };   // copie refusée : le texte s'affiche, à copier à la main
      try { navigator.clipboard.writeText(txt).then(ok, ko); } catch (e) { ko(); }
    });
  });
})();
