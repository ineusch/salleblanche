/* Salle Blanche : interface. */
(function () {
  'use strict';
  var E = window.Engine, I = window.Icons;
  var KEY = 'salle-blanche-v1';
  var S = null, buyMode = 1, tab = 'salle', lastT = 0, saveIn = 8;
  var rows = {}, upEls = {}, cache = {}, wallSig = '', toastQ = [], toastT = 0, firstRefresh = true;
  var hist = { net: [], dem: [], sup: [], eff: [] }, histIn = 0, chartIn = 0;
  var cloud = { ref: null, state: 'off', ready: false, lastEA: -1, lastP: -1, writeIn: 20, busy: false };
  var conSig = '', conRefs = null, offerRefs = {}, achEls = {}, togEls = [], siteEls = {}, perkEls = {}, destSite = null;
  var SND = window.Sound, VERSION = '2.4.0', SEEN_KEY = 'salle-blanche-vu';

  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function setText(e, t) { if (cache[e.id] !== t) { cache[e.id] = t; e.textContent = t; } }
  function setT(e, t) { if (e._t !== t) { e._t = t; e.textContent = t; } }

  var SUF = ['', 'k', 'M', 'Md', 'Bn', 'Bd', 'Tn', 'Td'];
  function fr(v, d) { return v.toLocaleString('fr-FR', { maximumFractionDigits: d }); }
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    var neg = n < 0 ? '−' : ''; n = Math.abs(n);
    if (n < 1000) return neg + fr(n, n < 10 ? 2 : n < 100 ? 1 : 0);
    var i = Math.min(7, Math.floor(Math.log10(n) / 3));
    var v = n / Math.pow(1000, i);
    return neg + fr(v, v < 10 ? 2 : v < 100 ? 1 : 0) + '\u202f' + SUF[i];
  }
  function fmtKw(kw) {
    if (kw < 1000) return fmt(kw) + ' kW';
    if (kw < 1e6) return fmt(kw / 1e3) + ' MW';
    return fmt(kw / 1e6) + ' GW';
  }
  function fmtTime(s) {
    s = Math.floor(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? h + ' h ' + (m < 10 ? '0' : '') + m : m + ' min';
  }
  function fmtSec(s) { s = Math.max(0, Math.ceil(s)); return s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60 < 10 ? '0' : '') + (s % 60) + ' s' : s + ' s'; }

  /* ---------- Icônes ---------- */
  function tierOf(b) { return b.g === 'compute' ? b.id.slice(3) : ''; }
  function iconBox(b) {
    var d = mk('div', 'icbox', I.svg(b.id, 22));
    if (b.g === 'compute') d.dataset.t = tierOf(b); else d.dataset.g = b.g;
    return d;
  }

  /* ---------- Construction ---------- */
  function buildSeg(id) {
    var seg = $(id), opts = [[1, '×1'], [10, '×10'], [100, '×100'], ['max', 'Max']];
    opts.forEach(function (o) {
      var b = mk('button', '', o[1]); b.type = 'button'; b.dataset.m = o[0];
      b.addEventListener('click', function () { buyMode = o[0] === 'max' ? 'max' : o[0]; refreshSeg(); });
      seg.appendChild(b);
    });
  }
  function refreshSeg() {
    ['seg1', 'seg2'].forEach(function (id) {
      Array.prototype.forEach.call($(id).children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === String(buyMode))); });
    });
  }

  function buildRows() {
    var lists = { compute: $('listCompute'), power: $('listPower'), cool: $('listCool') };
    E.BUILDINGS.forEach(function (b) {
      var r = mk('article', 'row');
      r.hidden = true;
      r.innerHTML = '<div class="info"><div class="ico"></div><div class="txt"><h3></h3><p class="d"></p><p class="fx num"></p></div></div><div class="own num">0</div>' +
        '<button type="button" class="buy"><span class="q"></span><span class="c num"></span></button>';
      r.querySelector('.ico').replaceWith(iconBox(b));
      r.querySelector('h3').textContent = b.name;
      r.querySelector('.d').textContent = b.desc;
      var btn = r.querySelector('.buy');
      btn.addEventListener('click', function () {
        var n = qty(b);
        if (n > 0 && E.buy(S, b.id, n)) { SND.play('buy'); refresh(true); }
      });
      var upg = null;
      if (E.upgradeInfo && b.id !== 'srv1' && b.id !== 'pw1' && b.id !== 'cl1') {
        upg = mk('button', 'upg'); upg.type = 'button'; upg.hidden = true;
        upg.addEventListener('click', function () { if (E.upgrade(S, b.id)) { SND.play('buy'); refresh(true); } });
        r.appendChild(upg);
      }
      rows[b.id] = { el: r, b: b, fx: r.querySelector('.fx'), own: r.querySelector('.own'), btn: btn, q: r.querySelector('.q'), c: r.querySelector('.c'), upg: upg };
      lists[b.g].appendChild(r);
    });
  }

  function buildUps() {
    E.UPGRADES.slice().sort(function (a, b) { return a.cost - b.cost; }).forEach(function (u) {
      var r = mk('article', 'row up');
      r.hidden = true;
      r.innerHTML = '<div class="info"><div class="txt"><h3></h3><p class="fx"></p></div></div><button type="button" class="buy"><span class="q">Étudier</span><span class="c num"></span></button>';
      r.querySelector('h3').textContent = u.name;
      r.querySelector('.fx').textContent = u.eff;
      r.querySelector('.c').textContent = fmt(u.cost) + ' €';
      var btn = r.querySelector('.buy');
      btn.addEventListener('click', function () {
        if (E.buyUpgrade(S, u.id)) { SND.play('good'); toast('Recherche terminée : ' + u.name); refresh(true); }
      });
      upEls[u.id] = { el: r, u: u, btn: btn };
      $('listUp').appendChild(r);
    });
  }

  var TOGS = [
    { key: 'comp', flag: 'abComp', label: 'Autoscaling des serveurs courants', host: 'togsSalle' },
    { key: 'infra', flag: 'abInfra', label: 'Provisionnement automatique', host: 'togsInfra' },
    { key: 'con', flag: 'abCon', label: 'Accepter les contrats automatiquement', host: 'togsMissions' },
    { key: 'inc', flag: 'abInc', label: 'Astreinte : mode dégradé sans réponse en 10 s', host: 'togsMissions' },
    { key: 'green', flag: 'abInfra', label: 'Automatisation sans turbines à gaz', host: 'togsInfra' }
  ];
  function buildTogs() {
    TOGS.forEach(function (t) {
      var b = mk('button', 'tog', '<span></span><i></i>');
      b.type = 'button'; b.hidden = true;
      b.firstChild.textContent = t.label;
      b.addEventListener('click', function () { S.auto[t.key] = !S.auto[t.key]; refresh(true); });
      $(t.host).appendChild(b);
      togEls.push({ t: t, el: b });
      if (t.key === 'comp') { var why = mk('p', 'hint small why'); why.id = 'autoWhy'; why.hidden = true; $(t.host).appendChild(why); }
    });
  }

  var WHY = {
    eff: 'En pause : énergie ou froid insuffisant.',
    none: 'En attente : un seul modèle débloqué, à placer à la main.',
    cash: 'En attente d\u2019argent pour un achat ou un remplacement qui compte (1,5 fois son prix).',
    margin: 'Bloqué par la marge de sécurité : ajoutez énergie ou froid, ou activez le provisionnement (Infra).',
    infra: 'Il renforce d\u2019abord l\u2019énergie ou le froid.',
    done: 'Salle pleine de modèles courants : à vous de placer le plus avancé.'
  };

  var margEls = [], gainEl = null;
  function buildMargin() {
    ['togsSalle', 'togsInfra'].forEach(function (host) {
      var w = mk('div', 'marg', '<span>Marge de sécurité en énergie et en froid</span><div class="seg"></div>');
      w.hidden = true;
      [0, 0.1, 0.2, 0.3, 0.4].forEach(function (v) {
        var b = mk('button', '', Math.round(v * 100) + ' %'); b.type = 'button'; b.dataset.v = v;
        b.addEventListener('click', function () { S.auto.margin = v; refresh(true); });
        w.querySelector('.seg').appendChild(b);
      });
      $(host).appendChild(w); margEls.push(w);
    });
    var g = mk('div', 'marg', '<span>Autoscaling : ignorer un serveur qui ajoute moins de</span><div class="seg"></div>');
    g.hidden = true;
    [[0, '0 %'], [0.005, '0,5 %'], [0.01, '1 %'], [0.02, '2 %']].forEach(function (o) {
      var b = mk('button', '', o[1]); b.type = 'button'; b.dataset.v = o[0];
      b.addEventListener('click', function () { S.auto.minGain = o[0]; refresh(true); });
      g.querySelector('.seg').appendChild(b);
    });
    $('togsSalle').appendChild(g); gainEl = g;
  }

  function buildAch() {
    E.ACHIEVEMENTS.forEach(function (a) {
      var c = mk('div', 'achc', '<div class="icbox"></div><div><b></b><span></span></div>');
      c.querySelector('.icbox').innerHTML = I.svg(a.icon, 18);
      c.querySelector('b').textContent = a.name;
      c.querySelector('span').textContent = a.desc;
      $('achList').appendChild(c);
      achEls[a.id] = c;
    });
  }

  function buildCon() {
    var el = mk('div', 'conactive');
    el.hidden = true;
    el.innerHTML = '<h3></h3><div class="cmeta"><span>Débit requis <b class="num rq"></b></span><span>Gain <b class="num rw"></b></span></div>' +
      '<div class="prog"><i></i></div><div class="cstat"></div><div class="cmeta" style="margin:6px 0 0"><span class="cl"></span><span class="cc"></span></div>';
    $('conActive').appendChild(el);
    var none = mk('p', 'empty', 'Aucun contrat en cours. Acceptez une offre ci-dessous.');
    $('conActive').appendChild(none);
    conRefs = { el: el, none: none, h: el.querySelector('h3'), rq: el.querySelector('.rq'), rw: el.querySelector('.rw'), bar: el.querySelector('.prog'), fill: el.querySelector('.prog i'), st: el.querySelector('.cstat'), cl: el.querySelector('.cl'), cc: el.querySelector('.cc') };
  }

  function buildCampus() {
    ['paris', 'norway', 'andalusia'].forEach(function (id) {
      var st = E.SITES[id], b = mk('button', 'site', '<b></b><span></span>');
      b.type = 'button'; b.setAttribute('role', 'radio');
      b.querySelector('b').textContent = st.name; b.querySelector('span').textContent = st.desc;
      b.addEventListener('click', function () { destSite = id; refresh(true); });
      $('sites').appendChild(b); siteEls[id] = b;
    });
    E.PERKS.forEach(function (p) {
      var r = mk('div', 'perk', '<div><b></b><span></span></div><button type="button" class="buy num"></button>');
      r.querySelector('b').textContent = p.name; r.querySelector('span').textContent = p.desc;
      var btn = r.querySelector('button');
      btn.addEventListener('click', function () { if (E.buyPerk(S, p.id)) { SND.play('good'); toast('Certification obtenue : ' + p.name); wallSig = ''; saveNow(); cloudWrite(true); refresh(true); } });
      $('perks').appendChild(r); perkEls[p.id] = { p: p, btn: btn, name: r.querySelector('b') };
    });
  }

  function scoreText() {
    var url = 'https://salleblanche.neuschwander.com/v2/';
    if (S.end) return 'Salle Blanche : Projet Horizon réalisé en ' + fmtTime(S.end.playTime) + ' de jeu, avec ' + fmt(S.end.prestiges) + ' migration(s). Tu fais mieux ? ' + url;
    return 'Salle Blanche : ' + fmt(S.earnedAll) + ' € gagnés en ' + fmtTime(S.playTime) + ' de jeu, Tier ' + S.tier + '. Tu fais mieux ? ' + url;
  }
  function share(msgEl) {
    var t = scoreText();
    var copy = function () {
      var ko = function () { msgEl.textContent = t; };
      try { navigator.clipboard.writeText(t).then(function () { msgEl.textContent = 'Score copié : collez-le dans un message.'; }, ko); } catch (e) { ko(); }
    };
    if (navigator.share) navigator.share({ text: t }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    else copy();
  }
  function showNews() { $('news').hidden = false; $('newsBtn').focus({ preventScroll: true }); $('news').querySelector('.endcard').scrollTop = 0; }
  function hideNews() { $('news').hidden = true; try { localStorage.setItem(SEEN_KEY, VERSION); } catch (e) { /* stockage indisponible */ } }

  /* ---------- Logique d'affichage ---------- */
  function qty(b) {
    var n = buyMode === 'max' ? Math.max(1, E.maxAfford(S, b)) : buyMode;
    var mm = E.mults(S);
    n = Math.min(n, Math.max(0, (b.g === 'compute' ? mm.slots : mm.infraSlots) - E.totalOwned(S, b.g)));
    return n;
  }

  function showTab(t) {
    tab = t;
    ['salle', 'infra', 'rech', 'missions', 'campus'].forEach(function (k) { $('tab-' + k).hidden = k !== t; });
    Array.prototype.forEach.call($('nav').children, function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
    $('main').scrollTop = 0;
    refresh(true);
    if (t === 'campus') drawCharts();
  }

  function toast(msg) { toastQ.push(msg); }
  function pumpToast(dt) {
    var t = $('toast');
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) t.hidden = true; return; }
    if (toastQ.length) { t.textContent = toastQ.shift(); t.hidden = false; toastT = 3; }
  }

  function buildWall(owned, slots) {
    var counts = [], total = 0, i;
    E.BUILDINGS.filter(function (b) { return b.g === 'compute'; }).forEach(function (b) { var n = owned[b.id] || 0; counts.push(n); total += n; });
    var sig = counts.join(',') + '|' + slots;
    if (sig === wallSig) return total;
    wallSig = sig;
    var cells = [];
    counts.forEach(function (n, k) { for (i = 0; i < n; i++) cells.push(k + 1); });
    var w = $('wall'); w.textContent = '';
    for (i = 0; i < slots; i++) {
      var c = document.createElement('b');
      if (cells[i]) { c.dataset.t = cells[i]; c.style.setProperty('--d', (Math.random() * 2.4).toFixed(2) + 's'); }
      w.appendChild(c);
    }
    return total;
  }

  function sampleHistory(d) {
    var cap = Math.min(d.supply, d.cool);
    [['net', d.net], ['dem', d.demand], ['sup', d.supply], ['eff', d.eff * 100]].forEach(function (p) {
      var a = hist[p[0]]; a.push(p[1]); if (a.length > 150) a.shift();
    });
  }

  function refresh(force) {
    var d = E.derive(S), m = d.m;
    // En-tête
    setText($('cash'), fmt(S.cash));
    var net = d.net + m.auto * d.clickValue;
    setText($('net'), (net >= 0 ? '+' : '') + fmt(net));
    setText($('comp'), fmt(d.compute * d.eff));
    var tb = $('tierBadge');
    if (S.tier > 0) { tb.hidden = false; setText(tb, 'Tier ' + S.tier); } else tb.hidden = true;
    var md = $('medal'); if (md.hidden === !!S.end) md.hidden = !S.end;
    var bc = $('boostChip');
    if (S.boostT > 0) { bc.hidden = false; setText(bc, '×' + E.BOOST_MULT + ' · ' + Math.ceil(S.boostT) + ' s'); } else bc.hidden = true;

    function gauge(id, tid, used, cap) {
      var g = $(id), ratio = cap > 0 ? used / cap : 0;
      g.className = 'gauge' + (ratio > 1.0005 ? ' hi' : ratio > 0.85 ? ' mid' : '');
      var bar = g.querySelector('i'), w = Math.min(100, ratio * 100).toFixed(1) + '%';
      if (bar._w !== w) { bar._w = w; bar.style.width = w; }
      setText($(tid), fmtKw(used) + ' / ' + fmtKw(cap));
    }
    gauge('gPow', 'gPowT', d.demand, d.supply);
    gauge('gCool', 'gCoolT', d.demand, d.cool);
    var ef = $('eff'), pct = Math.floor(d.eff * 100 + 1e-6);
    ef.className = 'eff' + (d.eff < 0.6 ? ' crit' : d.eff < 0.9995 ? ' low' : '');
    setText($('effV'), pct + ' %');

    // Bascules d'automatisation
    togEls.forEach(function (o) {
      var on = !!m[o.t.flag];
      if (o.el.hidden === on) o.el.hidden = !on;
      if (on) o.el.setAttribute('aria-pressed', String(!!S.auto[o.t.key]));
    });

    var aw = $('autoWhy'), on = !!(m.abComp && S.auto.comp);
    if (aw.hidden === on) aw.hidden = !on;
    if (on) setT(aw, WHY[S._why] || (E.totalOwned(S, 'compute') >= m.slots ? 'Salle pleine : il remplace les plus petits.' : 'Il achète ou remplace, selon ce qui rapporte le plus par euro.'));

    if (gainEl.hidden === on) gainEl.hidden = !on;
    if (on) Array.prototype.forEach.call(gainEl.querySelector('.seg').children, function (b) { b.setAttribute('aria-pressed', String(Math.abs(S.auto.minGain - +b.dataset.v) < 1e-6)); });

    var showM = !!(m.abInfra || m.abComp);
    margEls.forEach(function (w) {
      if (w.hidden === showM) w.hidden = !showM;
      if (showM) Array.prototype.forEach.call(w.querySelector('.seg').children, function (b) { b.setAttribute('aria-pressed', String(Math.abs(S.auto.margin - +b.dataset.v) < 1e-6)); });
    });

    // Incident et pic de demande
    var inc = $('incident');
    if (S.inc && S.inc.t > 0) {
      var def = E.INCIDENTS[S.inc.id];
      if (inc.hidden || inc.dataset.id !== S.inc.id) { inc.hidden = false; inc.dataset.id = S.inc.id; $('incIc').innerHTML = I.svg(S.inc.id, 28); }
      var deg = S.inc.mode === 'deg';
      setText($('incName'), def.name + (deg ? ' · mode dégradé' : S.inc.tried ? ' · réparation ratée' : ''));
      setText($('incText'), (deg ? def.deg : def.text) + ' · ' + Math.ceil(S.inc.t) + ' s');
      var incB = function (id, sub, dis, hide) {
        var b = $(id); setT(b.querySelector('span'), sub);
        if (b.disabled !== dis) b.disabled = dis;
        if (b.hidden !== hide) b.hidden = hide;
      };
      incB('incBtn', fmt(S.inc.cost) + ' €', S.cash < S.inc.cost, false);
      incB('incDeg', 'gratuit, plus long', false, deg);
      incB('incRisk', fmt(E.riskCost(S)) + ' € · ' + Math.round(E.RISK_ODDS * 100) + ' %', S.cash < E.riskCost(S), deg || !!S.inc.tried);
      inc.querySelector('.ebar').style.transform = 'scaleX(' + Math.max(0, S.inc.t / (S.inc.dur || E.INC_DURATION)).toFixed(3) + ')';
    } else if (!inc.hidden) { inc.hidden = true; inc.dataset.id = ''; }
    var ev = $('event');
    if (S._offer > 0) { ev.hidden = false; setText($('evText'), 'Revenus ×' + E.BOOST_MULT + ' pendant ' + E.boostDuration(S) + ' s, touchez vite'); ev.querySelector('.ebar').style.transform = 'scaleX(' + Math.max(0, S._offer / 15).toFixed(3) + ')'; } else if (!ev.hidden) ev.hidden = true;

    // Onglets
    if (tab === 'salle' || tab === 'infra') {
      E.BUILDINGS.forEach(function (b) {
        var r = rows[b.id], owned = S.owned[b.id] || 0;
        var vis = owned > 0 || S.earnedRun >= b.base * 0.35;
        if (r.el.hidden === vis) r.el.hidden = !vis;
        if (!vis) return;
        var n = qty(b), full = n < 1;
        var c = E.cost(S, b, Math.max(1, n), m);
        setT(r.own, fmt(owned));
        var fx;
        if (b.g === 'compute') fx = '+' + fmt(b.calc * (m.bld[b.id] || 1) * m.compute) + ' calcul/s · ' + fmtKw(b.kw * m.demand) + (m.abComp && S.auto.comp && +b.id.slice(3) - 1 === E.topTier(S) ? ' · à placer à la main' : '');
        else if (b.g === 'power') fx = '+' + fmtKw(b.kw) + ' d\u2019énergie';
        else fx = '+' + fmtKw(b.kw * m.cool) + ' de froid';
        setT(r.fx, fx);
        setT(r.q, full ? (b.g === 'compute' ? 'Salle pleine' : 'Local plein') : 'Acheter ×' + fmt(n));
        setT(r.c, full ? (b.g === 'compute' ? 'plus de baie libre' : 'plus d\u2019emplacement') : fmt(c) + ' €');
        var ok = !full && S.cash >= c;
        if (r.btn.disabled === ok) r.btn.disabled = !ok;
        r.el.classList.toggle('afford', ok);
        if (r.upg) {
          var info = E.upgradeInfo(S, b.id, m), has = !!info;   // dès qu'il y a un modèle plus petit à reprendre
          if (r.upg.hidden === has) r.upg.hidden = !has;
          r.el.classList.toggle('canupg', has);
          if (has) {
            setT(r.upg, 'Remplacer un ' + info.from.name + ' · ' + fmt(info.cost) + '\u00a0€ (\u2212' + info.off + '\u00a0%)');
            var aff = S.cash >= info.cost;
            if (r.upg.disabled === aff) r.upg.disabled = !aff;
            r.upg.classList.toggle('hot', full && aff);
          }
        }
      });
    }
    if (tab === 'infra') {
      setText($('siteNameI'), E.SITES[S.site].name);
      setText($('ePue'), d.pue.toFixed(2).replace('.', ','));
      setText($('eGreen'), Math.floor((1 - d.carbon) * 100 + 1e-6) + ' %');
      setText($('eBill'), fmt(d.energyCost) + ' €/s' + (d.revenue > 0 ? ' · ' + Math.round(d.energyCost / d.revenue * 100) + ' % des revenus' : ''));
      setText($('eLabel'), d.label ? '✓ Label bas carbone : +10 % de revenus.' : 'À partir de ' + Math.round(E.GREEN_MIN * 100) + ' % décarboné : label bas carbone, +10 % de revenus. Solaire et SMR aident, le gaz pénalise.');
      $('eLabel').classList.toggle('ok', d.label);
      setText($('slotsPw'), E.totalOwned(S, 'power') + ' / ' + m.infraSlots + ' emplacements');
      setText($('slotsCl'), E.totalOwned(S, 'cool') + ' / ' + m.infraSlots + ' emplacements');
    }
    if (tab === 'salle') {
      var total = buildWall(S.owned, m.slots);
      $('wall').className = 'wall' + (d.eff < 0.6 ? ' crit' : d.eff < 0.9995 ? ' warn' : '') + (d.incident ? ' ' + d.incident : '');
      setText($('wallN'), total + ' / ' + m.slots + ' baies');
      setText($('wallAuto'), m.auto ? m.auto + (m.auto > 1 ? ' jobs' : ' job') + ' auto/s' : '');
      setText($('jobV'), '+' + fmt(d.clickValue) + ' €');
      var wr = $('warn');
      if (d.bottleneck) {
        var what = d.bottleneck === 'power' ? 'Énergie insuffisante' : d.bottleneck === 'cool' ? 'Refroidissement insuffisant' : 'Énergie et refroidissement insuffisants';
        wr.hidden = false; wr.className = 'warn' + (d.eff < 0.6 ? ' crit' : '');
        setText($('warnT'), what + ' : rendement limité à ' + pct + ' %.');
      } else wr.hidden = true;
    }
    if (tab === 'rech' || force || firstRefresh) updateUps();
    var any = false;
    E.UPGRADES.forEach(function (u) { if (!S.ups[u.id] && E.reqMet(S, u.req) && S.cash >= u.cost) any = true; });
    $('dotRech').hidden = !any;
    var hzi = E.horizonInfo(S);
    $('dotMis').hidden = !((S.con.offers.length && !S.con.active) || (hzi.affordable && !hzi.done));
    if (tab === 'missions') { updateMissions(d); updateHorizon(); }
    if (tab === 'campus') updateCampus(d);
    firstRefresh = false;
  }

  function updateUps() {
    var visible = 0, done = 0;
    E.UPGRADES.forEach(function (u) {
      var o = upEls[u.id];
      if (S.ups[u.id]) {
        done++;
        if (o.el.parentNode !== $('listDone')) { o.el.classList.add('have'); o.btn.hidden = true; $('listDone').appendChild(o.el); }
        o.el.hidden = false;
        return;
      }
      if (o.el.parentNode === $('listDone')) { o.el.classList.remove('have'); o.btn.hidden = false; $('listUp').appendChild(o.el); }
      var vis = E.reqMet(S, u.req);
      o.el.hidden = !vis;
      if (!vis) return;
      visible++;
      var ok = S.cash >= u.cost;
      if (o.btn.disabled === ok) o.btn.disabled = !ok;
      o.el.classList.toggle('afford', ok);
    });
    $('upEmpty').hidden = visible > 0;
    $('doneBox').hidden = done === 0;
    setText($('doneN'), '(' + done + ')');
  }

  function updateMissions(d) {
    var c = S.con, a = c.active, rate = d.compute * d.eff;
    // Contrat actif
    if (a) {
      conRefs.el.hidden = false; conRefs.none.hidden = true;
      setT(conRefs.h, a.client);
      setT(conRefs.rq, fmt(a.minRate) + ' calcul/s');
      setT(conRefs.rw, fmt(a.reward) + ' €');
      var dirty = a.eco && d.carbon > E.ECO_CARBON_MAX;
      var okNow = rate >= a.minRate && !dirty;
      conRefs.fill.style.width = Math.min(100, a.ok / a.dur * 100).toFixed(1) + '%';
      conRefs.bar.classList.toggle('bad', !okNow);
      conRefs.st.className = 'cstat ' + (okNow ? 'ok' : 'bad');
      setT(conRefs.st, okNow ? 'Débit tenu : ' + fmt(rate) + ' calcul/s' : dirty ? 'Électricité trop carbonée pour ce client (70 % décarboné requis)' : 'Débit insuffisant : ' + fmt(rate) + ' calcul/s, il en faut ' + fmt(a.minRate));
      setT(conRefs.cl, 'Reste à tenir ' + fmtSec(a.dur - a.ok));
      setT(conRefs.cc, 'Échéance ' + fmtSec(a.left));
    } else { conRefs.el.hidden = true; conRefs.none.hidden = false; }
    // Offres
    var sig = c.offers.map(function (o) { return o.id; }).join(',');
    if (sig !== conSig) {
      conSig = sig; offerRefs = {};
      var host = $('conOffers'); host.textContent = '';
      c.offers.forEach(function (o) {
        var el = mk('article', 'conoffer', '<h3></h3><div class="cmeta"><span class="req"></span><span class="ex"></span></div><div class="cmeta"><span class="ok2"></span><span>Gain <b class="num rw"></b></span></div><button type="button" class="act">Accepter le contrat</button>');
        el.querySelector('h3').textContent = o.client;
        el.querySelector('.req').textContent = '≥ ' + fmt(o.minRate) + ' calcul/s pendant ' + fmtSec(o.dur);
        if (o.eco) el.querySelector('h3').textContent = o.client + ' · éco-responsable';
        el.querySelector('.rw').textContent = fmt(o.reward) + ' €';
        var btn = el.querySelector('.act');
        btn.addEventListener('click', function () { if (E.acceptContract(S, o.id)) { toast('Contrat accepté : ' + o.client); refresh(true); } });
        host.appendChild(el);
        offerRefs[o.id] = { ex: el.querySelector('.ex'), ok2: el.querySelector('.ok2'), btn: btn, o: o };
      });
    }
    c.offers.forEach(function (o) {
      var r = offerRefs[o.id]; if (!r) return;
      setT(r.ex, 'Expire dans ' + fmtSec(o.exp));
      var dirty = o.eco && d.carbon > E.ECO_CARBON_MAX;
      setT(r.ok2, dirty ? 'Exige 70 % d\u2019électricité décarbonée' : rate >= o.minRate ? 'Débit actuel suffisant' : 'Demande de développer la salle');
      var dis = !!a || dirty; if (r.btn.disabled !== dis) r.btn.disabled = dis;
    });
    var em = $('conEmpty');
    em.hidden = c.offers.length > 0;
    setText(em, rate < 5 ? 'Les clients cherchent une salle d\u2019au moins 5 calcul/s.' : 'Une nouvelle offre arrive dans quelques instants.');
    // Succès
    var n = Object.keys(S.ach).length;
    setText($('achN'), n + ' / ' + E.ACHIEVEMENTS.length);
    setText($('achHint'), 'Chaque succès ajoute +' + Math.round(E.ACH_BONUS * 100) + ' % de revenus, de façon permanente. Bonus actuel : +' + Math.round(n * E.ACH_BONUS * 100) + ' %.');
    E.ACHIEVEMENTS.forEach(function (x) { var e = achEls[x.id], got = !!S.ach[x.id]; if (e.classList.contains('got') !== got) e.classList.toggle('got', got); });
  }

  function updateHorizon() {
    var hz = E.horizonInfo(S), hb = $('hzBtn');
    setText($('hzCost'), fmt(hz.cost) + ' €');
    $('hzBar').style.width = Math.min(100, S.cash / hz.cost * 100).toFixed(1) + '%';
    if (hz.done) {
      setText($('hzNeed'), 'Projet réalisé. Vous pouvez continuer à jouer librement.');
      if (!hb.classList.contains('confirm')) setText(hb, 'Revoir l\u2019écran de fin');
      hb.disabled = false;
    } else if (!hz.unlocked) {
      setText($('hzNeed'), 'Se débloque après ' + fmt(hz.req) + ' € gagnés au total (' + fmt(S.earnedAll) + ' € à ce stade).');
      if (!hb.classList.contains('confirm')) setText(hb, 'Lancer le projet');
      hb.disabled = true;
    } else {
      setText($('hzNeed'), hz.affordable ? 'Les fonds sont réunis.' : 'Il manque ' + fmt(hz.cost - S.cash) + ' € de trésorerie. Les migrations de campus ne sont pas nécessaires.');
      if (!hb.classList.contains('confirm')) setText(hb, 'Lancer le projet');
      hb.disabled = !hz.affordable;
    }
  }

  function updateCampus() {
    var g = E.prestigeGain(S), free = E.points(S);
    setText($('siteNameC'), 'Actuel : ' + E.SITES[S.site].name);
    setText($('pTier'), String(S.tier));
    setText($('pFree'), String(free));
    setText($('pBonus'), '+' + fr(Math.round(free * E.TIER_BONUS * 100), 0) + ' %');
    Object.keys(siteEls).forEach(function (id) { siteEls[id].setAttribute('aria-checked', String(destSite === id)); });
    E.PERKS.forEach(function (p) {
      var o = perkEls[p.id], l = E.perk(S, p.id), full = l >= p.max;
      setT(o.name, p.name + (p.max > 1 ? ' (' + l + '/' + p.max + ')' : ''));
      var c = full ? 0 : p.cost(l);
      setT(o.btn, full ? 'Acquis' : c + (c > 1 ? ' Tiers' : ' Tier'));
      var dis = full || free < c; if (o.btn.disabled !== dis) o.btn.disabled = dis;
    });
    setText($('shareTxt'), S.end ? 'Projet Horizon réalisé en ' + fmtTime(S.end.playTime) + '. Qui fera plus vite ?' : 'Le but : réaliser le Projet Horizon dans le moins de temps de jeu possible. Temps actuel : ' + fmtTime(S.playTime) + '.');
    setText($('pGain'), '+' + g + ' Tier');
    setText($('pNeed'), g > 0 ? '' : 'Il faut avoir gagné 2 M € sur ce campus pour obtenir un premier Tier (' + fmt(S.earnedRun) + ' € à ce stade).');
    var b = $('pBtn'), can = g > 0 && !!destSite; if (b.disabled === can) b.disabled = !can;
    if (!b.classList.contains('confirm')) setT(b, destSite ? 'Migrer vers ' + (destSite === 'norway' ? 'la Norvège' : destSite === 'andalusia' ? 'l\u2019Andalousie' : 'Paris') : 'Choisissez une destination');
    setText($('sRun'), fmt(S.earnedRun) + ' €');
    setText($('sAll'), fmt(S.earnedAll) + ' €');
    setText($('sClicks'), fmt(S.clicks));
    setText($('sEv'), fmt(S.stats.events));
    setText($('sCon'), fmt(S.stats.contracts));
    setText($('sTime'), fmtTime(S.playTime));
    setText($('sMig'), String(S.prestiges));
  }

  /* ---------- Graphiques ---------- */
  function cssv(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function niceMax(v) {
    if (!(v > 0)) return 1;
    var k = Math.pow(10, Math.floor(Math.log10(v))), f = v / k;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * k;
  }
  function drawChart(cv, series, o) {
    if (!cv.dataset.h) cv.dataset.h = cv.getAttribute('height');
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = +cv.dataset.h;
    if (!w) return;
    cv.style.height = h + 'px';
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var ink = cssv('--ink'), muted = cssv('--muted'), line = cssv('--line'), surf = cssv('--surface2');
    var padL = 8, padR = o.right || 64, padT = 14, padB = 16, pw = w - padL - padR, ph = h - padT - padB;
    var mx = o.fixedMax || 0;
    if (!mx) series.forEach(function (s) { s.data.forEach(function (v) { if (v > mx) mx = v; }); });
    mx = o.fixedMax || niceMax(mx * 1.08);
    g.font = '10px ' + cssv('--mono'); g.textBaseline = 'middle';
    // grille discrète
    g.strokeStyle = line; g.lineWidth = 1;
    [0, 0.5, 1].forEach(function (f) { var y = Math.round(padT + ph * (1 - f)) + 0.5; g.beginPath(); g.moveTo(padL, y); g.lineTo(padL + pw, y); g.stroke(); });
    g.fillStyle = muted; g.textAlign = 'left'; g.fillText(o.fmt(mx), padL + 2, padT - 6);
    g.textAlign = 'left'; g.fillText('−10 min', padL + 2, h - 5); g.textAlign = 'right'; g.fillText('maintenant', padL + pw, h - 5);
    var step = pw / 149;
    var labels = [];
    series.forEach(function (s) {
      var n = s.data.length; if (!n) return;
      var col = cssv(s.color);
      var pts = s.data.map(function (v, i) { return [padL + pw - (n - 1 - i) * step, padT + ph * (1 - Math.min(1, v / mx))]; });
      if (s.fill && n > 1) {
        g.beginPath(); g.moveTo(pts[0][0], padT + ph);
        pts.forEach(function (p) { g.lineTo(p[0], p[1]); });
        g.lineTo(pts[n - 1][0], padT + ph); g.closePath();
        g.globalAlpha = 0.14; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      }
      g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = 'round'; g.setLineDash(s.dash || []); g.stroke(); g.setLineDash([]);
      var last = pts[n - 1];
      g.beginPath(); g.arc(last[0], last[1], 3.5, 0, 6.2832); g.fillStyle = surf; g.fill();
      g.beginPath(); g.arc(last[0], last[1], 2.2, 0, 6.2832); g.fillStyle = col; g.fill();
      labels.push({ y: last[1], s: s, col: col });
    });
    // étiquettes directes, écartées si elles se touchent
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 12) labels[i].y = labels[i - 1].y + 12;
    labels.forEach(function (l) {
      var x = padL + pw + 8;
      g.strokeStyle = l.col; g.lineWidth = 2; g.setLineDash(l.s.dash || []);
      g.beginPath(); g.moveTo(x, l.y); g.lineTo(x + 10, l.y); g.stroke(); g.setLineDash([]);
      g.fillStyle = ink; g.textAlign = 'left'; g.fillText(l.s.label, x + 14, l.y);
    });
  }
  function drawCharts() {
    var last = function (a) { return a.length ? a[a.length - 1] : 0; };
    drawChart($('cvNet'), [{ data: hist.net, color: '--accent', fill: true, label: 'net' }], { fmt: function (v) { return fmt(v) + ' €/s'; }, right: 40 });
    drawChart($('cvPow'), [{ data: hist.dem, color: '--accent', label: 'charge' }, { data: hist.sup, color: '--ink', dash: [4, 3], label: 'capacité' }], { fmt: fmtKw, right: 78 });
    drawChart($('cvEff'), [{ data: hist.eff, color: '--t3', label: 'rend.' }], { fmt: function (v) { return v + ' %'; }, fixedMax: 100, right: 52 });
    setText($('cvNetV'), (last(hist.net) >= 0 ? '+' : '') + fmt(last(hist.net)) + ' €/s');
    setText($('cvPowV'), fmtKw(last(hist.dem)) + ' / ' + fmtKw(last(hist.sup)));
    setText($('cvEffV'), Math.floor(last(hist.eff)) + ' %');
  }

  /* ---------- Sauvegarde locale et cloud ---------- */
  function saveNow() {
    try { localStorage.setItem(KEY, E.serialize(S)); } catch (e) { /* stockage indisponible */ }
  }
  function loadLocal() {
    try { return E.load(localStorage.getItem(KEY)); } catch (e) { return E.newState(); }
  }

  function setCloud(state) {
    cloud.state = state;
    var c = $('cloud');
    c.className = 'cloud' + (state === 'ok' ? ' ok' : state === 'err' ? ' err' : '');
    c.hidden = state === 'off';
    c.textContent = state === 'ok' ? 'Cloud' : state === 'err' ? 'Cloud hors ligne' : state === 'wait' ? 'Cloud…' : 'Local';
    var info = state === 'off'
      ? 'La partie est enregistrée sur cet appareil. Pour la transférer vers un autre appareil, exportez-la ici puis importez-la là-bas. Attention : la version installée sur l\u2019écran d\u2019accueil a sa propre sauvegarde, distincte de celle de Safari.'
      : 'La partie est enregistrée automatiquement dans le cloud, liée à votre compte : elle suit vos appareils. Une copie reste aussi dans ce navigateur.';
    setText($('cloudInfo'), info);
  }

  function adopt(c, msg) {
    S = c; wallSig = ''; conSig = ''; saveNow();
    toast(msg);
    refresh(true);
  }

  function cloudWrite(force) {
    if (!cloud.ref || cloud.busy || (!cloud.ready && !force)) return Promise.resolve();
    if (!force && cloud.lastEA === S.earnedAll && cloud.lastP === S.prestiges) return Promise.resolve();
    cloud.busy = true;
    var ea = S.earnedAll, p = S.prestiges;
    return cloud.ref.set({ save: E.serialize(S), at: Date.now() }).then(function () {
      cloud.lastEA = ea; cloud.lastP = p; cloud.busy = false; setCloud('ok');
    }, function () { cloud.busy = false; setCloud('err'); });
  }

  function onCloudSnap(snap) {
    var pending = snap.metadata && snap.metadata.hasPendingWrites;
    if (pending) return;
    var fromCache = !!(snap.metadata && snap.metadata.fromCache);
    if (snap.exists) {
      var data = snap.data() || {};
      var c = E.load(data.save);
      if (E.isAhead(c, S)) { adopt(c, 'Progression synchronisée depuis le cloud'); cloud.lastEA = c.earnedAll; cloud.lastP = c.prestiges; }
      if (!fromCache) { cloud.ready = true; setCloud('ok'); }
    } else if (!fromCache) {
      cloud.ready = true; setCloud('ok');
      cloudWrite(true);
    }
  }

  function cloudInit() {
    var use = window.claude && window.claude.use;
    if (!use) { setCloud('off'); return; }
    setCloud('wait');
    Promise.all([use.call(window.claude, 'user'), use.call(window.claude, 'db')]).then(function (r) {
      var user = r[0], db = r[1];
      if (!user || !db) { setCloud('off'); return; }
      return user.id().then(function (id) {
        if (!id) { setCloud('off'); return; }
        cloud.ref = db.doc('data/users/' + id + '/save');
        cloud.ref.onSnapshot(onCloudSnap, function () { setCloud('err'); });
      });
    }).catch(function () { setCloud('off'); });
  }

  /* ---------- Événements ---------- */
  function twoStep(btn, label, confirmLabel, action) {
    var timer = 0;
    btn.addEventListener('click', function () {
      if (btn.classList.contains('confirm')) {
        clearTimeout(timer); btn.classList.remove('confirm'); btn.textContent = label; action();
      } else {
        btn.classList.add('confirm'); btn.textContent = confirmLabel;
        timer = setTimeout(function () { btn.classList.remove('confirm'); btn.textContent = label; }, 4000);
      }
    });
  }

  function showEnding() {
    var en = S.end; if (!en) return;
    var rows = [['Temps de jeu', fmtTime(en.playTime)], ['Migrations de campus', fmt(en.prestiges)], ['Gagné au total', fmt(en.earnedAll) + ' €'],
      ['Succès obtenus', en.ach + ' / ' + E.ACHIEVEMENTS.length], ['Contrats remplis', fmt(en.contracts)], ['Incidents réglés', fmt(en.events)], ['Jobs lancés à la main', fmt(en.clicks)]];
    var box = $('endStats'); box.innerHTML = '';
    rows.forEach(function (r) { var d = mk('div', 'kv'); d.appendChild(mk('span', '', r[0])); d.appendChild(mk('b', 'num', r[1])); box.appendChild(d); });
    $('endShare').textContent = 'Partager mon score'; $('ending').hidden = false; $('endBtn').focus();
  }
  function hideEnding() { $('ending').hidden = true; }
  var TUTO_KEY = 'salle-blanche-tuto';
  function showTuto() { $('tuto').hidden = false; $('tutoBtn').focus({ preventScroll: true }); $('tuto').querySelector('.endcard').scrollTop = 0; }
  function hideTuto() { $('tuto').hidden = true; try { localStorage.setItem(TUTO_KEY, '1'); } catch (e) { /* stockage indisponible */ } }

  function wire() {
    var hzTimer = 0, hzb = $('hzBtn');
    hzb.addEventListener('click', function () {
      if (S.end) { showEnding(); return; }
      if (hzb.classList.contains('confirm')) {
        clearTimeout(hzTimer); hzb.classList.remove('confirm');
        if (E.buyHorizon(S)) { saveNow(); cloudWrite(true); refresh(true); showEnding(); }
      } else {
        hzb.classList.add('confirm'); hzb.textContent = 'Confirmer : ' + fmt(E.HORIZON.cost) + ' €';
        hzTimer = setTimeout(function () { hzb.classList.remove('confirm'); refresh(true); }, 4000);
      }
    });
    $('endBtn').addEventListener('click', hideEnding);
    $('tutoBtn').addEventListener('click', hideTuto);
    $('helpBtn').addEventListener('click', showTuto);
    $('tuto').addEventListener('click', function (ev) { if (ev.target === $('tuto')) hideTuto(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { hideEnding(); hideTuto(); if (!$('news').hidden) hideNews(); } });
    Array.prototype.forEach.call(document.querySelectorAll('.gi[data-ic]'), function (e) { e.innerHTML = I.svg(e.dataset.ic, 13); });
    Array.prototype.forEach.call($('nav').children, function (b) {
      b.querySelector('.ni').innerHTML = I.svg(b.dataset.ic, 22);
      b.addEventListener('click', function () { showTab(b.dataset.tab); });
    });
    buildSeg('seg1'); buildSeg('seg2'); refreshSeg();
    buildRows(); buildUps(); buildTogs(); buildMargin(); buildAch(); buildCon(); buildCampus();
    var sb = $('sndBtn');
    var sndUi = function () { sb.setAttribute('aria-pressed', String(!SND.muted())); sb.setAttribute('aria-label', SND.muted() ? 'Activer le son' : 'Couper le son'); };
    sb.addEventListener('click', function () { SND.toggle(); sndUi(); SND.play('good'); });
    sndUi();
    $('shareBtn').addEventListener('click', function () { share($('shareMsg')); });
    $('endShare').addEventListener('click', function () { share(this); });
    $('ver').addEventListener('click', showNews);
    $('newsBtn').addEventListener('click', hideNews);
    $('news').addEventListener('click', function (ev) { if (ev.target === $('news')) hideNews(); });
    $('warnGo').addEventListener('click', function () { showTab('infra'); });

    $('job').addEventListener('click', function (e) {
      var v = E.click(S);
      SND.play('tick');
      var f = mk('span', 'float num', '+' + fmt(v));
      var r = this.getBoundingClientRect();
      var x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
      f.style.left = Math.max(8, Math.min(r.width - 60, x - 14)) + 'px'; f.style.top = (y - 10) + 'px';
      this.appendChild(f); setTimeout(function () { f.remove(); }, 800);
      refresh(false);
    });
    $('event').addEventListener('click', function () {
      if (E.takeBoost(S)) { SND.play('good'); toast('Pic de demande : revenus ×' + E.BOOST_MULT + ' pendant ' + E.boostDuration(S) + ' s'); }
      refresh(false);
    });
    $('incBtn').addEventListener('click', function () {
      if (E.resolveIncident(S)) { SND.play('good'); toast('Incident réglé'); }
      refresh(true);
    });
    $('incDeg').addEventListener('click', function () { if (E.degradeIncident(S)) toast('Mode dégradé activé'); refresh(true); });
    $('incRisk').addEventListener('click', function () {
      var r = E.riskIncident(S);
      if (r === 'ok') { SND.play('good'); toast('Réparation réussie'); }
      else if (r === 'fail') { SND.play('alert'); toast('Réparation ratée : l\u2019incident repart'); }
      saveNow(); refresh(true);
    });

    var pb = $('pBtn'), pTimer = 0;
    pb.addEventListener('click', function () {
      if (!destSite) return;
      if (!pb.classList.contains('confirm')) {
        pb.classList.add('confirm'); setT(pb, 'Confirmer : la salle repart de zéro');
        pTimer = setTimeout(function () { pb.classList.remove('confirm'); refresh(true); }, 4000);
        return;
      }
      clearTimeout(pTimer); pb.classList.remove('confirm');
      var g = E.prestige(S, destSite);
      if (g) { destSite = null; wallSig = ''; conSig = ''; SND.play('good'); toast('Campus ' + E.SITES[S.site].name + ' : +' + g + ' Tier'); saveNow(); cloudWrite(true); showTab('salle'); }
    });
    $('bExport').addEventListener('click', function () {
      var raw = E.serialize(S), box = $('saveBox');
      box.value = raw; box.focus(); box.select();
      var done = function (ok) { $('saveMsg').textContent = ok ? 'Sauvegarde copiée dans le presse-papiers.' : 'Copiez le texte ci-dessus pour conserver votre partie.'; };
      try { navigator.clipboard.writeText(raw).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });
    $('bImport').addEventListener('click', function () {
      var v = $('saveBox').value.trim();
      if (!v) { $('saveMsg').textContent = 'Collez d\u2019abord une sauvegarde.'; return; }
      try {
        var o = JSON.parse(v);
        if (!o || typeof o !== 'object' || typeof o.cash !== 'number') throw new Error('x');
        S = E.load(v); wallSig = ''; conSig = ''; saveNow(); cloudWrite(true);
        $('saveMsg').textContent = 'Sauvegarde importée.'; refresh(true);
      } catch (e) { $('saveMsg').textContent = 'Sauvegarde illisible. Vérifiez que le texte est complet.'; }
    });
    twoStep($('bReset'), 'Tout effacer', 'Confirmer', function () {
      S = E.newState(); wallSig = ''; conSig = ''; saveNow(); cloudWrite(true);
      $('saveBox').value = ''; $('saveMsg').textContent = 'Partie réinitialisée.'; refresh(true);
    });

    document.addEventListener('visibilitychange', function () { if (document.hidden) { saveNow(); cloudWrite(false); } else lastT = Date.now(); });
    window.addEventListener('pagehide', function () { saveNow(); cloudWrite(false); });
  }

  /* ---------- Boucle ---------- */
  function handleMessages() {
    E.drain(S).forEach(function (m) {
      if (m.t === 'incident') SND.play('alert'); else if (m.t === 'offer') SND.play('ping'); else if (m.t === 'ach' || m.t === 'contract-done') SND.play('good');
      if (m.t === 'ach') { var a = E.achById[m.id]; toast('Succès : ' + a.name + ' (+' + Math.round(E.ACH_BONUS * 100) + ' % de revenus)'); }
      else if (m.t === 'incident') toast('Incident : ' + E.INCIDENTS[m.id].name);
      else if (m.t === 'offer') toast('Pic de demande : touchez le bandeau');
      else if (m.t === 'contract-done') toast('Contrat rempli : ' + m.client + ', +' + fmt(m.reward) + ' €');
      else if (m.t === 'contract-fail') toast('Contrat perdu : ' + m.client);
      else if (m.t === 'contract-offer') toast('Nouvelle offre dans Missions');
    });
  }

  function loop() {
    var now = Date.now(), dt = (now - lastT) / 1000;
    lastT = now;
    if (document.hidden) return;   // onglet masqué ou écran verrouillé : le jeu est en pause
    if (dt < 0) dt = 0;
    if (dt > 10) {
      // l'application était en pause (écran verrouillé, onglet masqué) : le temps ne compte pas
    } else {
      var d = E.tick(S, dt);
      histIn -= dt;
      if (histIn <= 0) { histIn = 4; sampleHistory(d); }
    }
    handleMessages();
    pumpToast(dt);
    saveIn -= dt; if (saveIn <= 0) { saveIn = 8; saveNow(); }
    cloud.writeIn -= dt; if (cloud.writeIn <= 0) { cloud.writeIn = 30; cloudWrite(false); }
    refresh(false);
    chartIn -= dt;
    if (tab === 'campus' && chartIn <= 0) { chartIn = 1; drawCharts(); }
  }

  function start(data) {
    var h = window.claude && window.claude.hot;
    S = data && data.save ? E.load(data.save) : loadLocal();
    wire();
    if (h && h.snapshot) h.snapshot(function () { return { save: E.serialize(S) }; });
    lastT = Date.now();
    try {
      if (!localStorage.getItem(TUTO_KEY) && !(S.earnedAll > 0)) { showTuto(); localStorage.setItem(SEEN_KEY, VERSION); }
      else if (localStorage.getItem(SEEN_KEY) !== VERSION) showNews();
    } catch (e) { /* ignoré */ }
    setCloud('off');
    showTab('salle');
    cloudInit();
    setInterval(loop, 100);
  }

  var hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(function (d) { start(d || {}); });
  else start({});
})();
