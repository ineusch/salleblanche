/* Tests sur simulateur seulement (ESSAI=1). L'app parcourt ses écrans et attend, à chacun, que le script ait pris sa capture. */
(function () {
  'use strict';
  var C = window.Capacitor, bad = [], seen = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  window.addEventListener('error', function (e) { bad.push(String(e.message)); }); window.addEventListener('unhandledrejection', function (e) { bad.push('promesse : ' + (e.reason && e.reason.message || e.reason)); });
  var F = function (m, o) { return C.nativePromise('Filesystem', m, Object.assign({ directory: 'LIBRARY', encoding: 'utf8' }, o)); }, put = function (p, d) { return F('writeFile', { path: p, data: d }); };
  var q = function (s) { return Array.from(document.querySelectorAll(s)).filter(function (e) { return e.offsetParent && !e.disabled; })[0]; }, tap = function (s) { return function () { var e = q(s); if (e) e.click(); return !!e; }; };
  var tab = function (i) { return tap('.tabs [data-i="' + i + '"]'); }, sub = function (i) { return tap('[data-a="sub"][data-i="' + i + '"]'); }, close = tap('[data-a="close"]');
  async function step(name, go) {
    if (go && !go()) return; await wait(1300);
    ['.top', '#home', '#view', '#tabs', '.sheet'].forEach(function (s) { var e = q(s); if (e && e.scrollWidth > e.clientWidth + 1) bad.push(name + ' : déborde, ' + s); });
    seen.push(name); await put('essai-etape.txt', name);
    for (var i = 0; i < 360; i++) { await wait(250); try { if ((await F('readFile', { path: 'essai-ok.txt' })).data.trim() === name) return; } catch (e) { /* pas encore */ } }
    bad.push(name + ' : capture sans réponse');
  }
  async function run() {
    await wait(2500); var first = await F('readFile', { path: 'essai-mode.txt' }).then(function (r) { return r.data.trim(); }, function () { return 'tout'; }), out = {};
    var e = document.createElement('div'); e.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(e); out.marges = getComputedStyle(e).padding; e.remove();
    if (q('.sheet')) { await step('01-ouverture'); close(); await wait(400); }
    if (first === 'tout') {
      await step('02-ensemble', tab('home')); await step('03-horizon', tap('[data-a="hsub"][data-i="hz"], .tabs [data-i="hz"]')); await step('04-salles', tab('salle')); await step('05-energie', sub('power')); await step('06-batterie', sub('bat'));
      await step('07-recherche', tab('rech')); await step('08-equipe', tab('team')); await step('09-contrats', tab('clients')); await step('10-reglages', tap('[data-i="set"]')); close(); await step('11-aide', tap('[data-i="aide"]')); close(); tab('salle')(); await wait(300);
      for (var t of [['Haptics', 'impact', { style: 'LIGHT' }], ['Haptics', 'notification', { type: 'SUCCESS' }], ['SystemBars', 'getStyle', {}], ['Share', 'canShare', {}]]) { try { var r = await C.nativePromise(t[0], t[1], t[2]); out[t[0] + '.' + t[1]] = r === undefined ? 'ok' : r; } catch (x) { bad.push(t[0] + '.' + t[1] + ' : ' + x.message); } }
      window.Native.shareFile('racktopia-essai.txt', 'essai').catch(function (x) { bad.push('partage : ' + x.message); }); await step('12-partage');
    } else await step('02-relance');
    await window.Native.save(true); out.depart = window.Native.start; out.langue = document.documentElement.lang; out.taille = innerWidth + ' x ' + innerHeight; out.vibrations = window.Native.vib; out.agent = navigator.userAgent; out.son = navigator.audioSession ? navigator.audioSession.type : 'non géré';
    out.jeu = Math.round(JSON.parse(localStorage.getItem('salle-blanche-3-beta')).play); out.ecrans = seen; out.erreurs = bad; await put('essai-fin.json', JSON.stringify(out, null, 1)); await put('essai-etape.txt', 'fin');
  }
  run().catch(function (e) { put('essai-fin.json', JSON.stringify({ erreurs: bad.concat('arrêt : ' + e.message) })).then(function () { put('essai-etape.txt', 'fin'); }); });
})();
