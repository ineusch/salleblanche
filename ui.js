/* Uptimopolis : interface. Chaque vue renvoie du HTML, morph() ne modifie que ce qui a changé. */
(function () {
  'use strict';
  const T = window.T, E = window.Engine3, SND = window.Sound, VERSION = '0.27.1', OLD = 'salle-blanche-v1', PREFS = window.Prefs;
  let ls = null; try { ls = window.localStorage; } catch (e) { /* stockage interdit */ }
  const DB = window.Store(ls || { getItem: () => null, setItem: () => { throw new Error('stockage'); }, removeItem: () => {}, key: () => null, length: 0 }, E), KEY = DB.KEY;
  const $ = id => document.getElementById(id), svg = (n, s) => window.Icons.svg(n, s || 18);
  const APP = window.Native || null;   // présent seulement dans l'app iPhone et iPad, voir app/native.js
  const wide = window.matchMedia('(min-width: 740px)');
  let S = null, D = null, A = [], NT = 0, OTH = [], tab = 'home', sub = 'srv', qty = 1, sheet = null, site = null, arm = null, saveMsg = '', shareMsg = '', hid = null, saveOk = true;

  /* ---------- Formats ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const UN = ['', '\u00a0k', '\u00a0M', T('\u00a0Md'), '\u00a0T', '\u00a0Qa'];
  function fmt(v) {
    const neg = v < 0; v = Math.abs(v); if (!isFinite(v)) return '0';
    let i = 0; while (v >= 999.5 && i < UN.length - 1) { v /= 1000; i++; }
    const dg = i === 0 ? (v < 10 && v % 1 ? 1 : 0) : v < 10 ? 2 : v < 100 ? 1 : 0;
    return (neg ? '\u2212' : '') + T.dec(v.toFixed(dg)) + UN[i];
  }
  const cap = v => fmt(v) + '\u00a0u/s', EN = T.code === 'en', PC = EN ? '%' : '\u00a0%', eur = v => EN ? (v < 0 ? '\u2212' : '') + '€' + fmt(Math.abs(v)).replace('\u00a0', '') : fmt(v) + (Math.abs(v) >= 999.5 ? '' : '\u00a0') + '€', pct = v => Math.round(v * 100) + PC, pctf = v => Math.floor(v * 100 + 1e-6) + PC;
  const kw = v => v >= 1e6 ? fmtn(v / 1e6) + '\u00a0GW' : v >= 1000 ? fmtn(v / 1000) + '\u00a0MW' : fmtn(v) + '\u00a0kW';
  const pt1 = v => T.dec((Math.floor(v * 10 + 1e-6) / 10).toFixed(1));
  const fmtn = v => T.dec((v < 10 ? v.toFixed(1) : v.toFixed(0)).replace('.0', ''));
  const dur = t => { t = Math.max(0, Math.ceil(t)); if (t < 60) return t + '\u00a0s'; const m = Math.floor(t / 60); if (m < 60) return m + T('\u00a0min') + (t % 60 && m < 10 ? '\u00a0' + String(t % 60).padStart(2, '0') : ''); return Math.floor(m / 60) + '\u00a0h' + (m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''); };
  const pl = n => n > 1 || EN && n === 0 ? 's' : '';
  const btn = (a, i, html, cls, dis, extra) => `<button type="button" class="${cls == null ? 'b' : cls}" data-a="${a}" data-i="${esc(i == null ? '' : i)}"${dis ? ' disabled' : ''}${extra || ''}>${html}</button>`;
  const trk = (r, cls) => `<div class="trk"><i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, r * 100)).toFixed(1)}%"></i></div>`;
  const fi = f => `<span class="fi f-${f}">${svg(f, 15)}</span>`;

  /* ---------- Mise à jour minimale du DOM ---------- */
  const typo = t => EN ? t.replace(/[ \u00a0]:(?=[\s<\u00a0]|$)/g, ':') : t;
  function morph(el, html) { html = typo(html).replace(/ ([?:!%])(?=[\s<.,)]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ rép\./g, '\u00a0rép.'); if (el._h === html) return; el._h = html; const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
  function kids(a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) { const yn = y.nextSibling; if (!x) a.appendChild(y); else { const xn = x.nextSibling; node(x, y); x = xn; } y = yn; }
    while (x) { const xn = x.nextSibling; if (!(x.classList && x.classList.contains('fl'))) a.removeChild(x); x = xn; }
  }
  function node(x, y) {
    if (x.dataset && y.dataset && x.dataset.k && x.dataset.k === y.dataset.k) return;   // dessin inchangé : on n'y touche pas
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { x.parentNode.replaceChild(y, x); return; }
    if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
    for (const at of Array.from(x.attributes)) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of Array.from(y.attributes)) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.nodeName === 'TEXTAREA') return;
    if (x.nodeName === 'INPUT') { const v = y.getAttribute('value'); if (x.value !== v) x.value = v; return; }
    kids(x, y);
  }

  /* ---------- Déblocage progressif ---------- */
  const showInfra = () => S.ch > 1 || S.obj.o2, showRech = () => S.ch > 1 || S.obj.o3, showCli = () => S.ch > 1 || S.obj.o5;
  const slots = () => E.conAll(S) < D.m.cslots;
  const net = () => !!S.camps, camps = () => S.camps.map((c, i) => ({ i, on: i === S.cur, site: i === S.cur ? S.site : c.site, con: i === S.cur ? S.con : c.con, voc: i === S.cur ? S.voc : c.voc, d: A[i] })), nm = x => E.SITES[x].name;
  const specs = () => Object.keys(S.mast).filter(k => E.mastery(S, k).choice);
  const openRes = () => E.RES.filter(r => E.resState(S, r, D.L) === 'open');

  /* ---------- En-tête ---------- */
  // les trois jauges additionnent tous les campus ; un campus qui déborde seul est signalé
  const RK = { power: ['kw', 'supply'], cool: ['kw', 'cool'] }, gx = (d, k) => k === 'racks' ? [Math.min(d.m.slots, Math.ceil(d.racks - 1e-6)), d.m.slots] : [d[RK[k][0]], d[RK[k][1]]];
  const vCamps = () => T`<div class="seg camps" role="group" aria-label="Campus affiché">${camps().map(c => btn('focus', c.i, nm(c.site) + (c.d.eff < 0.999 || c.con.some(x => c.d.ratio[x.id] < 0.999) ? T('<span class="dot" aria-label="problème"></span>') : ''), '', false, ` aria-pressed="${c.on}"`)).join('')}</div>`;
  const camps1 = () => net() ? camps() : [{ i: 0, site: S.site, d: D }];
  function vTop() {
    const g = (id, name) => {
      const v = A.map(d => gx(d, id)), a = v.reduce((x, y) => x + y[0], 0), h = v.reduce((x, y) => x + y[1], 0), r = a / h, rk = id === 'racks', bad = rk ? [] : camps1().filter((c, i) => v[i][0] > v[i][1] * 1.0001).map(c => nm(c.site));
      return btn('sheet', id, `<span class="r sp"><span>${name}${bad.length && net() ? svg('warn', 13) : ''}</span><span class="n">${rk ? a + '/' + h : (net() && wide.matches ? `<span class="mut">${kw(a)} / ${kw(h)}</span> ` : '') + pctf(Math.min(9.99, r))}</span></span>${trk(r, rk ? 'w0' : r > 1 || bad.length ? 'c' : r > 0.9 ? 'w' : '')}<span class="vh">${net() ? T(', tous campus') : ''}${bad.length ? T(', dépassement : ') + bad.join(', ') : ''}${T(', voir le détail')}</span>`, 'g g-' + id);
    };
    const mark = '<svg class="mk" viewBox="64 40 384 458" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M348.900 162.200A158 158 0 1 1 163.100 162.200" stroke="#d98410" stroke-width="56" transform="translate(0 14)"/><path d="M348.900 162.200A158 158 0 1 1 163.100 162.200" stroke="#ffc53a" stroke-width="56"/><path d="M198.800 333L256 366V116L198.800 83Z" fill="#ee5a1e"/><path d="M256 366L313.200 333V83L256 116Z" fill="#a83a0e"/><path d="M256 116L313.200 83L256 50L198.800 83Z" fill="#ffab6b"/><path d="M211.400 130.300L242.300 148.100M211.400 180.300L226.900 189.200M211.400 230.300L242.300 248.100" stroke="#fff" stroke-width="21"/></svg>', star = '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.600 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" fill="#ff9d1c"/></svg>';
    return `<div class="r sp hd"><h1 class="vh">Uptimopolis</h1><div class="wm"><span class="logo">${window.LOGO}</span>${btn('sheet', 'net', T`${mark}<span><span class="n big">${eur(S.cash)}</span><span class="n nt ${NT < 0 ? 'neg' : ''}">${NT >= 0 ? '+' : ''}${eur(NT)}/s</span></span><span class="vh">, voir le détail</span>`, 'purse')}</div><span class="r">${S.ch > 1 ? btn('sheet', 'rep', star + `<span class="vh">${T('Réputation')} </span><span class="n">${D.L}</span>`, 'sq') : ''}<span class="stk">${btn('sheet', 'set', svg('gear', 20), 'sq', false, T(' aria-label="Réglages"'))}${btn('sheet', 'aide', '<b>?</b>', 'sq', false, ` aria-label="${T('Aide')}"`)}</span></span></div>
      ${S.ch === 1 ? vGoal() : ''}${net() && tab === 'salle' && !wide.matches ? vCamps() : tab === 'home' && hzPage() ? vHsub() : ''}
      ${net() ? `<div class="gs g2">${btn('sheet', 'caps', `<span class="vh">${T('Capacité de tous vos campus, voir le détail')}</span>` + vTotal('top'), 'g gc')}<div class="ge">${g('power', T('Énergie'))}${g('cool', T('Froid'))}</div></div>` : `<div class="gs">${g('power', T('Énergie'))}${g('cool', T('Froid'))}${g('racks', T('Baies'))}</div>`}`;
  }

  // cap du chapitre 1, visible dans tous les onglets
  function vGoal() {
    const all = E.WORKS.filter(w => w.ch === 1), left = all.filter(w => !S.ups[w.id]), w = left[0], r = w ? Math.min(1, S.cash / w.cost) : 1;
    return T`<div class="goal"><div class="r sp sm"><span class="nw">Vers le campus : <b>${Math.min(all.length, all.length - left.length + 1)}/${all.length}</b></span><span class="n">${!w ? T('tout est payé') : r >= 1 ? eur(w.cost) + T(' : prêt') : eur(w.cost) + (NT > 0 ? T(', dans ') + dur((w.cost - S.cash) / NT) : '')}</span></div>${trk(r)}</div>`;
  }
  // chantier du chapitre : des tranches, chacune avec son avantage immédiat
  function vWorks() {
    if (S.ch > 1 || !S.obj.o6 || S.done) return ''; const all = E.WORKS.filter(w => w.ch === 1);
    const n = all.filter(w => S.ups[w.id]).length, fin = 0, left = all.filter(w => !S.ups[w.id]), w = left[0];
    if (!w && D.L >= fin) return '';
    // une seule tranche à la fois : la prochaine, puis le nom de la suivante
    const ttl = T('premier campus'), op = w && E.workOpen(S, w, D.L), can = w && S.cash >= w.cost;
    if (wide.matches) return T`<section class="card works ${can && op ? 'key' : ''}"><div class="r sp"><h2>Grand chantier : ${ttl}</h2><span class="n sm mut">${n} / ${all.length}</span></div>${op ? `<p class="sm wx"><b>${w.name}</b> : ${T.low(w.eff)}.</p>` + (can ? btn('work', w.id, T`<span>Financer</span><span class="n">${eur(w.cost)}</span>`, 'b k') : `<div class="r sp sm"><b class="n">${eur(w.cost)}</b><span class="mut">${NT > 0 ? T('dans ') + dur((w.cost - S.cash) / NT) : ''}</span></div>${trk(S.cash / w.cost)}`) : T`<p class="sm warnc">Il faut la réputation ${w ? w.rep : fin} (vous : ${D.L}).</p>`}</section>`;
    return T`<section class="card works ${can && op ? 'key' : ''}"><h2>Grand chantier : ${ttl}</h2><div class="r sp"><h3>${w ? w.name : T('Travaux terminés')}</h3><span class="n sm">${n} / ${all.length}</span></div>${trk(n / all.length)}
      ${w ? `<p class="sm mut" style="margin-top:8px">${w.eff}.</p>` : ''}${op ? btn('work', w.id, T`<span>Financer</span><span class="n">${eur(w.cost)}${!can && NT > 0 ? T(', dans ') + dur((w.cost - S.cash) / NT) : ''}</span>`, can ? 'b k' : 'b', !can) : ''}
      ${w && !op || !w ? T`<p class="sm warnc" style="margin-top:8px">Il faut la réputation ${w ? w.rep : fin} (vous : ${D.L}).</p>` : left[1] ? T`<p class="sm mut" style="margin-top:8px">Ensuite : ${left[1].name}, ${eur(left[1].cost)}.</p>` : D.L < fin ? T`<p class="sm mut" style="margin-top:8px">Il faudra aussi la réputation ${fin}.</p>` : ''}</section>`;
  }
  // chapitre 2 : provoquer soi-même une panne pour prouver sa réserve
  function vTest() {
    if (S.ch !== 2 || !S.obj.c3 || S.done || S.inc && S.inc.id === 'test') return '';
    const good = E.testOk(S), why = !S.con.length ? T('Il faut au moins un contrat en cours.') : S.inc ? T('Attendez la fin de la panne en cours.') : S.drillIn > 0 ? T('Prochain test possible dans ') + dur(S.drillIn) + '.' : S.con.some(c => c.grace > 0) ? T('Attendez la mise en service du dernier contrat.') : '';
    return T`<section class="card"><h2>Test de résilience</h2><p class="sm mut">${pct(E.TEST_SEV)} d\u2019énergie et de froid en moins pendant ${E.DRILL_T} secondes. Si vos contrats tiennent : +${fmtn(E.DRILL_REP * E.REP_X)} points de réputation.</p>${why ? `<p class="sm warnc" style="margin-top:8px">${why}</p>` : `<p class="sm ${good ? 'good' : 'bad'}" style="margin-top:8px">${good ? T('Votre réserve suffit.') : T('Votre réserve ne suffit pas : renforcez l\u2019énergie ou le froid.')}</p>${btn('test', '', arm === 'test' ? T('Confirmer : tester malgré le risque') : T('Lancer le test'), good ? 'b c' : 'b d c')}`}</section>`;
  }
  // chapitre 4 : horloge locale, prix de l'énergie et batterie du campus affiché
  const hh = h => EN ? (Math.floor(h) % 12 || 12) + (Math.floor(h) % 24 < 12 ? '\u00a0am' : '\u00a0pm') : Math.floor(h) + '\u00a0h', xp = v => '×' + T.dec(v.toFixed(1));
  const stars = c => '★'.repeat(c.star) + '☆'.repeat(3 - c.star), fxOf = c => E.ROLES[c.role].fx + (c.role === 'tech' || c.role === 'energy' ? ' ' : ' +') + pct(E.mgrFx(c, D.m));
  const face = c => window.Scene.portrait(c.role, c.name);
  // un responsable : portrait, métier, étoiles ; tout le détail est dans sa fiche
  const vMan = c => btn('sheet', 'man:' + c.id, `${face(c)}<b>${esc(c.name.split(' ')[0])}</b><span class="sm mut">${E.ROLES[c.role].short}</span><span class="stars" aria-hidden="true">${stars(c)}</span>${E.canTrain(c) ? T('<span class="up">promotion</span>') : `<span class="sm mut">${T('niveau ')}${c.lvl}</span>`}<span class="vh">, ${E.ROLES[c.role].name}, ${fxOf(c)}</span>`, 'who');
  function vEnergy() {
    if (S.ch < 4) return '';
    const h = E.hourAt(S), p = E.priceAt(S), pk = E.inPeak(h), fit = E.batFit(D), ch = E.chief(S, 'energy'), r = D.store ? S.chg / D.store : 0, bc = S.bat < 20 ? E.batCost(S) : 0, W = 300, X = v => (v / 24 * W).toFixed(1), Y = v => (46 - v / 2.4 * 42).toFixed(1);
    let pts = ''; for (let i = 0; i <= 48; i++) pts += X(i / 2) + ',' + Y(E.curve(i / 2)) + ' ';
    return T`<section class="card"><h2>Énergie : ${nm(S.site)}</h2><div class="r sp"><h3>Il est ${hh(h)}, prix <span class="${p > 1.4 ? 'bad' : p < 0.7 ? 'good' : ''}">${xp(p)}</span></h3><span class="sm ${pk ? 'bad' : 'mut'}">${pk ? T('pointe du soir, encore ') + dur((E.PEAK[1] - h) * E.HOUR) : T('pointe dans ') + dur(E.toPeak(S))}</span></div>
      <svg class="day" viewBox="0 0 ${W} 60" role="img" aria-label="Prix de l\u2019électricité sur 24 heures, pointe de 18 h à 21 h"><rect x="${X(18)}" y="0" width="${X(3)}" height="47" class="pk"/><polyline points="${pts}"/><line x1="${X(h)}" x2="${X(h)}" y1="0" y2="47"/><circle cx="${X(h)}" cy="${Y(p)}" r="4"/><text x="0" y="58">0 h</text><text x="${X(12)}" y="58" text-anchor="middle">12 h</text><text x="${X(19.5)}" y="58" text-anchor="middle">pointe</text></svg></section>
      <section class="card"><h2>Batterie</h2>${S.bat ? T`<div class="r sp sm" style="margin-top:8px"><span>Batterie <b>${pct(r)}</b>${D.dis > 0 ? T(', se vide') : D.chg > 0 ? T(', se charge') : ''}</span><span class="${fit >= 1 ? 'good' : 'bad'}">${fit >= 1 ? T('assez grande pour la pointe') : T('couvre ') + pctf(fit) + T(' de la pointe')}</span></div>${trk(r, r < 0.2 ? 'w' : '')}
      ${ch ? T`<p class="sm mut opt2" style="margin-top:8px">Pilotée par ${esc(ch.name)}.</p>${tog('bat', T('Achat automatique des modules'))}<p class="sm mut">${!S.auto.bat ? T('Vous achetez les modules vous-même.') : S.bat >= 20 ? T('Nombre maximal de modules atteint.') : fit >= 1.1 ? T('Rien à acheter : la batterie suffit.') : T('Il achètera dès que vous aurez trois fois le prix.')} Ce réglage vaut pour tous les campus.</p>` : T`<div class="seg" role="group" aria-label="Batterie" style="margin:10px 0 0">${[['in', T('Charger')], ['idle', T('Attendre')], ['out', T('Vider')]].map(x => btn('bmode', x[0] + ':' + S.cur, x[1], '', false, ` aria-pressed="${S.bmode === x[0]}"`)).join('')}</div>`}` : T('<p class="sm mut" style="margin-top:8px">Une batterie se charge la nuit et couvre la pointe du soir.</p>')}
      ${bc && (fit < 1.15 || !S.bat) ? btn('bat', S.cur, `<span>${S.bat ? T('Ajouter un module') : T('Installer une batterie')}</span><span class="n">${eur(bc)}</span>`, S.cash >= bc ? 'b' : 'b', S.cash < bc) : ''}${S.st.shed ? T`<p class="sm mut opt2" style="margin-top:8px">Effacements réussis : ${S.st.shed}, dont ${S.streak} d\u2019affilée.</p>` : ''}</section>`;
  }
  // cumul de toutes les salles : puissance de calcul par métier, et ce qu'elle devient
  // mode : 'top' pour l'en-tête, 'in' pour la fenêtre, sinon une carte
  function vTotal(mode) {
    if (S.ch < 2 || !A.some(d => d.nsrv)) return '';
    const t = (k, f) => A.reduce((a, d) => a + (f ? (d[k][f] || 0) : d[k]), 0), all = E.FAM.reduce((a, f) => a + t('avail', f), 0), load = t('load'), green = load > 0 ? A.reduce((a, d) => a + d.green * d.load, 0) / load : 0;
    const row = f => { const v = t('avail', f), x = Math.max(v, 1e-9), c = t('res', f), h = t('hzw', f), m = A.reduce((a, d) => a + d.spot[f].sold, 0), w = y => (y / x * 100).toFixed(1); return `<div class="trow f-${f}">${fi(f)}<span class="sm">${E.FAMILIES[f].name}</span><span class="trk"><i class="s1" style="width:${w(c)}%"></i>${h ? `<i class="s4" style="width:${w(h)}%"></i>` : ''}<i class="s2" style="width:${w(m)}%"></i><i class="s3" style="width:${w(Math.max(0, v - c - h - m))}%"></i></span><span class="n sm">${v > 0 ? cap(v) : T('aucun')}</span></div>`; };
    if (mode === 'top') return E.FAM.map(row).join('');
    const h = T`<div class="r sp"><h3>Puissance de calcul</h3><span class="n totv">${cap(all)}</span></div>${E.FAM.map(row).join('')}<div class="lg f-web" style="margin-top:8px">${[['s1', T('Contrats')]].concat(t('hzRev') > 0 ? [['s4', T('Horizon')]] : [], [['s2', T('Marché')], ['s3', T('Invendu')]]).map(v => `<span><i class="${v[0]}"></i>${v[1]}</span>`).join('')}</div><div class="cells c4"><span><b class="n">${t('nsrv')}</b>serveurs</span><span><b class="n">${kw(load)}</b>consommés</span><span><b class="n">${pctf(green)}</b>décarboné</span></div>`;
    return mode === 'in' ? h : `<section class="card"><h2>${net() ? T('Toutes vos salles') : T('Votre salle')}</h2>${h}</section>`;
  }
  // ouverture du troisième campus
  // le chantier du chapitre : tranches payées, prochaine tranche, réputation à atteindre
  function project() {
    if (S.ch < 2 || S.ch > 4 || S.done) return null; const all = E.WORKS.filter(w => w.ch === S.ch), left = all.filter(w => !S.ups[w.id]), w = left[0], fin = finRep();
    return { n: all.length - left.length, all: all.length, w, fin, op: !!w && E.workOpen(S, w, D.L), can: !!w && S.cash >= w.cost, rep: w ? w.rep || 0 : fin, o: (l => [l.filter(x => S.obj[x.id]).length, l.length])(E.OBJ.filter(x => x.ch === S.ch && !x.gate)) };
  }
  // dans le bandeau : où en est le chapitre, en deux jauges et une ligne
  function vAim() {
    const p = project(); if (!p) return ''; const g = (a, x, y) => `<span><span class="r sp"><span>${a}</span><b class="n">${x}/${y}</b></span>${trk(x / y, x >= y ? '' : 'a')}</span>`, t = p.w && NT > 0 ? (p.w.cost - S.cash) / NT : 0;
    return `<div class="aimg">${g(T('Tranches'), p.n, p.all)}${g(T('Réputation'), Math.min(D.L, p.fin), p.fin)}</div>${p.w ? `<p class="nxt">${T('Prochaine tranche : ')}<b>${eur(p.w.cost)}</b>${!p.op ? T(', à la réputation ') + p.rep : p.can ? '' : t > 0 && t < 5400 ? T(', dans ') + dur(t) : ''}</p>` : ''}`;
  }
  function advCard(adv, soft) {
    const t = adv.tip, c = t && t.cost, cls = adv.lvl === 'bad' ? 'bad' : adv.lvl === 'warn' ? 'warn' : adv.lvl === 'good' ? 'goodk' : '';
    return `<section class="card adv ${cls}"><h2>${soft && !cls.includes('w') && cls !== 'bad' ? T('À faire maintenant') : adv.lvl === 'good' ? T('La suite') : adv.lvl === 'info' && adv.k === 'market' ? T('Conseil') : T('Ce qui vous freine')}${net() && (t && (t.act === 'buy' || t.act === 'swap') || ['lack', 'eco', 'power', 'cool', 'racks', 'grow'].includes(adv.k) || adv.k === 'big' && S.big && S.big.st === 'prep') ? ' : ' + nm(S.site) : ''}</h2><div class="r ad">${t && (t.act === 'buy' || t.act === 'swap') && E.byId[t.id] ? E.byId[t.id].g === 'srv' ? window.Scene.thumb(E.byId[t.id].f, E.byId[t.id].gen) : `<span class="fi big-fi f-${E.byId[t.id].g}">${svg(t.id, 24)}</span>` : ''}<div class="gr st1"><h3>${esc(adv.title)}</h3><p class="sm mut">${esc(adv.text)}</p></div></div>${t ? btn(t.act === 'tab' ? 'go' : t.act, t.id, `<span>${esc(t.label)}</span>${c != null ? `<span class="n">${c > S.cash && NT > 0 ? T('dans ') + dur((c - S.cash) / NT) : eur(c)}</span>` : ''}`, 'b k', c != null && c > S.cash) : ''}</section>`;
  }
  // une seule chose à faire à la fois : d'abord ce qui casse, puis ce qui fait avancer le chapitre, puis le conseil, enfin ce qu'on attend
  function vNow(adv, o) {
    const p = project(), card = (h, t, x, more, key) => `<section class="card now ${key ? 'key' : ''}"><h2>${h}</h2><h3>${t}</h3><p class="sm mut">${x}</p>${more}</section>`, own = adv && !['work', 'save'].includes(adv.k) ? adv : null;
    if (own && own.lvl === 'bad') return S.inc ? '' : advCard(own, true);
    if (p && p.op && p.can) return card(T('À faire maintenant'), p.w.name, p.w.eff + '.', btn('work', p.w.id, T`<span>Financer</span><span class="n">${eur(p.w.cost)}</span>`, 'b k'), true);
    if (net() && S.camps.length < E.MAX_CAMP && E.campReady(S) && S.cash >= E.CAMP_COST) return card(T('À faire maintenant'), T('Ouvrir un troisième campus'), T('Il vendra à son propre marché, avec ses propres baies.'), btn('sheet', 'open', T`<span>Choisir le site</span><span class="n">${eur(E.CAMP_COST)}</span>`, 'b k'), true);
    if (own && own.tip) return advCard(own, true);
    if (p && p.w && p.op) return card(T('En attendant'), T('Vous économisez pour la suite'), p.w.name + T(' : ') + T.low(p.w.eff) + '.', trk(S.cash / p.w.cost) + `<p class="r sp sm mut mt"><span>${eur(S.cash)}</span><span>${eur(p.w.cost)}</span></p>`);
    if (p && D.L < p.rep) { const r = E.repProgress(S); return card(T('En attendant'), T`Montez à la réputation ${D.L + 1}`, (p.w ? T`La prochaine tranche s\u2019ouvre à ${p.rep}.` : T`Le chapitre se termine à ${p.rep}.`) + ' ' + T('La réputation monte avec les contrats honorés et les pannes absorbées.'), trk(r.cur / r.need) + `<p class="r sp sm mut mt"><span>${(x => x > 1 ? T`encore ${x} points` : T('encore 1 point'))(Math.max(1, Math.ceil(r.need - r.cur)))}</span><span>${T('niveau ')}${D.L + 1}</span></p>` + (E.fairOn(S) ? fairBtn('b') : '')); }
    // tranches et réputation acquises : il ne reste que les objectifs
    if (p && !p.w && o && !o.gate) return card(T('Dernière étape'), o.name, o.tip, '', true);
    return own ? advCard(own, true) : '';
  }
  // objectif du moment, en une ligne ; ils sont tous nécessaires pour finir le chapitre
  function vBonus(o, gate) {
    if (!o || gate || o.gate) return ''; const ob = E.OBJ.filter(x => x.ch === S.ch && !x.gate), n = ob.filter(x => S.obj[x.id]).length, p = o.p(S, D), r = Math.max(0, p[0] / p[1]), f = o.time ? dur : v => fmt(Math.floor(v * 10) / 10), left = E.missing(S, o.id);
    return btn('sheet', 'path', `<span class="gr"><span class="sm mut">${T`Objectifs : ${n} sur ${ob.length} atteints`}${o.cash ? ' · +' + eur(o.cash) : ''}</span><b>${o.name}</b></span><span class="n sm">${o.id === 'c8' ? pctf(r) : f(Math.min(p[0], p[1])) + ' / ' + f(p[1])}</span>${trk(r)}`, 'li obj') + (left.length ? T`<p class="sm warnc" style="margin-top:4px">Reste à faire : ${left.map(nm).join(', ')}.</p>` : '') + drillBtn(o.id);
  }

  /* ---------- Vue d'ensemble ---------- */
  // objectif d'exercice de bascule : accès direct à la fiche du campus qui reste à faire
  function drillBtn(id) {
    if (!(id === 'd4' || id === 'd7') || !net() || !D.m.relay) return '';
    const left = E.missing(S, id), i = left.length ? camps().find(q => q.site === left[0]).i : S.cur;
    return btn('sheet', 'camp:' + i, T`<span>Préparer l\u2019exercice : ${nm(camps()[i].site)}</span><span aria-hidden="true">›</span>`, 'b o');
  }
  // avancement : les cinq chapitres, le but du chapitre, et l'objectif en cours
  const AIM = ['', T('Ouvrir votre premier campus'), T('Financer un deuxième campus'), T('Bâtir le centre de pilotage mondial'), T('Obtenir la licence d\u2019opérateur mondial'), T('Achever le calcul du siècle')];
  const finRep = () => S.ch === 2 ? E.FINAL.rep : S.ch === 3 ? E.FINAL3.rep : S.ch === 4 ? E.FINAL4.rep : 0;
  // la carte : une parcelle par campus, plus le chantier du chapitre qui monte avec les tranches payées
  const plots = {};   // dessins déjà faits, pour ne pas les recalculer à chaque rafraîchissement
  function vMap() {
    const size = d => { const r = d.racks; return r < 12 ? 0 : r < 40 ? 1 : r < 90 ? 2 : 3; }, tiles = [], wk = E.WORKS.filter(w => w.ch === S.ch), nw = wk.filter(w => S.ups[w.id]).length;
    const tile = (o, name, l1, l2, act) => { const k = esc(JSON.stringify(o)); tiles.push(`<button type="button" class="tile" ${act}><span data-k="${k}">${plots[k] || (plots[k] = window.Scene.plot(o))}</span><b>${name}</b><span class="n">${l1}</span><span class="${l2[0]}">${l2[1]}</span></button>`); };
    (net() ? camps() : [{ i: 0, site: S.site, con: S.con, voc: S.voc, d: D, on: true }]).forEach(c => {
      const inc = !net() || c.on ? S.inc : S.camps[c.i].inc, cut = c.con.filter(x => c.d.ratio[x.id] < 0.999).length, low = c.d.eff < 0.999 && !c.d.helped, n = c.con.length, fam = c.voc || E.FAM.reduce((a, f) => c.d.cap[f] > c.d.cap[a] ? f : a, 'web');
      const st = inc && (inc.id === 'drill' || inc.id === 'test') ? ['warnc', T('exercice')] : cut ? ['bad', cut + T(' en coupure')] : low ? ['bad', T('service à ') + pctf(c.d.eff)] : inc ? ['warnc', c.d.helped ? T('panne relayée') : T('en panne')] : ['mut', S.ch === 1 && !n ? c.d.nsrv + T(' serveur') + (pl(c.d.nsrv)) : n ? n + T(' contrat') + (pl(n)) : T('aucun contrat')];
      tile({ site: c.site, size: size(c.d), voc: fam, bad: !!(cut || low) }, c.site === 'home' ? T('Votre salle') : nm(c.site), (c.d.net >= 0 ? '+' : '') + eur(c.d.net) + '/s', st, net() ? `data-a="sheet" data-i="camp:${c.i}"` : 'data-a="go" data-i="salle"');
    });
    if (wk.length && !S.done) { const l = { 1: T('Campus'), 2: T('2ᵉ campus'), 3: T('Pilotage'), 4: T('Licence') }[S.ch], w = wk.find(x => !S.ups[x.id]); tile({ site: '', build: nw / wk.length }, l, S.ch === 1 ? nw + ' / ' + wk.length : '', ['mut', T('en chantier')], `data-a="${S.ch === 1 && w && vWorks() ? 'works' : 'sheet'}" data-i="path"`); }
    return `<div class="map n${tiles.length}">${tiles.join('')}</div>`;
  }
  function vBand() {
    const ob = E.OBJ.filter(x => x.ch === S.ch), n = ob.filter(x => S.obj[x.id]).length, full = S.done ? 1 : 0;
    return `<div class="band">${btn('sheet', 'path', T`<span class="r sp"><span class="sm mut">Chapitre ${S.ch} sur ${E.CHAPTERS.length} : ${S.ch > 4 ? T('Horizon') : T.low(E.CHAPTERS[S.ch - 1].name)}</span><span class="sm mut">parcours ›</span></span><span class="chs" aria-hidden="true">${E.CHAPTERS.map(c => `<i><i style="width:${c.n < S.ch || full && c.n === S.ch ? 100 : c.n === S.ch ? (n / ob.length * 100).toFixed(0) : 0}%"></i></i>`).join('')}</span><h3 aria-level="2">${S.done && S.ch > 4 ? T('Horizon achevé : ') + MEDAL[S.done.medal] : AIM[S.ch]}</h3>`, 'chap')}${vMap()}${vAim()}</div>`;
  }
  function vChapter(o, gate) {
    const ob = E.OBJ.filter(x => x.ch === S.ch), n = ob.filter(x => S.obj[x.id]).length, fin = finRep(); let h = '';
    if (o && !gate && !(o.gate && S.ch > 1)) {
      const p = o.p(S, D), r = Math.max(0, p[0] / p[1]), f = o.time ? dur : v => fmt(Math.floor(v * 10) / 10), left = E.missing(S, o.id);
      h += T`<section class="card"><div class="r sp"><h2>Objectif ${n + 1} sur ${ob.length}</h2>${fin ? `<span class="sm ${D.L >= fin ? 'good' : 'mut'}">${T('réputation ')}${D.L} / ${fin}</span>` : ''}</div><div class="r sp"><h3>${o.name}</h3><span class="n sm">${o.id === 'c8' ? pctf(r) : f(Math.min(p[0], p[1])) + ' / ' + f(p[1])}</span></div>${trk(r)}<p class="sm mut tip" style="margin-top:6px">${o.tip}</p>${left.length ? T`<p class="sm warnc" style="margin-top:4px">Reste à faire : ${left.map(nm).join(', ')}.</p>` : ''}${drillBtn(o.id)}</section>`;
    }
    return h;
  }
  /* ---------- Chapitre 5 : Horizon ---------- */
  const MEDAL = ['', T('bronze'), T('argent'), T('or')], MEDM = ['', T('de bronze'), T('d\u2019argent'), T('d\u2019or')];
  const hzTab = () => wide.matches && S.ch > 4 && !S.done && !!S.hz;
  // résumé dans la colonne de gauche ; le détail est dans l'onglet Horizon
  // sur téléphone, Ensemble se partage en deux au dernier chapitre : le résumé, et Horizon
  let hsub = 'sum';
  const hzPage = () => !wide.matches && S.ch > 4 && !S.done && !!S.hz && vHorizon();
  const vHsub = () => `<div class="seg camps" role="group" aria-label="${T('Rubrique')}">${[['sum', T('Résumé')], ['hz', T('Horizon')]].map(x => btn('hsub', x[0], x[1], '', false, ` aria-pressed="${hsub === x[0]}"`)).join('')}</div>`;
  function vRace() {
    const z = S.hz, me = E.hzMe(S), d = me - z.riv, st = z.ph >= 5 ? ['good', T('Assemblage final')] : Math.abs(d) < 0.05 ? ['mut', T('Au coude à coude')] : d > 0 ? ['good', T('Vous menez')] : ['bad', T('Ostral mène')], n = v => T.dec(Math.min(5, v).toFixed(1));
    return `<section class="card list">${btn('tab', 'hz', `${window.Scene.rival(d > 0.05 ? 'lose' : d < -0.05 ? 'win' : 'eq')}<span class="gr"><b class="${st[0]}">${st[1]}</b><span class="sm mut">${T('phase ')}${Math.min(5, z.ph + 1)}${T(' sur 5')} · ${n(me)}${T(' contre ')}${n(z.riv)}</span></span><span aria-hidden="true">›</span>`, 'li go')}</section>`;
  }
  function vHorizon() {
    if (S.ch < 5 || S.done) return ''; const z = S.hz, P = E.HZ, p = P[z.ph], me = z.ph + (z.on ? Object.keys(p.mix).reduce((a, f) => a + E.hzFrac(S, f) * p.mix[f], 0) : 0), sc = S.cash >= E.slowCost(S);
    const lane = (n, v, c) => `<div class="lane"><span class="sm">${n}</span><span class="chs" aria-hidden="true">${P.map((x, i) => `<i><i class="${c}" style="width:${Math.max(0, Math.min(100, (v - i) * 100)).toFixed(1)}%"></i></i>`).join('')}</span><span class="n sm">${T.dec(Math.min(5, v).toFixed(1))}</span></div>`;
    const mix = f => `<span class="r">${fi(f)}<b>${E.FAMILIES[f].name}</b></span>`; let h;
    if (z.ph < 5) {
      const rate = z.on ? E.hzRate(S, A) : {}, eta = z.on ? E.hzEta(S, A) : 0, nd = E.hzNeed(S), tr = A.reduce((a, d) => a + Object.keys(nd).reduce((b, f) => b + (d.rsv[f] || 0) * E.FAMILIES[f].price, 0), 0), got = tr > 0 ? A.reduce((a, d) => a + Object.keys(nd).reduce((b, f) => b + (d.hzw[f] || 0) * E.FAMILIES[f].price, 0), 0) / tr : 1, k = E.HZ_CP * D.m.hzcp;
      h = T`<section class="card ${z.on ? '' : 'key'}"><div class="r sp"><h2>Horizon, phase ${z.ph + 1} sur 5</h2>${btn('sheet', 'hz', T('comment ça marche ›'), 'more')}</div><div class="r sp"><h3>${p.name}</h3>${z.on ? `<span class="n sm">${isFinite(eta) ? T('environ ') + dur(eta) : T('à l\u2019arrêt')}</span>` : ''}</div><p class="sm mut">${p.desc}</p>`;
      h += Object.keys(p.mix).map(f => { const r = z.on ? E.hzFrac(S, f) : 0; return `<div class="hzl f-${f}"><div class="r sp">${mix(f)}<span class="n sm">${!z.on ? pct(p.mix[f]) + T(' du travail') : r >= 1 ? T('terminé') : pctf(r) + ' · ' + cap(rate[f] || 0)}</span></div>${z.on ? `<div class="trk cp" style="--k:${(k * 100).toFixed(0)}%"><i style="width:${(r * 100).toFixed(1)}%"></i></div>` : ''}</div>`; }).join('');
      if (!z.on) h += T`<p class="sm mut" style="margin-top:8px">Préparez vos salles pour ces métiers, puis lancez. Ostral, lui, n\u2019attend pas.</p>` + btn('hzgo', '', T('Lancer la phase'), 'b k c');
      else h += T`<p class="sm mut" style="margin:10px 0 6px">Part de votre capacité réservée à Horizon</p><div class="seg" role="group" aria-label="Part réservée à Horizon" style="margin:0">${[0, 0.25, 0.5, 0.75, 1].map(v => btn('share', v, v ? pct(v) : T('Rien'), '', false, ` aria-pressed="${z.share === v}"`)).join('')}</div>${z.share ? T`<div class="kv" style="margin-top:4px"><span>Rendement de la capacité réservée</span><span class="n ${E.hzEff(S) < 1 ? 'warnc' : 'good'}">${pct(E.hzEff(S))}</span></div>` : ''}${got < 0.97 && z.share > 0 ? T`<p class="sm warnc" style="margin-top:8px">Horizon reçoit ${pctf(got)} de sa réserve : des contrats signés avant occupent le reste. Elle se remplira quand ils se termineront.</p>` : ''}`;
      const nx = P[z.ph + 1]; if (nx) h += T`<p class="sm" style="margin-top:8px">Ensuite, ${nx.name} : ${Object.keys(nx.mix).map(f => E.FAMILIES[f].name + ' ' + pct(nx.mix[f])).join(', ')}.</p>`;
    } else if (z.fin) h = T`<section class="card key"><h2>Horizon</h2><div class="r sp"><h3>Assemblage final en cours</h3><span class="n">${dur(E.FIN.t - z.fin.t)}</span></div>${trk(z.fin.t / E.FIN.t)}<p class="sm mut" style="margin-top:8px">Une panne touche chaque campus à son tour. Tenez jusqu\u2019au bout.</p>`;
    else if (z.ok) return '';
    else {
      const l = E.finCheck(S), ok = l.every(x => x.ok), busy = S.inc || OTH.length;
      h = T`<section class="card key"><h2>Horizon</h2><h3>Assemblage final</h3><p class="sm mut">Deux minutes. Une panne grave frappe chaque campus à son tour, et votre réserve doit tout absorber.</p>${l.map(x => `<div class="kv"><span>${nm(x.site)}</span><span class="n ${x.ok ? 'good' : 'bad'}">${x.ok ? T('prêt') : (x.g === 'power' ? T('énergie') : T('froid')) + ' +' + pct(Math.max(0, x.have)) + T(', il faut +') + pct(x.need)}</span></div>`).join('')}${z.finIn > 0 ? T`<p class="sm warnc" style="margin-top:8px">Nouvel essai possible dans ${dur(z.finIn)}.</p>` : busy ? T('<p class="sm warnc" style="margin-top:8px">Attendez la fin de la panne en cours.</p>') : btn('fin', '', arm === 'fin' ? T('Confirmer : lancer malgré le risque') : T('Lancer l\u2019assemblage'), ok ? 'b k c' : 'b d c')}`;
    }
    h += '</section>';
    const lead = me - z.riv, first = z.ph < 5 && z.riv < z.ph + 1;
    return (wide.matches ? '<div class="two">' : '') + h + (wide.matches ? '<div>' : '') + T`<section class="card"><div class="r race">${window.Scene.rival(lead > 0.05 ? 'lose' : lead < -0.05 ? 'win' : 'eq')}<div class="gr"><h2>La course contre Ostral</h2><span class="st3 ${Math.abs(lead) < 0.05 ? 'mut' : lead > 0 ? 'good' : 'bad'}">${z.ph >= 5 ? z.won + T(' phases gagnées sur 5') : Math.abs(lead) < 0.05 ? T('au coude à coude') : lead > 0 ? (E.rivalRush(S) && !(z.slow > 0) ? T('vous menez, Ostral accélère') : T('vous menez')) : T('Ostral mène')}</span></div></div>${lane(T('Vous'), me, '')}${lane(T('Ostral'), z.riv, 'rv')}<div class="kv" style="margin-top:8px"><span>Retours en arrière</span><span class="n ${z.back > 3 ? 'bad' : ''}">${z.back}${z.back > 3 ? T(', plus d\u2019or possible') : T(' (3 au plus pour l\u2019or)')}</span></div><div class="kv"><span>Médaille encore possible</span><span><b>${MEDAL[E.medalMax(S)]}</b></span></div>${z.ph < 5 ? `<p class="sm mut" style="margin-top:8px">${first ? T('Finir cette phase avant lui double la récompense.') : T('Il a déjà fini cette phase. Prenez de l\u2019avance sur la suivante.')}</p>` : ''}${z.ph < 5 && z.riv < 5 ? (z.slow > 0 ? T`<p class="sm good">Campagne en cours : Ostral ralenti pendant ${dur(z.slow)}.</p>` : z.slowIn > 0 ? T`<p class="sm mut">Prochaine campagne possible dans ${dur(z.slowIn)}.</p>` : btn('slow', '', T`<span>Campagne de communication<small class="blk">ralentit Ostral pendant 3 min</small></span><span class="n">${eur(E.slowCost(S))}</span>`, sc ? 'b' : 'b o', !sc)) : ''}</section>` + (wide.matches ? vTotal() + '</div></div>' : '');
  }
  /* ---------- Chapitre 4 : course à la licence et très grands contrats ---------- */
  const laneN = (n, v, c, k) => `<div class="lane"><span class="sm">${n}</span><span class="chs" aria-hidden="true">${Array.from({ length: k }, (x, i) => `<i><i class="${c}" style="width:${Math.max(0, Math.min(100, (v - i) * 100)).toFixed(1)}%"></i></i>`).join('')}</span><span class="n sm">${T.dec((Math.floor(Math.min(k, v) * 10 + 1e-6) / 10).toFixed(1))}</span></div>`;
  function licSt() { const me = E.licMe(S), d = me - S.lic.riv; return { me, d, cls: Math.abs(d) < 0.05 ? 'mut' : d > 0 ? 'good' : 'bad', face: d > 0.05 ? 'lose' : d < -0.05 ? 'win' : 'eq', t: Math.abs(d) < 0.05 ? T('Au coude à coude') : d > 0 ? T('Vous menez') : T('Ostral mène') }; }
  function vLic(li) {
    if (!E.licLive(S)) return ''; const x = licSt(), n = v => T.dec((Math.floor(v * 10 + 1e-6) / 10).toFixed(1));
    const h = `${btn('sheet', 'lic', `${window.Scene.rival(x.face)}<span class="gr"><b class="${x.cls}">${x.t}</b><span class="sm mut">${T('licence')} · ${n(x.me)}${T(' contre ')}${n(S.lic.riv)}${T(' sur 4')}</span></span><span aria-hidden="true">›</span>`, 'li go')}`; return li ? h : `<section class="card list">${h}</section>`;
  }
  function licBody() {
    const z = S.lic, x = licSt(), next = E.paid(S, 4)[0] + 1, c = E.slowCost(S), can = S.cash >= c;
    return `<div class="r race">${window.Scene.rival(x.face)}<div class="gr"><span class="st3 ${x.cls}">${x.t}${x.d > 0 && E.licRush(S) && !(z.slow > 0) ? T(', il accélère') : ''}</span><p class="sm mut">${T`Prochaine tranche à gagner : la ${next}ᵉ`}</p></div></div>${laneN(T('Vous'), x.me, '', 4)}${laneN(T('Ostral'), z.riv, 'rv', 4)}` +
      `<p class="sm" style="margin-top:12px">${T('Ostral demande lui aussi la licence d\u2019opérateur mondial. Chaque tranche que vous financez avant lui vous rapporte de l\u2019argent et de la réputation. Arriver après lui ne bloque rien : il y a une licence pour chacun.')}</p>` +
      `<div class="orule"><p class="sm"><b class="good">${T('Pour le ralentir')}</b><br>${T('Prenez-lui des clients, honorez de très grands contrats, ou lancez une campagne.')}</p><p class="sm"><b class="bad">${T('Attention')}</b><br>${T('S\u2019il est distancé, il accélère.')}</p></div>` +
      kv(T('Tranches gagnées avant lui'), z.won + ' / 3') + (z.slow > 0 ? T`<p class="sm good" style="margin-top:8px">Campagne en cours : Ostral ralenti pendant ${dur(z.slow)}.</p>` : z.slowIn > 0 ? T`<p class="sm mut" style="margin-top:8px">Prochaine campagne possible dans ${dur(z.slowIn)}.</p>` : btn('slow', '', T`<span>Campagne de communication<small class="blk">ralentit Ostral pendant 3 min</small></span><span class="n">${eur(c)}</span>`, can ? 'b' : 'b o', !can));
  }
  // un très grand contrat : les trois campus, le métier que chacun doit fournir, et ce qui est prêt
  function vBig() {
    const b = S.big; if (!b || S.ch !== 4) return ''; const l = E.bigList(S, A), run = b.st === 'run', ok = l.filter(x => x.r > 0.999).length;
    const row = x => `<div class="bigr f-${x.f}">${fi(x.f)}<span class="gr"><span class="r sp"><b>${nm(x.site)}</b><span class="n sm ${x.r > 0.999 ? 'good' : run ? 'bad' : 'mut'}">${x.r > 0.999 ? T('prêt') : pctf(x.r) + T(' de ') + cap(x.v)}</span></span>${trk(x.r, x.r > 0.999 ? '' : run ? 'c' : 'w')}</span>${x.r > 0.999 || b.st === 'offer' ? '' : btn('bigat', x.i, `${T('Aller')}<span class="vh"> ${nm(x.site)}</span>`, 'pill')}</div>`;
    const gain = `<div class="kv"><span>${T('À la fin')}</span><span class="n good">+${eur(E.bigCash(S))}, +${fmtn(E.bigRep(S, D.m))}${T(' réputation')}</span></div>`;
    return `<section class="card bigc ${b.st === 'offer' ? 'key' : ''}"><div class="r sp"><h2>${T('Très grand contrat')}</h2><span class="n sm ${!run && b.t < 40 ? 'warnc' : 'mut'}">${run ? T('encore ') + dur(E.BIG.run - b.run) : (b.st === 'offer' ? T('réponse dans ') : T('à préparer en ')) + dur(b.t)}</span></div><h3>${esc(b.client)}</h3><p class="sm mut">${b.st === 'offer' ? T('Il veut vos trois campus à la fois, chacun pour un métier. Si vous acceptez, la capacité lui est réservée.') : run ? T`Tenez les trois campus ensemble. Coupure tolérée : ${dur(Math.max(0, E.BIG.tol - b.down))}.` : T`${ok} campus sur 3 prêts. Le contrat commence dès que les trois le sont.`}</p>${run ? trk(b.run / E.BIG.run) : ''}${l.map(row).join('')}${gain}` +
      (b.st === 'offer' ? `<div class="bs">${btn('bigGo', '', T('Accepter'), 'b k c')}${btn('bigNo', '', T('Refuser'), 'b o c')}</div>` : run ? '' : btn('bigNo', '', arm === 'bigNo' ? T('Confirmer : abandonner') : T('Abandonner, sans pénalité'), 'lnk')) + '</section>';
  }
  const bigRow = () => S.big && S.ch === 4 ? btn('tab', 'clients', `<span>${T('Très grand contrat')} <span class="n sm mut">${S.big.st === 'run' ? T('en cours') : dur(S.big.t)}</span></span><span aria-hidden="true">›</span>`, 'li go bigl') : '';
  function foot() {
    return btn('job', '', T`<span>Lancer un job</span><span class="n">+${eur(E.clickValue(S, D))}</span>`, S.ch > 1 ? 'b job' : 'b k job');
  }
  function vHome() {
    const adv = S._adv, o = E.current(S), gate = E.gateReady(S), hz = hzPage(); if (hz && hsub === 'hz') return hz; let h = vBand();
    if (gate === 'move') h += T`<section class="card key"><h2>Fin du chapitre 1</h2><h3>Votre premier campus vous attend</h3><p class="mut sm">Tout est payé. Vos équipements seront repris à moitié prix.</p>${btn('sheet', 'bilan', T('Voir le bilan du chapitre'), 'b k c')}</section>`;
    if (gate === 'final') h += T`<section class="card key"><h2>Fin du chapitre 2</h2><h3>Votre deuxième campus est prêt</h3><p class="mut sm">Le premier continue de tourner. Vous pilotez désormais un réseau.</p>${btn('sheet', 'bilan', T('Voir le bilan du chapitre'), 'b k c')}</section>`;
    if (gate === 'end3') h += T`<section class="card key"><h2>Fin du chapitre 3</h2><h3>Le centre de pilotage mondial est achevé</h3>${btn('sheet', 'bilan', T('Voir le bilan du chapitre'), 'b k c')}</section>`;
    if (gate === 'end4') h += T`<section class="card key"><h2>Fin du chapitre 4</h2><h3>La licence mondiale est à vous</h3>${btn('sheet', 'bilan', T('Voir le bilan du chapitre'), 'b k c')}</section>`;
    if (gate === 'end5') h += T`<section class="card key"><h2>Fin du chapitre 5</h2><h3>Le calcul du siècle est achevé</h3><p class="mut sm">Les trois campus ont tenu. Le monde attend le résultat.</p>${btn('final', '', T('Découvrir le résultat'), 'b k c')}</section>`;
    if (S.done && S.ch > 4) h += T`<section class="card"><h2>Partie libre</h2><p class="sm mut">Horizon est achevé. Continuez sans limite, ou repartez plus fort.</p>${btn('sheet', 'end', T('Résultat et Nouvelle partie +'), 'b o c')}</section>`;
    const big = wide.matches, todo = todos();
    if (S.ch > 1) {
      const row = (bigRow() ? [bigRow()] : []).concat(big && todo.length > 1 ? [btn('sheet', 'todo', T`<span>${todo.length} décisions en attente</span><span aria-hidden="true">›</span>`, 'li go')] : todo), bonus = vBonus(o, gate);
      h += (gate ? '' : vNow(adv, o)) + (hz || hzTab() ? vRace() : wide.matches ? '' : vLic()) + (bonus || row.length ? `<section class="card list side"><h2>${T('En parallèle')}</h2>${wide.matches && !gate ? vLic(1) : ''}${bonus}${row.join('')}</section>` : '');
      if (!big || innerHeight > 1000) h += vFx(); h += big || net() ? '' : vTotal(); return h + foot();
    }
    h += vChapter(o, gate) + (big ? hzTab() ? vRace() : '' : vHorizon());
    const wk = vWorks(), same = wk && adv && (adv.k === 'work' || adv.k === 'save'); if (same) h += wk;
    if (adv && !same && !(tutoOn() && S.tuto === 0) && (big || adv.k !== 'hz' && !(adv.k === 'fin' && adv.tip && adv.tip.act === 'fin')) && !(S.inc && adv.lvl === 'bad')) {
      h += advCard(adv);
    }
    if (!big || innerHeight > 1000) h += vFx();
    h += (big ? '' : vTotal()) + (same ? '' : wk);
    if (todo.length) h += big && todo.length > 1 ? `<section class="card list">${btn('sheet', 'todo', T`<span>${todo.length} décisions en attente</span><span aria-hidden="true">›</span>`, 'li go')}</section>` : `<section class="card list">${big ? '' : T('<h2>Décisions en attente</h2>')}${todo.join('')}</section>`;
    return h + foot();
  }
  function todos() {
    const todo = [];
    if (showCli() && S.offers.length && slots() && !(wide.matches && S.big && S.ch === 4)) todo.push(btn('tab', 'clients', T`<span>${S.offers.length > 1 ? S.offers.length + T(' clients attendent') : T('Un client attend')} une réponse</span><span aria-hidden="true">›</span>`, 'li go'));
    specs().forEach(k => todo.push(btn('sheet', 'spec:' + k, T`<span>Choisir la spécialité : ${E.byId[k].name}</span><span aria-hidden="true">›</span>`, 'li go')));
    if (E.fairOn(S) && !(S.fairIn > 0) && S.cash >= E.fairCost(S, D) * 1.5) todo.push(btn('tab', 'clients', T('<span>Organiser une journée portes ouvertes</span><span aria-hidden="true">›</span>'), 'li go fairl'));
    const doc = openRes().find(r => r.alt && r.cost <= S.cash); if (doc) todo.push(btn('tab', 'rech', T`<span>Doctrine à trancher : ${T.low(doc.doc)}</span><span aria-hidden="true">›</span>`, 'li go'));
    if (net()) camps().forEach(c => { if (!c.voc) todo.push(btn('voc1', c.i, T`<span>Choisir la vocation : ${nm(c.site)}</span><span aria-hidden="true">›</span>`, 'li go')); });
    return todo;
  }
  // état du campus affiché : ce qu'il vend, ses contrats, ses baies
  function vCampus() {
    let h = wide.matches ? '' : vTest();
    if (D.nsrv) {
      h += `<section class="card${net() ? ' duoc' : ''}"><h2>${net() ? T('Capacité : ') + nm(S.site) : T('Votre capacité')}</h2>${E.FAM.filter(f => D.cap[f] > 0 || E.famOpen(S, f)).map(f => {
        const x = D.spot[f], tot = Math.max(D.avail[f], 1e-9), hz = D.hzw[f] || 0, up = S.surge && S.surge.f === f;
        return btn('sheet', 'fam:' + f, `<span class="r sp"><span class="r">${fi(f)}<b>${E.FAMILIES[f].name}</b>${up ? T`<span class="chip k">Prix +50\u00a0% · ${dur(S.surge.t)}</span>` : S.ch > 1 ? T`<span class="sm mut">prix ${pct(S.mkt[f])}</span>` : ''}</span><span class="n sm">${D.cap[f] ? cap(D.avail[f]) : T('aucun serveur')}</span></span>${D.cap[f] ? `<span class="trk"><i class="s1" style="width:${(D.res[f] / tot * 100).toFixed(1)}%"></i>${hz ? `<i class="s4" style="width:${(hz / tot * 100).toFixed(1)}%"></i>` : ''}<i class="s2" style="width:${(x.sold / tot * 100).toFixed(1)}%"></i><i class="s3" style="width:${Math.max(0, (x.rest - x.sold) / tot * 100).toFixed(1)}%"></i></span><span class="lg">${[['s1', T('Contrats'), D.res[f]]].concat(hz ? [['s4', T('Horizon'), hz]] : [], [['s2', T('Marché'), x.sold], ['s3', T('Invendu'), Math.max(0, x.rest - x.sold)]]).filter(v => !hz || v[2] / tot >= 0.005).map(v => `<span class="${v[0] === 's3' && v[2] / tot > 0.4 ? 'warnc' : ''}"><i class="${v[0]}"></i>${v[1]} <b class="n">${pct(v[2] / tot)}</b></span>`).join('')}</span>` : ''}`, 'fam f-' + f);
      }).join('')}</section>`;
    }
    return h || T('<section class="card"><p class="sm mut">Aucun serveur pour l\u2019instant.</p></section>');
  }
  // la salle dessinée : elle montre les vrais serveurs du campus et réagit aux pannes
  function vScene() {
    const rk = Math.min(D.m.slots, Math.ceil(D.racks - 1e-6)), cnt = g => E.INFRA.reduce((a, x) => a + (x.g === g ? S.owned[x.id] || 0 : 0), 0), nb = n => Math.min(3, 1 + Math.floor(n / 3)), inc = S.inc, hurt = inc && E.incHurts(S, D);
    const list = E.SERVERS.filter(b => S.owned[b.id] > 0).map(b => ({ id: b.id, f: b.f, gen: b.gen, n: S.owned[b.id] * E.mastFx(S, b.id).rack }));
    const state = inc && (inc.id === 'drill' || inc.id === 'test') ? 'power' : hurt ? inc.id : D.kw > D.supply * 1.001 ? 'power' : D.kw > D.cool * 1.001 ? 'cool' : 'ok', hit = inc && inc.id === 'srv' ? inc.f : '';
    const team = S.ch > 3 ? S.team.filter(x => x.at === S.cur).map(x => x.role) : [], o = { site: S.site, slots: D.m.slots, used: rk, list, fans: nb(cnt('cool')), cells: nb(cnt('power')), team, state, hit, label: T`Votre salle : ${rk} baies occupées sur ${D.m.slots}` };
    const key = JSON.stringify([o.site, o.slots, rk, list.map(x => x.id + ':' + x.n.toFixed(1)), o.fans, o.cells, team, state, hit]), at = document.querySelector('#view .scene');
    return `<div class="stage"><div class="scene" data-k="${esc(key)}">${at && at.dataset.k === key ? '' : window.Scene.draw(o)}</div>${D.nsrv ? `<span class="gain ${D.net < 0 ? 'neg' : ''}"><span class="n">${D.net >= 0 ? '+' : ''}${eur(D.net)}/s</span></span>` : T('<span class="gain">Votre salle est vide</span>')}${net() && wide.matches ? vCamps() : ''}</div>`;
  }
  /* ---------- Salle ---------- */
  function vSalle() {
    let h = vScene();
    if (!showInfra()) sub = 'srv'; if (sub === 'bat' && S.ch < 4) sub = 'power';
    if (showInfra()) h += T`<div class="seg" role="group" aria-label="Équipements">${[['etat', T('État')], ['srv', T('Serveurs')], ['power', T('Énergie')], ['cool', T('Froid')]].concat(S.ch > 3 ? [['bat', T('Batterie')]] : []).map(x => btn('sub', x[0], x[1], '', false, ` aria-pressed="${sub === x[0]}"`)).join('')}</div>`;
    if (sub === 'etat' && net() && wide.matches) return h + vCampus() + `<section class="card"><h2>${T('Campus')}</h2>${btn('sheet', 'camp:' + S.cur, `<span>${T('Demande locale et exercice de bascule')}</span><span aria-hidden="true">›</span>`, 'b o')}</section>`;
    if (sub === 'etat') return h + `<div class="two"><div>${vCampus()}</div><div>${wide.matches ? vTest() : ''}${net() ? T`<section class="card"><h2>Campus</h2>${btn('sheet', 'camp:' + S.cur, T`<span>Demande locale et exercice de bascule</span><span aria-hidden="true">›</span>`, 'b o')}</section>` : ''}</div></div>`;
    if (sub === 'bat') return h + '<div class="two">' + vEnergy() + '</div>';
    h += vShop() + (sub === 'srv' ? '' : '<div class="two"><div>' + vMargin(sub) + (wide.matches ? '</div><div>' : ''));
    const autos = [];
    if (sub === 'srv' && D.m.abSrv) autos.push(tog('srv', D.m.abGen ? T('Autoscaling complet des serveurs') : T('Autoscaling de vos modèles')), `<p class="sm mut">${{ infra: T('Il renforce d\u2019abord l\u2019énergie ou le froid.'), work: T('Il met de côté pour la prochaine tranche de la licence.'), big: T('Il garde les baies libres pour le très grand contrat.'), wait: T('Il attend l\u2019argent pour renforcer d\u2019abord l\u2019énergie ou le froid.'), eff: T('En pause : énergie ou froid insuffisant.'), cash: T('Il attend l\u2019argent du prochain achat utile.'), done: T('Rien d\u2019utile à acheter : le marché ou les baies sont saturés.'), gen: T('La suite utile est un nouveau modèle : installez-en un, il continuera avec.'), margin: T('Bloqué par la réserve visée : plus de place ou réserve d\u2019énergie et de froid insuffisante.') }[S._why] || T('Il achète ou remplace selon le meilleur gain.')}</p>`);
    if (sub !== 'srv' && D.m.abInf) autos.push(tog('inf', T('Provisionnement automatique')), sub === 'power' ? tog('green', T('Ne jamais acheter de turbine à gaz')) : '');
    if (autos.length) h += `<section class="card">${autos.join('')}${sub !== 'srv' ? T`<p class="sm mut" style="margin:8px 0 6px">${S.auto.inf ? vInf() : T('Réserve visée')}</p><div class="seg" style="margin:0">${[0, 0.2, 0.5, 0.8].map(v => btn('margin', v, v ? pct(v) : T('Aucune'), '', false, ` aria-pressed="${S.auto.margin === v}"`)).join('')}</div>` : ''}</section>`;
    return h + (sub === 'srv' ? '' : '</div></div>');
  }
  /* Achat au curseur : un métier, un modèle, une quantité. Le choix se place sur le conseil à l'ouverture, puis ne bouge plus tout seul. */
  const shop = { f: 'web', srv: null, power: null, cool: null, aim: true };
  const range = (g, f) => (g === 'srv' ? E.SERVERS.filter(b => b.f === f) : E.INFRA.filter(b => b.g === g)).filter(b => E.unlocked(S, b, D.L) || S.owned[b.id] > 0);
  const tipB = () => { const t = S._adv && S._adv.tip; return t && (t.act === 'buy' || t.act === 'swap') ? E.byId[t.id] : null; };
  function choose(b) { shop[b.g] = b.id; if (b.g === 'srv') shop.f = b.f; }
  // le modèle choisi à la main reste choisi d'un onglet à l'autre, jusqu'à ce qu'un modèle plus puissant arrive
  const picked = {}, kk = (g, f) => g === 'srv' ? 'srv:' + f : g;
  function pickB(b) { choose(b); const L = range(b.g, b.f); picked[kk(b.g, b.f)] = { id: b.id, top: L[L.length - 1].id }; }
  function kept(g, f, L) { const k = picked[kk(g, f)]; return k && L.length && L[L.length - 1].id === k.top && L.find(x => x.id === k.id) || null; }
  function chosen() {
    const t = tipB(); if (shop.aim) { shop.aim = false; const R = t ? range(t.g, t.f) : [], k = t && kept(t.g, t.f, R); if (t && t.g === sub && (tutoOn() || !k || R.indexOf(k) < R.indexOf(t))) choose(t); else shop[sub] = null; }
    const L = range(sub, shop.f); if (!L.length) { shop.f = 'web'; return chosen(); }
    let b = L.find(x => x.id === shop[sub]); if (!b) { b = kept(sub, shop.f, L) || (sub === 'srv' ? L.filter(x => E.cost(S, x, 1, D.m) <= S.cash && E.room(S, x, D) > 0) : L.filter(x => E.unlocked(S, x, D.L) && !(x.carbon === 1 && S.auto.green))).pop() || L[L.length - 1]; shop[sub] = b.id; }
    return { L, b, v: L.indexOf(b) };
  }
  let payK = '', payV = null, payT = 0;
  function payback(b, kind) { const k = b.id + kind + S.owned[b.id] + S.cur; if (k !== payK || S.play > payT) { payK = k; payT = S.play + 1; payV = E.options(S, D, b.id).find(o => o.kind === kind) || null; } return !payV || payV.gain <= 0 ? ['warnc', T('marché saturé')] : payV.all / payV.gain > 7200 ? ['warnc', T('remboursé en plus de 2 h')] : [payV.all / payV.gain < 900 ? 'good' : 'warnc', T('remboursé en ') + dur(payV.all / payV.gain)]; }
  // ce que fait le provisionnement, pour l'écran Énergie ou Froid
  function vInf() {
    if ((sub === 'power' ? D.rawSupply : D.rawCool) >= D.kw * (1 + S.auto.margin)) return T('Réserve visée : atteinte.');
    const x = E.infraBest(S, sub, D); return !x ? T('Réserve visée : plus d\u2019emplacement, une recherche en ajoute.') : x.wait ? T('Réserve visée : attend l\u2019argent pour ') + x.b.name + ' (' + eur(x.cost) + ').' : T('Réserve visée : prochain achat, ') + x.b.name + '.';
  }
  function vShop() {
    const { L, b, v } = chosen(), isS = b.g === 'srv', un = E.unlocked(S, b, D.L), rm = un ? E.room(S, b, D) : 0, mx = E.maxBuy(S, b, D), n = qty === 0 ? Math.max(1, mx) : Math.min(qty, Math.max(1, rm)), c = E.cost(S, b, n, D.m), sw = un ? E.swapPlan(S, b.id, qty === 0 ? 100 : qty, D) : null, own = S.owned[b.id] || 0, tip = tipB(), x = isS ? E.mastFx(S, b.id) : null, m = isS ? E.mastery(S, b.id) : null;
    const one = isS ? b.kw * x.kw * D.m.kw : b.kw * (b.id === 'pw2' ? E.SITES[S.site].solar : 1) * (b.g === 'cool' ? D.m.cool : 1), N = L.length, fams = isS ? E.FAM.filter(f => E.famOpen(S, f)) : [];
    let pay = null, fx;
    if (isS) { pay = payback(b, rm > 0 || !sw ? 'buy' : 'swap'); fx = `+${cap(b.cap * x.cap * D.m.cap * D.m.fam[b.f])}, <span class="${pay[0]}">${pay[1]}</span>`; }
    else fx = '+' + kw(one) + ', ' + (b.g === 'power' ? (b.carbon === null ? T('réseau local, ') + pct(1 - D.m.grid) + T(' décarboné') : b.carbon > 0.5 ? T('carboné') : T('décarboné')) : T('surcoût ') + pct(b.ovh));
    // ce que deviennent les jauges : achat si une place est libre, remplacement sinon
    const sn = Math.min(own, qty === 0 ? own : qty), sold = sn > 0 && arm === 'shop' + b.id + sn, buy = rm > 0, k = sold ? -sn : buy ? n : sw ? Math.max(1, sw.n) : 0, fr = !buy && sw && !sold ? sw.from : null, dk = isS ? k * one - (fr ? k * fr.kw * E.mastFx(S, fr.id).kw * D.m.kw : 0) : 0, up = isS ? 0 : k * one - (fr ? k * fr.kw * (fr.id === 'pw2' ? E.SITES[S.site].solar : 1) * (fr.g === 'cool' ? D.m.cool : 1) : 0);
    const ga = (l, p, q, txt) => `<span><span class="r sp"><span>${l}</span><b class="n ${q > 1.001 ? 'bad' : ''}">${txt || pctf(Math.min(9.99, q))}</b></span><span class="trk"><i style="width:${(Math.min(1, p, q) * 100).toFixed(1)}%"></i><i class="${q < p ? 'les' : 'add'}" style="width:${(Math.max(0, Math.min(1, Math.max(p, q)) - Math.min(1, p, q)) * 100).toFixed(1)}%"></i></span></span>`;
    const pw = D.kw / D.supply, cl = D.kw / D.cool, used = b.g === 'power' ? D.np : D.nc, slot = isS ? D.m.slots : D.m.islots, at = isS ? D.racks : used, to = at + (buy || sold ? k * (isS ? x.rack : 1) : 0);
    const prev = `<div class="cells prv">${isS || b.g === 'power' ? ga(T('Énergie'), pw, (D.kw + dk) / (D.supply + (b.g === 'power' ? up : 0))) : ''}${isS || b.g === 'cool' ? ga(T('Froid'), cl, (D.kw + dk) / (D.cool + (b.g === 'cool' ? up : 0))) : ''}${ga(isS ? T('Baies') : T('Emplacements'), at / slot, to / slot, Math.ceil(to - 1e-6) + '/' + slot)}</div>`;
    // trois boutons toujours à la même place ; un bouton inactif dit pourquoi
    const can = buy && c <= S.cash, ok2 = !!sw && sw.n > 0, wait = q => q <= S.cash ? eur(q) : NT > 0 ? T('dans ') + dur((q - S.cash) / NT) : T('trop cher');
    const B = (act, l, p, cls, dis, no) => btn('shop', act + ':' + b.id, `<span>${l}</span><span class="n">${p}</span>`, cls, dis, no ? ' data-no="1"' : ''), lock = un ? '' : T('verrouillé');
    const acts = `<div class="act"><div class="bs n3">${B('buy', T('Installer') + (buy && n > 1 ? ' ' + n : ''), lock || (buy ? wait(c) : isS ? T('salle pleine') : T('plus de place')), can ? 'b k' : 'b', !can, !buy)}${B('swap', T('Remplacer') + (sw && sw.n > 1 ? ' ' + sw.n : ''), lock || (sw ? wait(sw.cost) : T('rien d\u2019ancien')), ok2 ? buy ? 'b o' : 'b k' : 'b', !ok2, !sw)}${B('sell', (sold ? T('Confirmer') : T('Vendre')) + (sn > 1 ? ' ' + sn : ''), sn ? '+' + eur(b.cost * 0.25 * sn) : T('aucun ici'), sn ? 'b d' : 'b', !sn, !sn)}</div>${sold ? `<p class="sm bad">${isS ? T('Un contrat manquera de capacité.') : T('Il ne restera pas assez : vos serveurs ralentiront.')}</p>` : ''}</div>`;
    const nx = (isS ? E.SERVERS.filter(q => q.f === b.f && q.ch <= S.ch) : E.INFRA.filter(q => q.g === b.g)).find(q => !E.unlocked(S, q, D.L) && !S.owned[q.id]);
    return `<section class="card shop">${fams.length > 1 ? T`<div class="fams" role="group" aria-label="Métier">${fams.map(f => btn('fam', f, fi(f) + `<span>${E.FAMILIES[f].name}</span>`, '', false, ` aria-pressed="${shop.f === f}"`)).join('')}</div>` : ''}
      ${N > 1 ? T`<div class="lvl gen f-${isS ? b.f : b.g}" style="--n:${N};--p:${(v / (N - 1) * 100).toFixed(1)}%"><input type="range" data-r="gen" data-i="${b.g}" min="0" max="${N - 1}" step="1" value="${v}" aria-label="Modèle" aria-valuetext="${b.name}"><div class="stops">${L.map(q => btn('pick', q.id, `<span class="n">${S.owned[q.id] ? '×' + S.owned[q.id] : '0'}</span>`, '', false, ` aria-pressed="${q === b}" tabindex="-1" aria-label="${q.name} ${S.owned[q.id] ? '×' + S.owned[q.id] : '0'}"`)).join('')}</div></div>` : ''}
      <div class="fic">${btn('sheet', 'mast:' + b.id, `${isS ? window.Scene.thumb(b.f, b.gen) : `<span class="fi big-fi f-${b.g}">${svg(b.id, 26)}</span>`}<span class="gr"><b class="nm">${b.name}</b><span class="mut fx">${fx}</span>${isS && (own || m.lvl) ? `<span class="ms sm"><span class="mut">${T('Maîtrise ')}${m.lvl}${m.spec ? ' · ' + (m.spec === 'eco' ? T('sobre') : T('dense')) : ''}</span>${trk(m.lvl >= E.MAX_MAST ? 1 : m.cur / m.need)}</span>` : ''}</span><span class="n own">${own}</span><span class="mut" aria-hidden="true">›</span>`, 'row')}</div>
      <div class="pan">${prev}<div class="seg" role="group" aria-label="${T('Quantité')}">${[1, 10, 0].map(q => btn('qty', q, q ? '×' + q : T('Max'), '', false, ` aria-pressed="${qty === q}"`)).join('')}</div>${acts}</div>
      ${m && m.choice ? btn('sheet', 'spec:' + b.id, T('<span>Choisir la spécialité</span><span aria-hidden="true">›</span>'), 'b o') : ''}
      <div class="r sp sm hint">${tip && tip.id !== b.id ? btn('aim', '', T`<b>Conseil : ${tip.name}</b> ›`, 'more') : tip ? `<span class="good">${T('C\u2019est l\u2019achat conseillé')}</span>` : '<span></span>'}${nx ? `<span class="mut">${nx.name} : ${nx.rep > D.L ? T('réputation ') + nx.rep : T('bientôt')}</span>` : ''}</div></section>`;
  }
  const tog = (k, l) => btn('auto', k, `<span>${l}</span><i></i>`, 'tog', false, ` aria-pressed="${!!S.auto[k]}"`);
  function vMargin(g) {
    const m = g === 'power' ? D.mp : D.mc, wh = g === 'power' ? T('d\u2019énergie') : T('de froid');
    const worst = 0.55 * D.m.sev, need = 1 / (1 - (S.ch > 1 ? worst : 0.35)) - 1, r = Math.min(1, m / need);
    const txt = m >= need ? ['good', T('Toute panne serait absorbée sans coupure.')] : m > 0.33 ? ['warnc', T('Une panne légère serait absorbée, pas une grave.')] : ['bad', T('La moindre panne couperait une partie du service.')];
    return T`<section class="card"><h2>Réserve ${wh}</h2><div class="r sp"><h3 class="${txt[0]}">${D.kw ? (m >= 0 ? '+' : '\u2212') + pct(Math.abs(Math.min(m, 9.99))) : T('aucune charge')}</h3><span class="sm mut">pour tout absorber : +${pct(need)}</span></div>${trk(Math.max(0, r), r >= 1 ? '' : m > 0.33 ? 'w' : 'c')}<p class="sm mut opt2" style="margin-top:8px">${txt[1]} Entretenir la réserve coûte de l\u2019argent.</p></section>`;
  }
  const sellBtn = b => S.owned[b.id] ? btn('sell', b.id, arm === 'sell' + b.id ? T('<span>Confirmer la vente</span>') + `<span class="n">+${eur(b.cost * 0.25)}</span>` : T('<span>Revendre un exemplaire</span>') + `<span class="n">+${eur(b.cost * 0.25)}</span>`, arm === 'sell' + b.id ? 'b d' : 'b o') : '';

  /* ---------- Équipe (chapitre 4) ---------- */
  const showTeam = () => S.ch > 3, freePost = () => S.team.filter(x => x.at != null).length < E.posts(S) * S.camps.length;
  function vTeam() {
    const P = E.posts(S), bench = S.team.filter(x => x.at == null), on = S.team.length - bench.length, all = P * S.camps.length;
    let h = T`<section class="card head"><div class="r sp"><h2>Votre équipe</h2><span class="sm ${S.team.length ? 'mut' : 'warnc'}">${S.team.length ? on + ' / ' + all + T(' postes pourvus') : T('recrutez ci-dessous')}</span></div>${trk(on / all)}</section><div class="two"><div>`;
    h += camps().map(c => {
      const l = S.team.filter(x => x.at === c.i), miss = Object.keys(E.ROLES).filter(r => !l.some(x => x.role === r));
      return `<section class="card"><h2>${nm(c.site)}</h2><div class="crew${P > 3 ? " quad" : ""}">${l.map(vMan).join('')}${Array.from({ length: Math.max(0, P - l.length) }, () => T`<span class="who free"><span class="face">+</span><b>Poste libre</b><span class="sm mut">${miss.map(r => T.low(E.ROLES[r].short)).slice(0, 2).join(T(' ou '))}</span></span>`).join('')}</div></section>`;
    }).join('');
    h += '</div><div>'; if (bench.length) h += T`<section class="card"><div class="r sp"><h2>En réserve</h2><span class="sm mut">sans effet ni progrès</span></div><div class="crew">${bench.map(vMan).join('')}</div></section>`;
    return h + T`<section class="card"><div class="r sp"><h2>Candidats</h2><span class="sm mut">renouvelés dans ${dur(S.candIn)}</span></div>${(S.cands.length ? S.cands.map(candRow).join('') : T('<p class="sm mut">Tous recrutés. D\u2019autres arrivent bientôt.</p>'))}</section></div></div>`;
  }

  const candRow = c => btn('sheet', 'cand:' + c.id, `${face(c)}<span class="gr"><b>${esc(c.name)} <span class="stars">${stars(c)}</span></b><span class="sm mut">${E.ROLES[c.role].short}, ${fxOf(c)}</span></span><span class="rt"><b class="n ${S.cash < c.cost ? 'mut' : ''}">${eur(c.cost)}</b><span class="sm ${E.landing(S, c) >= 0 ? 'good' : 'mut'}">${E.landing(S, c) >= 0 ? nm(camps()[E.landing(S, c)].site) : T('réserve')}</span></span>`, 'li');
  // où ira le candidat ; sans poste libre pour lui, on prévient et on demande confirmation
  function hireBtn(c) {
    const at = E.landing(S, c), max = E.teamMax(S), no = S.cash < c.cost || S.team.length >= max, free = freePost();
    if (S.team.length >= max) return T`<p class="sm warnc">Équipe au complet : ${max} personnes au maximum.</p>`;
    if (at >= 0) return T`<p class="sm good">Rejoindra ${nm(camps()[at].site)}.</p>` + btn('hire', c.id, T`<span>Recruter</span><span class="n">${eur(c.cost)}</span>`, no ? 'b' : 'b k', no);
    return T`<p class="sm warnc" style="margin-top:4px"><b>Ira en réserve.</b> ${free ? T('Les campus qui ont un poste libre ont déjà ce métier.') : T('Aucun poste n\u2019est libre.')} En réserve, il n\u2019apporte rien et ne progresse pas.</p>` + btn('hire', c.id, arm === 'hire' + c.id ? T`<span>Confirmer : payer pour la réserve</span><span class="n">${eur(c.cost)}</span>` : T`<span>Recruter pour la réserve</span><span class="n">${eur(c.cost)}</span>`, arm === 'hire' + c.id ? 'b d' : 'b o', no);
  }
  function vTrain(c) {
    if (c.star >= 3) return '';
    if (!E.canTrain(c)) return T`<p class="sm mut" style="margin:6px 0">Au niveau ${E.MAX_LVL}, une formation pourra lui donner une étoile de plus.</p>`;
    const k = E.trainCost(S, c), aft = pct(E.mgrFx(Object.assign({}, c, { star: c.star + 1, lvl: E.TRAIN_LVL }), D.m)), top = pct(E.mgrFx(Object.assign({}, c, { star: c.star + 1 }), D.m)), no = S.cash < k;
    return T`<div class="aim" style="margin:10px 0"><h3>Promotion : ${stars({ star: c.star + 1 })}</h3><p class="sm">Son niveau redescend à ${E.TRAIN_LVL}. Effet : ${pct(E.mgrFx(c, D.m))} aujourd\u2019hui, ${aft} juste après, puis ${top} au niveau ${E.MAX_LVL}. Salaire : ${c.star + 1}\u00a0%.</p>${btn('train', c.id, arm === 'train' + c.id ? T('Confirmer la promotion') : T`<span>Former</span><span class="n">${eur(k)}${no && NT > 0 ? T(', dans ') + dur((k - S.cash) / NT) : ''}</span>`, no ? 'b' : 'b k', no)}</div>`;
  }

  /* ---------- Contrats ---------- */
  // calcule un morceau d'écran depuis un autre campus, puis revient au campus affiché
  function inCamp(i, fn) { if (!net() || i === S.cur || !S.camps[i]) return fn(); const k = S.cur, d = D; E.focus(S, i); D = A[S.cur]; const h = fn(); E.focus(S, k); D = d; return h; }
  const fams = n => `<span class="fis">${Object.keys(n).map(fi).join('')}</span>`;
  // une ligne par client ; le détail s'ouvre au toucher
  function conRow(c, d, i) {
    const r = d.ratio[c.id], bad = r < 0.999 && !(c.grace > 0);
    return btn('sheet', 'con:' + i + ':' + c.id, `${fams(c.need)}<span class="gr"><b>${esc(c.client)}</b><span class="sm mut">${E.SLA[c.lvl].name}${net() ? ' · ' + nm(S.camps[i] ? (i === S.cur ? S.site : S.camps[i].site) : S.site) : ''}</span></span><span class="rt"><b class="n">${eur(c.pay * r)}/s</b><span class="sm ${bad ? 'bad' : 'mut'}">${c.grace > 0 ? T('démarre sous ') + dur(c.grace) : bad ? T('coupure, reste ') + dur(c.max - c.down) : dur(c.dur - c.t)}</span></span>${trk(c.t / c.dur, bad ? 'c' : '')}`, 'li' + (bad ? ' lb' : ''));
  }
  function offRow(o) {
    const i = siteOf(o), full = !slots(); return inCamp(i, () => {
      const can = fits(o, { d: D }), lack = Object.keys(o.need).find(f => D.avail[f] - D.res[f] - (D.rsv[f] || 0) < o.need[f]), riv = o.riv && E.rivalOn(S);
      const st = full ? ['mut', T('créneaux pris')] : can ? ['good', net() ? T('possible : ') + nm(S.site) : T('possible')] : lack ? ['bad', T('il manque : ') + E.FAMILIES[lack].name] : ['bad', T('exige du décarboné')];
      return btn('sheet', 'offer:' + o.id, `${fams(o.need)}<span class="gr"><b>${esc(o.client)}${riv ? T(' <span class="chip k">Ostral</span>') : ''}</b><span class="sm ${st[0]}">${st[1]}</span></span><span class="rt"><b class="n">${eur(o.pay * E.siteMul(S, o, D.m))}/s</b><span class="sm ${o.exp < 20 ? 'warnc' : 'mut'}">${T('encore ')}${dur(o.exp)}</span></span>`, 'li');
    });
  }
  function conBody(c, i) {
    const r = D.ratio[c.id], key = i + ':' + c.id;
    return `<p class="sm mut">${T('Niveau de service : ')}<b>${E.SLA[c.lvl].name}</b>${net() ? ' · ' + nm(S.site) : ''}</p>${need(c, true)}${trk(c.t / c.dur, r < 0.999 ? 'c' : '')}` + kv(T('Reste'), c.grace > 0 ? T('mise en service, ') + dur(c.grace) : dur(c.dur - c.t)) + kv(T('Paiement'), eur(c.pay * r) + '/s') + T`<div class="kv"><span>Coupure encore tolérée</span><span class="n ${c.down > c.max * 0.5 ? 'bad' : ''}">${dur(c.max - c.down)} sur ${dur(c.max)}</span></div>` + kv(T('Si vous réussissez'), '+' + fmtn(c.rep * E.REP_X) + T(' rép.')) + kv(T('Si vous échouez'), '\u2212' + eur(c.pen) + ', \u2212' + fmtn(c.loss) + T(' rép.')) +
      (net() && !(c.grace > 0) ? btn('mvopen', key, T('Déplacer vers un autre campus'), 'b o c') : '') + btn('quit', key, arm === 'quit' + key ? T`Confirmer : \u2212${eur(c.pen / 2)} et \u2212${fmtn(c.loss / 2)} réputation` : T('Rompre le contrat'), 'b d c');
  }
  // chapitre 2 : de l'argent contre de la réputation ; null hors de propos
  function fairBtn(cls) { const c = E.fairCost(S, D), w = S.fairIn > 0; return w ? `<p class="sm mut" style="margin-top:8px">${T`Prochaine journée portes ouvertes dans ${dur(S.fairIn)}.`}</p>` : btn('fair', '', `<span>${T('Portes ouvertes')}<small class="blk">${T`+${E.FAIR.rep} points de réputation`}</small></span><span class="n">${eur(c)}</span>`, cls, S.cash < c); }
  const vFair = () => E.fairOn(S) ? `<section class="card"><h2>${T('Journée portes ouvertes')}</h2><p class="sm mut">${T('Faites visiter votre salle : vous payez la journée, votre réputation monte.')}</p>${fairBtn('b')}</section>` : '';
  function vClients() {
    const n = E.conAll(S), list = net() ? camps().flatMap(c => c.con.map(x => [x, c.d, c.i])) : S.con.map(x => [x, D, 0]), cut = list.filter(x => x[1].ratio[x[0].id] < 0.999 && !(x[0].grace > 0)).length, off = S.offers;
    let dem; if (S.ch === 1) dem = off.length ? off.map(o => offerCard(o)).join('') : T`<section class="card"><h3>Aucune demande en ce moment</h3><p class="sm mut">Un nouveau client se présente toutes les 30 secondes environ.</p></section>`;
    else dem = T`<section class="card list"><div class="r sp"><h2>Demandes</h2><span class="sm ${slots() ? 'mut' : 'warnc'}">${slots() ? T('ouvrez pour négocier') : T('tous vos créneaux sont pris')}</span></div>${off.length ? off.map(offRow).join('') : T('<p class="sm mut">Aucune pour l\u2019instant. Un client se présente toutes les 30 secondes environ.</p>')}</section>`;
    if (S.ch > 2 && !S.hz && S.st.rvw + S.st.rvl > 0) dem += `<section class="card"><div class="r race duelr">${window.Scene.rival(S.st.rvw > S.st.rvl ? 'lose' : S.st.rvw < S.st.rvl ? 'win' : 'eq')}<div class="gr"><h2>${T('Clients disputés avec Ostral')}</h2><span class="st3">${T`Vous ${S.st.rvw}, Ostral ${S.st.rvl}`}</span></div></div></section>`;
    const grand = vBig(), two = wide.matches && innerWidth > 1000; if (two) dem = grand + dem; dem += vFair();
    const jump = !wide.matches && off.length && n > 0 ? btn('todem', '', off.length + (off.length > 1 ? T(' demandes ↓') : T(' demande ↓')), 'more') : '';
    const h = (two ? '' : grand) + T`<div class="two"><section class="card list"><div class="r sp"><h2>Contrats en cours : ${n} / ${D.m.cslots}</h2>${jump || (cut ? '' : btn('sheet', 'rep', T`réputation ${D.L} ›`, 'more'))}</div>${cut ? `<p class="sm bad"><b>${cut + T(' en coupure')}</b></p>` : ''}${n ? list.map(x => conRow(x[0], x[1], x[2])).join('') : T('<p class="sm mut">Aucun contrat signé.</p>')}</section><div class="dem">${dem}</div>`;
    return h + '</div>';
  }
  function need(o, act) {
    return `<div class="need">${Object.keys(o.need).map(f => { const lib = D.avail[f] - D.res[f] - (D.rsv[f] || 0), ok = act ? D.ratio[o.id] >= 0.999 : lib >= o.need[f], held = !act && !ok && D.avail[f] - D.res[f] >= o.need[f]; return `<span>${fi(f)}<span class="n sm">${cap(o.need[f])}</span>${act ? '' : `<span class="sm ${ok ? 'good' : 'bad'}">${ok ? T('disponible') : held ? T('réservé à Horizon') : T('il manque ') + fmt(o.need[f] - Math.max(0, lib))}</span>`}</span>`; }).join('')}${o.eco ? T`<span class="sm ${D.green >= E.ECO_MIN ? 'good' : 'bad'}">Exige 70\u00a0% décarboné (vous : ${pctf(D.green)})</span>` : ''}</div>`;
  }
  // Que ferait une panne d'énergie ou de froid sur ce contrat ? Donne un avis lisible par niveau.
  function riskOf(o, lvl) {
    const bk = net() && D.m.relay ? E.backup(S, o.need, A) : 0, cov = E.cover(S, o, D), mm = Math.min(D.mp, D.mc), sev = (S.ch > 1 ? 0.45 : 0.3) * D.m.sev, eff = Math.min(1, (1 + mm) * (1 - sev));
    let r = 9; for (const f in o.need) r = Math.min(r, (D.cap[f] * eff - D.res[f]) / o.need[f]);
    if (cov < 1) return ['bad', net() ? T('Capacité insuffisante sur ce campus') : T('Capacité insuffisante aujourd\u2019hui')];
    if (bk >= 1) return ['good', T('Vos autres campus prendraient le relais')];
    if (lvl === 'geo') return ['bad', T('Vos autres campus n\u2019ont pas la capacité de secours')];
    if (r >= 1) return ['good', T('Une panne courante serait absorbée')];
    return lvl === 'std' ? ['warnc', T('Une panne serait rattrapable')] : lvl === 'pre' ? ['warnc', T('Une panne non absorbée serait serrée')] : ['bad', T('Une seule panne romprait le contrat')];
  }
  // signer sans la place : permis, mais il faut alors installer ce qui manque avant la fin du délai
  function lackOf(o) {
    const l = Object.keys(o.need).map(f => [f, o.need[f] - Math.max(0, D.avail[f] - D.res[f] - (D.rsv[f] || 0))]).filter(x => x[1] > o.need[x[0]] * 1e-9).map(x => cap(x[1]) + ' (' + T.low(E.FAMILIES[x[0]].name) + ')');
    if (o.eco && D.green < E.ECO_MIN) l.push(T`${pct(E.ECO_MIN)} d\u2019électricité décarbonée`);
    return l.length ? T`<b>Il manque ${l.join(', ')}.</b> Après la signature, vous aurez ${E.GRACE} secondes pour l\u2019obtenir. Ensuite, la coupure compte et le contrat peut être perdu.` : '';
  }
  // campus proposé pour une demande : votre choix, sinon le site préféré s'il a la place, sinon le mieux payé qui l'a
  const put = {}, more = {}, lvls = {};
  const fits = (o, c) => E.cover(S, o, c.d) >= 1 && !(o.eco && c.d.green < E.ECO_MIN);
  function siteOf(o) {
    if (!net()) return 0; if (put[o.id] != null && S.camps[put[o.id]]) return put[o.id];
    const l = camps().filter(c => fits(o, c)); if (!l.length) return S.cur;
    return (l.find(c => c.site === o.pref) || l.sort((a, b) => E.SITES[b.site].con - E.SITES[a.site].con || a.i - b.i)[0]).i;
  }
  // affiche une demande depuis le campus proposé, puis revient au campus courant
  function vOffer(o, bare) { return inCamp(siteOf(o), () => offerCard(o, bare)); }
  // bare : dans une fenêtre, dont le titre donne déjà le nom du client
  function offerCard(o, bare) {
    const ls = S.ch > 1 ? ['std', 'pre', 'cri'].concat(D.m.relay && net() ? ['geo'] : []) : ['std'], ok = slots(), mul = E.siteMul(S, o, D.m), riv = o.riv && E.rivalOn(S) ? T(' <span class="chip k">Ostral</span>') : '';
    const box = x => bare ? `<p class="sm mut">${riv ? T('Ostral vise aussi ce client. ') + (S.hz ? '' : T`Signez avant lui : <b class="good">+${fmtn(E.rivalRep(S))} réputation</b>. `) : ''}${T('Expire dans ')}${dur(o.exp)}.</p>${x}` : `<section class="card"><div class="r sp"><h3>${esc(o.client)}${riv}</h3><span class="sm mut">${T('expire dans ')}${dur(o.exp)}</span></div>${x}</section>`, no = btn('decline', o.id, riv ? T('Laisser à Ostral') : T('Refuser'), bare ? 'b o c' : 'lnk');
    const place = net() ? T`<p class="sm mut" style="margin:8px 0 6px">Où le placer ?${o.pref ? T` <b class="good">Préfère ${nm(o.pref)} : +${pct(E.PREF + D.m.pref)}</b>` : ''}</p><div class="seg place" role="group" aria-label="Campus">${camps().map(c => { const k = fits(o, c); return btn('put', o.id + ':' + c.i, `${nm(c.site)}<small class="${c.on ? '' : k ? 'good' : 'bad'}">${k ? T('possible') : T('insuffisant')}</small>`, '', false, ` aria-pressed="${c.on}"`); }).join('')}</div>` : '';
    if (!ok) return box(`${need(o)}<p class="sm mut">${eur(o.pay * mul)}${T('/s en Standard. Tous vos créneaux sont pris.')}</p>`);
    if (net() && !more[o.id] && !camps().some(c => fits(o, c))) return box(T`${need(o)}<p class="sm warnc">${camps().some(c => Object.keys(o.need).every(f => c.d.avail[f] - c.d.res[f] >= o.need[f])) ? T('La place existe, mais vous l\u2019avez réservée à Horizon.') : T('Gros client : aucun campus n\u2019a la place aujourd\u2019hui.')} ${eur(o.pay * mul)}/s en Standard.</p>${btn('more', o.id, T('Voir les conditions'), bare ? 'b o c' : 'lnk')}${no}`);
    const lack = lackOf(o), T1 = l => E.terms(o, l, D.L, mul), risk = ls.map(l => riskOf(o, l));
    if (ls.length < 2) { const t = T1('std'), k = risk[0]; return box(T`${need(o)}<p class="sm mut">Pendant ${dur(o.dur)}. Réussi : +${fmtn(t.rep * E.REP_X)} rép. · échec : \u2212${eur(t.pen)}, \u2212${fmtn(t.loss)} rép.</p><p class="sm ${lack ? 'bad' : k[0]}">${lack || k[1]}</p>${btn('sign', o.id + ':std', `<span>${lack ? T('Signer quand même') : T('Signer')}</span><span class="n">${eur(t.pay)}/s</span>`, lack ? 'b o' : 'b k')}${no}`); }
    // niveau de service : un curseur, et les termes du contrat qui changent avec lui. Au départ, le plus haut niveau sans danger
    if (lvls[o.id] == null) { let i = ls.length - 1; while (i > 0 && risk[i][0] !== 'good') i--; lvls[o.id] = i; }
    const v = Math.min(lvls[o.id], ls.length - 1), l = ls[v], t = T1(l), k = risk[v], N = ls.length;
    return box(T`${place}${need(o)}
      <p class="sm mut" style="margin-top:10px">Quel niveau de service promettez-vous ?</p>
      <div class="lvl ${k[0]}" style="--n:${N};--p:${(v / (N - 1) * 100).toFixed(1)}%"><input type="range" data-r="lvl" data-i="${o.id}" min="0" max="${N - 1}" step="1" value="${v}" aria-label="Niveau de service" aria-valuetext="${E.SLA[l].name}"><div class="stops">${ls.map((x, i) => btn('lvl', o.id + ':' + i, `<i class="${risk[i][0]}"></i>${E.SLA[x].name}`, '', false, ` aria-pressed="${i === v}" tabindex="-1"`)).join('')}</div></div>
      <div class="kv"><span>Paiement, pendant ${dur(o.dur)}</span><b class="n">${eur(t.pay)}/s</b></div><div class="kv"><span>Coupure admise</span><span class="n">${t.down < 5 ? T('presque aucune') : dur(t.down)}</span></div><div class="kv"><span>Si vous réussissez</span><span class="n good">+${fmtn(t.rep * E.REP_X)} rép.</span></div><div class="kv"><span>Si vous échouez</span><span class="n bad">\u2212${eur(t.pen)}, \u2212${fmtn(t.loss)} rép.</span></div>
      <p class="sm ${lack ? 'bad' : k[0]}" style="margin-top:6px">${lack || `<b>${k[1]}</b>`}</p>${btn('sign', o.id + ':' + l, `<span>${lack ? T('Signer quand même : ') : T('Signer : ')}${E.SLA[l].name}</span><span class="n">${eur(t.pay)}/s</span>`, lack ? 'b o' : 'b k')}${no}`);
  }

  /* ---------- Recherche ---------- */
  // icône et couleur d'une recherche, d'après ce qu'elle améliore
  const KIND = [['fam', 'web', 'cpu'], ['cap', 'srv4', 'cpu'], ['cool', 'therm', 'cool'], ['store', 'bolt', 'pow'], ['kw', 'bolt', 'pow'], ['bill', 'bolt', 'pow'], ['shed', 'bolt', 'pow'], ['islots', 'infra', 'pow'], ['slots', 'salle', 'cpu'], ['sev', 'cyber', 'crew'], ['abInf', 'auto', 'auto'], ['abSrv', 'auto', 'auto'], ['abGen', 'auto', 'auto'], ['job', 'job', 'auto'], ['hz', 'star', 'star'], ['hzcp', 'star', 'star'], ['rival', 'trophy', 'star'], ['relay', 'campus', 'net'], ['voc', 'campus', 'net'], ['pref', 'campus', 'net'], ['build', 'coin', 'deal'], ['depth', 'coin', 'deal'], ['con', 'missions', 'deal'], ['cslots', 'missions', 'deal'], ['sales', 'missions', 'deal']];
  const ico = r => { const k = KIND.find(x => r.fx[x[0]] != null) || ['', 'team', 'crew']; return `<span class="fi big-fi t-${k[2]}">${svg(k[1], 24)}</span>`; };
  const price = (r, lab) => { const no = S.cash < r.cost; return `<span class="n">${eur(r.cost)}</span>${no && NT > 0 ? `<small>${T('dans ')}${dur((r.cost - S.cash) / NT)}</small>` : no ? '' : `<small>${lab}</small>`}`; };
  let past = false;
  const resRow = r => `<div class="li res">${ico(r)}<span class="gr"><b>${r.name}</b><span class="sm mut">${r.eff}</span></span>${btn('res', r.id, `<span class="vh">${r.name}, </span>` + price(r, T('lancer')), 'pill' + (S.cash >= r.cost ? ' k' : ''), S.cash < r.cost)}</div>`;
  function vRech() {
    const st = r => E.resState(S, r, D.L), open = E.RES.filter(r => st(r) === 'open').sort((a, b) => a.cost - b.cost), docs = open.filter(r => r.alt), rest = open.filter(r => !r.alt);
    const next = E.RES.filter(r => st(r) === 'locked').sort((a, b) => a.rep - b.rep).slice(0, 4), have = E.RES.filter(r => st(r) === 'have'), all = E.RES.filter(r => r.ch <= S.ch).length - E.RES.filter(r => r.ch <= S.ch && r.alt).length / 2;
    let h = T`<section class="card head"><div class="r sp"><h2>Laboratoire</h2><span class="sm mut">${have.length} / ${all} recherches</span></div>${trk(have.length / all)}</section><div class="two"><div>`; const seen = {};
    docs.forEach(r => {
      if (seen[r.doc]) return; seen[r.doc] = 1; const p = [r, E.resById[r.alt]], can = p.some(x => S.cash >= x.cost);
      h += T`<section class="card ${can ? 'key' : ''}"><div class="r sp"><h2>Doctrine : ${T.low(r.doc)}</h2><span class="sm mut">choix définitif</span></div><div class="duel">${p.map(x => { const a = arm === 'res' + x.id; return `<div class="opt">${ico(x)}<b>${x.name}</b><span class="sm mut">${x.eff}</span>${btn('res', x.id, a ? T('<span class="n">Confirmer ?</span>') : price(x, T('choisir')), 'pill' + (a ? ' d' : S.cash >= x.cost ? ' k' : ''), S.cash < x.cost)}</div>`; }).join(T('<i>ou</i>'))}</div></section>`;
    });
    const big = wide.matches, H = innerHeight - (net() ? 330 : 300), rowH = innerHeight < 820 ? 56 : 69, two = docs.length > 0, room = big ? Math.max(3, Math.floor((H - (two ? 70 : 0)) / rowH)) : 99, cut = rest.length > room ? room - 1 : rest.length;
    const go = `<section class="card list"><h2>${T('À lancer')}</h2>${rest.length ? rest.slice(0, cut).map(resRow).join('') + (cut < rest.length ? btn('sheet', 'rest', T`<span>${rest.length - cut} autres, plus chères</span><span aria-hidden="true">›</span>`, 'li go') : '') : T`<p class="sm mut">${docs.length ? T('Rien d\u2019autre pour l\u2019instant.') : T('Tout est recherché pour l\u2019instant.')}</p>`}</section>`;
    const used = two ? Object.keys(seen).length * 200 : 0, nxt = big ? next.slice(0, Math.max(0, Math.min(4, Math.floor((H - used - (two ? 40 : 90)) / rowH)))) : next;
    const soon = nxt.length ? T`<section class="card list"><h2>À venir</h2>${nxt.map(r => `<div class="li res soon">${ico(r)}<span class="gr"><b>${r.alt ? T('Doctrine : ') + r.name : r.name}</b><span class="sm mut">${r.eff}</span></span><span class="sm mut rt">${T('réputation ')}<b class="n">${r.rep}</b></span></div>`).join('')}</section>` : '';
    const got = have.length ? `<section class="card list">${btn(big ? 'sheet' : 'past', big ? 'acq' : '', T`<span class="gr"><b>Acquis</b><span class="sm mut">${have.length} recherche${pl(have.length)}</span></span><span aria-hidden="true">${big ? '›' : past ? '−' : '+'}</span>`, 'li go', false, big ? '' : ` aria-expanded="${past}"`)}${!big && past ? have.map(r => `<div class="li res">${ico(r)}<span class="gr"><b>${r.name}</b><span class="sm mut">${r.eff}</span></span></div>`).join('') : ''}</section>` : '';
    if (!docs.length && !rest.length && !next.length) h = h.replace('class="two"', 'class="two eq"');   // tout est acquis : deux cartes égales
    h += !big ? go + '</div><div>' + soon + got : two ? soon + '</div><div>' + go + got : go + '</div><div>' + soon + got;
    return h + '</div></div>';
  }

  /* ---------- Parcours ---------- */
  function spark() {
    const a = S.hist; if (a.length < 3) return ''; const mx = Math.max(...a, 1), mn = Math.min(0, ...a), w = 300, y = v => 41 - (v - mn) / (mx - mn) * 38;
    return T`<section class="card"><h2>Revenu net, ${a.length * 10 >= 120 ? Math.round(a.length / 6) + T(' dernières minutes') : T('dernière minute')}</h2><svg class="sp" viewBox="0 0 ${w} 44" preserveAspectRatio="none" role="img" aria-label="Maximum ${eur(mx)} par seconde"><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" points="${a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/></svg><div class="r sp sm mut"><span>maximum <span class="n">${eur(mx)}/s</span></span><span>maintenant <span class="n">${eur(NT)}/s</span></span></div></section>`;
  }
  const LEG = ['', T('Bronze'), T('Argent'), 'Or'];
  // fenêtres ouvertes depuis la vue d'ensemble
  function vPath() { const cur = E.current(S); return T`<div class="two"><section class="card"><h2>Les cinq chapitres</h2><ul class="steps">${E.CHAPTERS.map(c => `<li class="${c.n < S.ch || S.done && c.n === S.ch ? 'dn' : c.n === S.ch ? 'cu' : ''}"><div><b>${c.n}. ${c.name}</b>${S.log[c.n] ? ` <span class="n sm mut">${dur(S.log[c.n].t)}</span>` : ''}<br><span class="sm mut">${c.desc}</span></div></li>`).join('')}</ul></section><section class="card"><h2>Objectifs du chapitre ${S.ch}</h2>${btn('sheet', chScreen(), T('Revoir la présentation du chapitre'), 'b o c')}<ul class="steps">${E.OBJ.filter(o => o.ch === S.ch).map(o => `<li class="${S.obj[o.id] ? 'dn' : cur && cur.id === o.id ? 'cu' : ''}">${o.name}</li>`).join('')}</ul></section></div>`; }
  // lexique : les mots du métier, dévoilés au fil des chapitres
  const LEX = [
    [1, T('Baie'), T('L\u2019armoire où l\u2019on range les serveurs. Une salle a un nombre de baies limité.')],
    [1, T('Capacité'), T('Ce que vos serveurs savent traiter, en unités par seconde (u/s). C\u2019est ce que vous vendez.')],
    [1, T('Marché libre'), T('Achète tout ce qui n\u2019est pas pris par un contrat. Plus vous lui vendez, moins il paie.')],
    [1, T('Contrat'), T('Un client réserve de la capacité et la paie mieux que le marché, tant que vous la fournissez.')],
    [1, T('Kilowatt (kW)'), T('La puissance électrique. Tout ce qu\u2019un serveur consomme devient de la chaleur, à évacuer par le froid.')],
    [1, T('Provisionnement automatique'), T('Un automate qui achète l\u2019énergie et le froid nécessaires pour garder votre réserve.')],
    [2, T('Réputation'), T('Votre renommée. Elle agrandit les marchés et débloque du matériel. Un contrat perdu la fait baisser.')],
    [2, T('Portes ouvertes'), T('Une journée de visite de votre salle. Elle coûte de l\u2019argent et rapporte de la réputation, au chapitre 2.')],
    [2, T('Niveau de service'), T('La promesse faite au client : combien de coupures il accepte. Plus c\u2019est strict, mieux c\u2019est payé.')],
    [2, T('Redondance'), T('Avoir plus d\u2019énergie et de froid que nécessaire, pour qu\u2019une panne passe inaperçue. Ici, on parle de réserve.')],
    [2, T('Coupure'), T('Le temps pendant lequel un client n\u2019est pas servi. S\u2019il dure trop, le contrat est rompu.')],
    [2, T('PUE'), T('L\u2019énergie totale de la salle, divisée par celle des serveurs. 1,0 serait parfait.')],
    [2, T('Décarboné'), T('Une électricité produite presque sans CO\u2082 : nucléaire, éolien, solaire, hydraulique.')],
    [2, T('Free cooling'), T('Refroidir avec l\u2019air ou l\u2019eau du dehors, au lieu d\u2019une climatisation.')],
    [2, T('Autoscaling'), T('Un automate qui ajoute des serveurs quand le marché peut les payer.')],
    [2, T('Maîtrise'), T('L\u2019expérience acquise sur un modèle de serveur. Au niveau 20, il se spécialise : dense ou sobre.')],
    [2, T('Doctrine'), T('Un choix entre deux recherches. Prendre l\u2019une ferme l\u2019autre pour toute la partie.')],
    [3, T('Campus'), T('Un site avec sa salle, son marché et son climat. Vous en aurez trois.')],
    [3, T('Vocation'), T('Le métier favori d\u2019un campus, choisi une fois pour toutes. Il y gagne en capacité.')],
    [3, T('Continuité'), T('Le niveau de service le plus élevé : si un campus tombe, un autre prend le relais.')],
    [3, T('Bascule'), T('Le passage d\u2019un campus à l\u2019autre en cas de panne. On s\u2019y entraîne avec un exercice.')],
    [3, T('Ostral'), T('Votre concurrent. Il vise vos clients, puis le même but que vous au chapitre 5.')],
    [4, T('Pointe du soir'), T('De 18 h à 21 h, tout le monde consomme et l\u2019électricité coûte très cher.')],
    [4, T('Effacement'), T('Ne presque plus tirer sur le réseau pendant la pointe, grâce aux batteries. Le réseau vous paie pour cela.')],
    [4, T('Responsable'), T('Une personne qui agit seule sur son campus : technique, commercial, énergie ou architecte.')],
    [5, T('Point de sauvegarde'), T('L\u2019endroit d\u2019où le calcul repart après une panne, au lieu de tout recommencer.')],
    [4, T('Très grand contrat'), T('Un client qui mobilise les trois campus en même temps, chacun pour un métier. Il paie à la fin.')],
    [5, T('Rendement'), T('La part utile de la capacité donnée à Horizon. Au-delà de la moitié, chaque serveur de plus aide moins.')]
  ];
  const vLex = () => { const c = S.done && S.ch > 4 || S.ng ? 5 : S.ch, l = LEX.filter(x => x[0] <= c).sort((a, b) => a[1].localeCompare(b[1], EN ? 'en' : 'fr')); return `<dl class="lex">${l.map(x => `<div><dt>${x[1]}</dt><dd>${x[2]}</dd></div>`).join('')}</dl>${c < 5 ? `<p class="sm mut">${T('D\u2019autres mots arriveront avec les prochains chapitres.')}</p>` : ''}`; };
  // bilan : le bâtiment achevé, ce que le chapitre a coûté et rapporté, puis la suite
  function vBilan() {
    const g = E.gateReady(S), r = E.chLog(S), n = S.ch, next = E.CHAPTERS[n], cell = (v, l, c) => `<span><b class="n ${c || ''}">${v}</b>${l}</span>`, go = { move: ['sheet', 'move', T('Choisir le site')], final: ['sheet', 'open', T('Choisir le site')], end3: ['final', '', T('Inaugurer')], end4: ['final', '', T('Recevoir la licence')] }[g];
    if (!go) return `<p class="sm mut">${T('Ce chapitre n\u2019est pas encore terminé.')}</p>`;
    const l = [cell(dur(r.t), T('de jeu')), cell((NT >= 0 ? '+' : '') + eur(NT) + '/s', T('de revenu'))].concat(n > 1 ? [cell(D.L, T('de réputation'))] : [], [cell(r.honored, T('contrats honorés'), 'good'), cell(r.absorbed, T('pannes absorbées'), 'good')], r.lost ? [cell(r.lost, T('contrats perdus'), 'bad')] : [], n === 4 ? [cell(r.shed, T('effacements'))] : [], r.dos ? [cell(r.dos, T('dossiers tranchés'))] : [], r.big ? [cell(r.big, r.big > 1 ? T('très grands contrats') : T('très grand contrat'), 'good')] : [], n === 4 && S.lic ? [cell(S.lic.won + ' / 3', T('tranches avant Ostral'), S.lic.won ? 'good' : '')] : []), duel = n > 2 && r.rvw + r.rvl > 0;
    return `<div class="bil"><div class="bhero"><span class="bplot">${window.Scene.plot({ site: 'paris', size: Math.min(3, n), voc: ['web', 'web', 'sto', 'ia', 'sci'][n], bad: false })}</span>${confetti()}</div><div><h3>${AIM[n]}</h3>${r.all ? `<p class="sm mut">${T('Contrats, pannes et dossiers sont comptés depuis le début de la partie.')}</p>` : ''}<div class="cells bcells">${l.join('')}</div>${duel ? `<div class="r race duelr">${window.Scene.rival(r.rvw > r.rvl ? 'lose' : r.rvw < r.rvl ? 'win' : 'eq')}<div class="gr"><h2>${T('Clients disputés avec Ostral')}</h2><span class="st3">${T`Vous ${r.rvw}, Ostral ${r.rvl}`}</span></div></div>` : ''}<div class="aim"><p class="sm mut">${T('La suite')}${T(' : ')}${T.low(T('Chapitre '))}${n + 1}</p><h3>${next.name}</h3><p class="sm">${next.desc}</p></div>${btn(go[0], go[1], go[2], 'b k c')}</div></div>`;
  }
  const confetti = () => Array.from({ length: 16 }, (x, i) => `<i style="--a:${(i * 47 + 13) % 100}%;--d:${(i * 7 % 10) / 10}s;--c:var(--${['sun', 'sto', 'ia', 'sci', 'web'][i % 5]}, #ffd23f)"></i>`).join('');
  const vPlay = () => T`<ul><li><b>Vendre :</b> les contrats d\u2019abord, le reste part au marché libre.</li><li><b>Alimenter et refroidir :</b> si l\u2019une des deux jauges dépasse 100\u00a0%, tout ralentit.</li><li><b>Prévoir une réserve :</b> elle absorbe les pannes et protège les contrats exigeants.</li><li><b>Diversifier :</b> un marché saturé achète de moins en moins cher.</li><li><b>Progresser :</b> contrats honorés et pannes absorbées font monter la réputation.</li><li><b>Partir l\u2019esprit tranquille :</b> en votre absence, tout s\u2019arrête. Au retour, vous touchez ${pct(E.AWAY_RATE)} de votre revenu, sur ${dur(E.AWAY_MAX)} au plus.</li>${S.ch > 1 ? T('<li><b>Trancher les dossiers :</b> toutes les quatre à cinq minutes, une décision se présente avec ses gains, ses risques et ses chances. L\u2019ignorer ne coûte rien.</li>') : ''}</ul>` + (mouse() ? T('<h3 class="kbh">Au clavier</h3><div class="kbd"><span><kbd>1</kbd> à <kbd>6</kbd> changer d\u2019onglet</span><span><kbd>←</kbd> <kbd>→</kbd> État, Serveurs, Énergie…</span><span><kbd>A</kbd> suivre le conseil</span><span><kbd>J</kbd> lancer un job</span><span><kbd>C</kbd> campus suivant</span><span><kbd>D</kbd> dossier à trancher</span><span><kbd>R</kbd> réglages</span><span><kbd>H</kbd> aide</span></div>') : '') + `<div class="bs">${btn('treplay', '', S.ch === 1 ? T('Revoir le tutoriel') : T('Revoir les guides du chapitre'), 'b o c')}${btn('sheet', 'news', T('Nouveautés'), 'b o c')}</div><img class="lga" src="icons/logo.svg" alt="" width="1044" height="964"><p class="sm mut about">Uptimopolis ${VERSION}. ${T('Aucune publicité, aucun compte, aucune donnée envoyée : tout reste sur cet appareil.')}</p><p class="lks"><a href="${APP ? '/confidentialite/index.html' : '/confidentialite/'}">${T('Confidentialité')}</a>${APP ? '' : `<a href="/mentions-legales/">${T('Mentions légales')}</a>`}<a href="https://github.com/ineusch/salleblanche/issues" target="_blank" rel="noopener noreferrer">${T('Signaler un problème')}</a></p>`;
  let stt = 'play';
  function vAide() {
    const ms = E.SERVERS.filter(b => S.mast[b.id]); let h = `<div class="seg aid" role="group" aria-label="${T('Rubrique')}">${[['play', T('Jouer')], ['lex', T('Lexique')], ['ach', T('Succès')], ['mast', T('Maîtrise')], ['rev', T('Défi')]].map(x => btn('stt', x[0], x[1], '', false, ` aria-pressed="${stt === x[0]}"`)).join('')}</div>`;
    if (stt === 'play') return h + vPlay(); if (stt === 'lex') return h + vLex();
    if (stt === 'ach') h += T`<p class="sm mut" style="margin:0 0 10px">${Object.keys(S.ach).length} obtenus sur ${E.ACH.length}. Chacun augmente vos prix de 1\u00a0%.</p><div class="ach">${E.ACH.map(a => `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${a.name}</b>${a.desc}</div>`).join('')}</div>`;
    else if (stt === 'mast') h += ms.length ? `<div class="tri">${ms.map(b => { const m = E.mastery(S, b.id); return btn('sheet', 'mast:' + b.id, `<span class="r sp"><span class="r">${fi(b.f)}<span>${b.name}</span></span><span class="n sm">${m.lvl} / ${E.MAX_MAST}</span></span>${trk(m.lvl / E.MAX_MAST)}`, 'fam'); }).join('')}</div>` : T('<p class="sm mut">Vos serveurs progressent en tournant. Revenez dans quelques minutes.</p>');
    else h += spark() + T`<section class="card"><h2>Défi familial</h2><p class="sm mut">${S.done ? T('Chapitres terminés en ') + dur(S.done.play) + '.' : T('Terminez les cinq chapitres dans le moins de temps de jeu possible. Temps actuel : ') + dur(S.play) + '.'} ${T('Difficulté')} : ${E.DIFF[S.done ? S.done.low : S.low].name}.</p>${btn('share', '', T('Partager mon score'), 'b o c')}<p class="sm mut">${esc(shareMsg)}</p></section>`;
    return h;
  }
  const when = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString(EN ? 'en-US' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? T('Aujourd’hui à ') + h : 'Le ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + h; };
  const vSave = () => { const L = DB.list(); return T`<section class="card"><h2>Partie en cours</h2><p class="sm mut">${saveOk ? T('Enregistrée sur cet appareil, toutes les 10 secondes.') : T('<b class="bad">Cet appareil refuse l’enregistrement. Gardez votre partie dans un fichier avant de fermer.</b>')} ${APP ? T('Pour continuer une partie du site, gardez-la dans un fichier sur le site, puis ouvrez-le ici.') : T('L’icône de l’écran d’accueil et le navigateur ont chacun leur sauvegarde.')}</p><div class="bs">${btn('fileout', '', T('Garder dans un fichier'), 'b o c')}${btn('filein', '', T('Ouvrir un fichier'), 'b o c')}</div>${saveMsg ? `<p class="sm" style="margin-top:8px" role="status">${esc(saveMsg)}</p>` : ''}</section>
      <section class="card"><h2>Copies de secours</h2>${L.length ? L.map(c => T`<div class="cpy"><div><b class="sm">${c.n === 'avant' ? T('Avant remplacement') : when(c.t)}</b><br><span class="sm mut">${c.n === 'avant' ? when(c.t) + T(', chapitre ') : T('Chapitre ')}${c.ch}, réputation ${c.rep}, ${dur(c.play)} de jeu</span></div>${btn('restore', c.n, arm === 'restore' + c.n ? T('Confirmer') : T('Reprendre'), arm === 'restore' + c.n ? 'b d' : 'b o')}</div>`).join('') : T('<p class="sm mut">La première copie se fait après 10 minutes de jeu.</p>')}<p class="sm mut" style="margin-top:8px">Une copie toutes les 10 minutes, une d’au moins une heure, une d’au moins un jour. Reprendre une copie met la partie actuelle de côté.</p></section>
      <section class="card"><h2>Par code</h2><p class="sm mut">Pour passer d’un appareil à l’autre par message.</p><textarea id="box" rows="3" spellcheck="false" aria-label="Texte de sauvegarde"></textarea><div class="bs">${btn('export', '', T('Copier le code'), 'b o c')}${btn('import', '', T('Ouvrir le code'), 'b o c')}</div>${btn('reset', '', arm === 'reset' ? T('Confirmer : nouvelle partie') : T('Recommencer à zéro'), arm === 'reset' ? 'b d c' : 'lnk')}</section>`; };
  const seg = (act, cur, list, label) => `<div class="seg" role="group" aria-label="${label}" style="margin:6px 0 0">${list.map(x => btn(act, x[0], x[1], '', false, ` aria-pressed="${cur === x[0]}"`)).join('')}</div>`;
  // niveau de difficulté : à la présentation d'une nouvelle partie, puis dans les réglages
  const vDiff = () => `<p class="sm" style="margin-top:10px">${T('Difficulté')}</p>${seg('diff', S.diff, E.DIFFS.map(k => [k, E.DIFF[k].name]), T('Difficulté'))}<p class="sm mut dfx">${E.DIFF[S.diff].desc}</p>`;
  const lowTag = k => k === 'std' ? '' : ' (' + E.DIFF[k].name + ')';
  // réglages en groupes : le nom à gauche, le réglage à droite, une note sous le groupe
  const sgrp = (t, rows, note, c) => `<section class="sgrp ${c || ''}"><h3>${t}</h3><div class="sbox">${rows.join('')}</div>${note ? `<p>${note}</p>` : ''}</section>`;
  const srow = (t, act, cur, list, more) => `<div class="srow"><span>${t}</span>${seg(act, cur, list, t)}${more ? `<p>${more}</p>` : ''}</div>`;
  const vSet = () => `<div class="sset">${sgrp(T('Son et affichage'), [
    btn('sound', '', T('<span>Effets sonores</span><i></i>'), 'tog', false, ` aria-pressed="${!SND.muted()}"`),
    ...(APP && APP.vib ? [btn('vib', '', T('<span>Vibrations</span><i></i>'), 'tog', false, ` aria-pressed="${APP.vibOn()}"`)] : []),
    srow(T('Apparence'), 'theme', PREFS.get('theme'), [['auto', T('Automatique')], ['light', T('Clair')], ['dark', T('Sombre')]]),
    srow(T('Langue'), 'lang', PREFS.get('lang'), [['auto', T('Automatique')], ['fr', 'Français'], ['en', 'English']])
  ], PREFS.ios ? T('La taille du texte suit celle de votre appareil : Réglages, Luminosité et affichage, Taille du texte.') : '')}${sgrp(T('Partie'), [
    srow(T('Difficulté'), 'diff', S.diff, E.DIFFS.map(k => [k, E.DIFF[k].name]), E.DIFF[S.diff].desc),
    btn('gdoff', '', T('<span>Guides à chaque nouveauté</span><i></i>'), 'tog', false, ` aria-pressed="${!S.gd.off}"`)
  ], S.play < 60 ? '' : T('La difficulté peut changer à tout moment. Votre score retiendra le niveau le plus facile utilisé.'))}${sgrp(T('Sauvegarde'), [
    btn('sheet', 'save', `<span>${T('Copies, fichier et transfert')}</span><span aria-hidden="true">›</span>`, 'sgo'),
    btn('wipe', '', `<span>${arm === 'wipe' ? T('Confirmer : tout supprimer de cet appareil') : T('Supprimer toutes mes données')}</span>`, 'sgo del' + (arm === 'wipe' ? ' on' : ''))
  ], '', 'wd')}</div>`;

  /* ---------- Tutoriel du chapitre 1 : une bulle, un bouton mis en évidence, une action à la fois ---------- */
  const q = (a, i) => `[data-a="${a}"]` + (i == null ? '' : `[data-i="${i}"]`);
  const TAB = id => `.tabs [data-i="${id}"]`;
  // acheter un serveur : le bouton s'il est à l'écran, sinon le chemin pour y aller
  const buyPath = (act, id) => { const b = E.byId[id]; return [q('shop', act + ':' + id), q(act, id), q('pick', id), q('sub', b && b.g !== 'srv' ? b.g : 'srv'), TAB('salle')]; };
  const advBuy = () => { const t = S._adv && S._adv.tip; return t && (t.act === 'buy' || t.act === 'swap') ? t : null; };
  const TUTO = [
    { t: T('Votre premier revenu'), x: () => T`Utilisez « Lancer un job » : ${Math.min(10, S.clicks)} sur 10.`, done: () => S.obj.o1, to: () => [q('job'), TAB('home')] },
    { t: T('Un serveur travaille seul'), x: () => T('Installez un Serveur 1U dans la salle. Il rapporte chaque seconde, sans rien faire.'), done: () => D.nsrv >= 1, to: () => buyPath('buy', 'web1') },
    { t: T('Courant, froid, baies'), x: () => T('En haut, trois jauges. Un serveur consomme du courant et chauffe. Au-delà de 100\u00a0%, tout ralentit. Les baies sont vos places.'), to: () => ['.top .gs'] },
    { t: T('Agrandissez la salle'), x: () => T`Installez 5 serveurs : ${Math.min(5, D.nsrv)} sur 5.`, done: () => S.obj.o2, to: () => buyPath('buy', 'web1') },
    { t: T('Votre assistant'), x: () => T('Sur l\u2019onglet Ensemble, cette carte dit ce qui vous freine et propose le bon geste. En cas de doute, suivez-la.'), to: () => ['#home .adv', TAB('home')] },
    { t: T('Montez à 15 kW'), x: () => T('Ajoutez des serveurs. Quand une jauge approche 100\u00a0%, achetez de l\u2019énergie ou du froid (onglet Salle).'), done: () => S.obj.o3, to: () => {
      const g = D.kw > D.supply * 0.85 ? ['power', 'pw1'] : D.kw > D.cool * 0.85 ? ['cool', 'cl1'] : null, t = advBuy();
      return t ? buyPath(t.act, t.id) : g ? buyPath('buy', g[1]) : buyPath('buy', 'web1'); } },
    { t: T('La recherche'), x: () => T('Une recherche est une amélioration permanente. Ouvrez l\u2019onglet et lancez-en une.'), done: () => S.obj.o4, to: () => [q('res'), TAB('rech')] },
    { t: T('Le marché se sature'), x: () => T('Le marché n\u2019achète pas à l\u2019infini : chaque serveur de plus rapporte un peu moins. Dans Salle, « État » montre ce qui reste invendu.'), to: () => ['#view .fam', q('sub', 'etat'), TAB('salle')] },
    { t: T('Plus de puissance'), x: () => T`Atteignez 60 de capacité Web : ${Math.min(60, Math.floor(D.cap.web))} sur 60.`, done: () => S.obj.o5, to: () => { const t = advBuy(); return t ? buyPath(t.act, t.id) : [q('shop', 'buy:web2'), q('shop', 'buy:web1'), q('shop', 'swap:web2'), q('buy', 'web2'), q('buy', 'web1'), q('swap', 'web2'), q('sub', 'srv'), TAB('salle')]; } },
    { t: T('Votre premier client'), x: () => T('Un contrat paie mieux que le marché. Ouvrez Contrats et signez une demande. Si aucune ne tient, attendez la suivante.'), done: () => S.con.length > 0 || S.st.honored > 0, to: () => [q('sign'), TAB('clients')] },
    { t: T('Tenir sa promesse'), x: () => T('Un contrat réserve de la capacité. Gardez-la jusqu\u2019au bout : sinon le client part et vous payez une pénalité.'), to: () => [TAB('home')] },
    { t: T('Le grand chantier'), x: () => T('Votre but : financer le campus en trois tranches. Chacune donne un avantage immédiat. Votre première panne sera un exercice guidé.'), to: () => ['.goal'] }
  ];
  /* Guides des chapitres 2 à 5 : deux ou trois étapes à la première rencontre avec une mécanique */
  const OFF = '#view [data-i^="offer:"]', off = () => S.offers.length > 0 && slots(), inS = k => !!sheet && sheet.startsWith(k);
  const GUIDES = [
    { id: 'sla', on: () => S.ch === 2 && off(), s: [
      { t: T('Un client à convaincre'), x: () => T('Ouvrez sa ligne pour négocier. Une promesse plus forte paie plus, mais tolère moins de coupures.'), done: () => inS('offer:'), to: () => [OFF, TAB('clients')] },
      { t: T('Le curseur et ses points'), x: () => T('Point vert : une panne courante serait absorbée. Rouge : une seule panne romprait le contrat. Commencez dans le vert.') } ] },
    { id: 'marge', on: () => S.ch === 2 && S.con.length > 0, s: [
      { t: T('Se protéger des pannes'), x: () => T('Ouvrez Salle, puis Énergie. La réserve y montre si une panne serait absorbée.'), done: () => tab === 'salle' && sub === 'power', to: () => [q('sub', 'power'), TAB('salle')] },
      { t: T('Énergie et froid'), x: () => T('Il faut une réserve des deux côtés : c\u2019est la plus faible qui compte. Visez assez pour « tout absorber » avant un contrat Critique.') } ] },
    { id: 'spec', on: () => specs().length > 0, s: [
      { t: T('Un modèle maîtrisé'), x: () => T('Au niveau 20, un serveur se spécialise. Dense : moins de baies. Sobre : moins d\u2019énergie. Prenez ce qui vous manque.'), done: () => !specs().length, to: () => ['#home [data-i^="spec:"]', TAB('home')] } ] },
    { id: 'carte', on: () => S.ch === 3 && net(), s: [
      { t: T('Deux campus, une carte'), x: () => T('Chaque campus a sa demande et ses prix. Choisissez-en un sur la carte pour comparer.'), done: () => inS('camp:'), to: () => ['.map .tile', TAB('home')] },
      { t: T('Changer de salle'), x: () => T('Dans Salles, les boutons du haut passent d\u2019un campus à l\u2019autre. L\u2019argent et la recherche sont communs.'), to: () => ['.camps', TAB('salle')] } ] },
    { id: 'voc', on: () => S.ch === 3 && net() && camps().some(c => !c.voc), s: [
      { t: T('Choisir une vocation'), x: () => T('Un métier gagne en capacité sur ce campus, pour toujours. Prenez celui que le marché local demande le plus.'), done: () => camps().every(c => c.voc), to: () => ['#home [data-a="voc1"]', TAB('home')] } ] },
    { id: 'place', on: () => S.ch === 3 && net() && off(), s: [
      { t: T('Où placer ce client ?'), x: () => T('Le jeu propose le campus qui a la place. Un client servi sur son site préféré paie 25\u00a0% de plus.'), done: () => inS('offer:'), to: () => [OFF, TAB('clients')] } ] },
    { id: 'ostral', on: () => S.ch > 2 && !S.hz && S.offers.some(o => o.riv) && slots(), s: [
      { face: true, t: T('Ostral, votre concurrent'), x: () => T('Il vise les mêmes clients que vous. Quand une demande porte sa marque, signez avant la fin du délai : vous gagnez de la réputation. Sinon, il la signe.'), to: () => [`#view [data-i="offer:${(S.offers.find(o => o.riv) || {}).id}"]`, TAB('clients')] } ] },
    { id: 'bascule', on: () => S.ch === 3 && !!D.m.relay && S.con.length > 0 && !S.st.drills, s: [
      { t: T('Les campus se secourent'), x: () => T('Depuis la fiche d\u2019un campus, coupez-le 25 secondes pour vous entraîner. Si les autres tiennent, vous gagnez de la réputation.'), done: () => inS('camp:'), to: () => ['.map .tile', TAB('home')] } ] },
    { id: 'portes', on: () => E.fairOn(S) && !(S.fairIn > 0) && S.cash >= E.fairCost(S, D), s: [
      { t: T('Ouvrez vos portes'), x: () => T('Votre argent peut aussi faire monter la réputation. Ouvrez Contrats et organisez une journée portes ouvertes, toutes les 4 minutes.'), done: () => S.fairIn > 0, to: () => [q('fair'), TAB('clients')] } ] },
    { id: 'prix', on: () => S.ch === 4, s: [
      { t: T('L\u2019énergie a une heure'), x: () => T('Elle est bon marché la nuit et chère de 18 h à 21 h. Ouvrez Salles, puis Batterie, pour voir la courbe.'), done: () => tab === 'salle' && sub === 'bat', to: () => [q('sub', 'bat'), TAB('salle')] },
      { t: T('Une batterie pour la pointe'), x: () => T('Chargez la nuit, videz le soir. Tenir toute la pointe rapporte argent et réputation.'), to: () => [q('bat')] } ] },
    { id: 'grand', on: () => S.ch === 4 && !!S.big && S.big.st !== 'run', s: [
      { t: T('Un très grand contrat'), x: () => T('Ce client veut vos trois campus à la fois. Il paie bien et retarde Ostral. Acceptez, puis préparez chaque campus.'), done: () => !S.big || S.big.st !== 'offer', to: () => ['#view ' + q('bigGo'), TAB('clients')] },
      { t: T('Préparer les campus'), x: () => T('« Aller » ouvre le campus et le bon métier. Remplacez d\u2019anciens serveurs, ou vendez-en d\u2019un autre métier pour libérer des baies.'), to: () => [q('bigat'), TAB('clients')] } ] },
    { id: 'equipe', on: () => S.ch === 4 && !S.team.length && S.cands.length > 0, s: [
      { t: T('Votre premier responsable'), x: () => T('Un commercial signe, un technicien répare, un responsable énergie gère les batteries. Recrutez celui qui vous soulage le plus.'), done: () => S.team.length > 0, to: () => [q('hire'), '[data-i^="cand:"]', TAB('team')] } ] },
    { id: 'horizon', on: () => S.ch === 5 && !!S.hz && !S.done && S.hz.ph === 0, s: [
      { t: T('Lancer Horizon'), x: () => T('La première phase demande surtout certains métiers. Vérifiez vos salles, puis lancez : Ostral n\u2019attend pas.'), done: () => S.hz.on || S.hz.ph > 0, to: () => [q('hzgo'), TAB('hz'), q('hsub', 'hz'), TAB('home')] },
      { t: T('Doser la réserve'), x: () => T('Plus vous réservez, plus Horizon avance, moins vos contrats sont servis. 50\u00a0% est un bon départ.'), to: () => ['.seg ' + q('share', '0.5'), TAB('hz'), q('hsub', 'hz'), TAB('home')] },
      { t: T('Gêner Ostral'), x: () => T('Les clients marqués « Ostral » l\u2019intéressent. Signez-les pour le retarder.'), to: () => [TAB('clients')] } ] },
    { id: 'promo', on: () => S.ch > 3 && S.team.some(E.canTrain), s: [
      { t: T('Une promotion possible'), x: () => T('Au niveau 5, une formation donne une étoile. L\u2019effet baisse d\u2019abord, puis dépasse l\u2019ancien.'), done: () => inS('man:'), to: () => ['.who:has(.up)', TAB('team')] } ] }
  ];
  const tutoOn = () => S.ch === 1 && S.tuto >= 0 && S.tuto < TUTO.length && !E.gateReady(S);
  // étape à montrer : le tutoriel du chapitre 1, sinon le premier guide utile, avec une pause entre deux
  function guide() {
    if (tutoOn()) return { s: TUTO[S.tuto], i: S.tuto, n: TUTO.length, id: '', key: 't' + S.tuto };
    if (S.ch === 1 || S.gd.off || S._gw > S.play) return null;
    const run = GUIDES.find(g => S.gd[g.id] > 0 || S.gd[g.id] === 0 && (g.on() || g.s[0].done && g.s[0].done())) || GUIDES.find(g => S.gd[g.id] == null && g.on()); if (!run) return null; const i = S.gd[run.id] || 0;
    return run.s[i] ? { s: run.s[i], i, n: run.s.length, id: run.id, key: run.id + i } : null;
  }
  const usable = sel => Array.from(document.querySelectorAll(sel)).find(el => el.offsetParent && !el.disabled);
  function step(g) { if (!g.id) { S.tuto++; if (S.tuto >= TUTO.length) S.tuto = -1; } else if (g.i + 1 < g.n) S.gd[g.id] = g.i + 1; else { S.gd[g.id] = -1; S._gw = S.play + 25; } }
  function tutoStep() { let g; while ((g = guide()) && g.s.done && g.s.done()) step(g); if (g && g.id && S.gd[g.id] == null) S.gd[g.id] = 0; }   // commencé : le geste demandé le termine, même s'il fait disparaître sa raison d'être
  function vCoach() {
    const g = guide(); if (!g || S.inc || sheet) return ''; const s = g.s;
    // pas assez d'argent pour le geste demandé : on le dit, et on montre le bouton des jobs
    return T`<div class="coach"><div class="r sp">${s.face ? `<span class="r">${window.Scene.rival('eq')}<h3>${s.t}</h3></span>` : `<h3>${s.t}</h3>`}<span class="sm mut">${g.id ? T('Guide') : T('Tutoriel')}${g.n > 1 ? ` ${g.i + 1} / ${g.n}` : ''}</span></div><p class="sm">${s.x()}${short && !g.id ? T(' <b>Pas encore assez d\u2019argent : lancez des jobs ou patientez.</b>') : ''}</p><div class="r sp">${btn('tskip', '', g.id ? T('Passer ce guide') : arm === 'tskip' ? T('Confirmer : passer') : T('Passer le tutoriel'), 'lnk')}${s.done ? '' : btn('tnext', '', g.i === g.n - 1 ? T('Terminer') : T('Compris'), 'b k')}</div></div>`;
  }
  let short = false, shown = '';
  function pointer() {
    let el = null, key = ''; short = false; const g = guide();
    if (g && g.s.to && !S.inc && !sheet) {
      // d'abord un bouton utilisable ; sinon on manque d'argent ; sinon on montre le chemin
      const nav = x => x.startsWith(q('sub')) || x.startsWith(q('tab')) || x.startsWith('.tabs') || x.startsWith('[data-a="pick"]') || x.startsWith('[data-a="sub"]') || x.startsWith('[data-a="hsub"]');
      const list = g.s.to(), seen = sel => Array.from(document.querySelectorAll(sel)).filter(x => x.offsetParent && !x.dataset.no);
      const pick = f => { for (const sel of list) { const x = f(sel); if (x) { el = x; key = g.key + sel; return true; } } return false; };
      if (!pick(sel => !nav(sel) && seen(sel).find(x => !x.disabled))) {
        if (list.some(sel => !nav(sel) && seen(sel).length)) { if (!g.id) short = true; if (!g.id) { el = usable(q('job')) || usable(TAB('home')); key = g.key + 'job'; } }
        else pick(sel => nav(sel) && seen(sel).find(x => x.getAttribute('aria-pressed') !== 'true' && !x.hasAttribute('aria-current')));
      }
    }
    document.querySelectorAll('.tgt').forEach(x => { if (x !== el) x.classList.remove('tgt'); });
    if (el) { el.classList.add('tgt'); if (shown !== key) { shown = key; el.scrollIntoView({ block: 'nearest' }); } }
  }

  /* ---------- Dossiers à trancher ---------- */
  const CATS = { client: [T('Client'), 'missions'], four: [T('Fournisseur'), 'doc'], audit: [T('Audit'), 'star'], secu: [T('Sécurité'), 'cyber'] };
  const FXN = { con: [T('Paiement des nouveaux contrats'), 1], cap: [T('Capacité de calcul'), 1], cool: [T('Froid produit'), 1], bill: [T('Facture d\u2019électricité'), -1], build: [T('Prix des équipements'), -1], depth: [T('Taille des marchés'), 1], sev: [T('Gravité des pannes'), -1] };
  const sg = v => (v > 0 ? '+' : '\u2212') + pct(Math.abs(v));
  // un effet en clair : [texte, bon ou mauvais]
  function effT(z) {
    const [k, v, t] = z;
    if (k === 'cash') return [(v > 0 ? '+' : '') + eur(v), v > 0]; if (k === 'rep') return [(v > 0 ? '+' : '\u2212') + fmtn(Math.abs(v)) + T(' réputation'), v > 0];
    if (k === 'cpay') return [T('Paiement de ce contrat : ') + sg(v - 1), v > 1]; if (k === 'cdur') return [T('Temps restant du contrat doublé'), true]; if (k === 'cend') return [T('Le client s\u2019en va, sans pénalité'), false];
    if (k === 'inc') return [T('Une panne : ') + T.low(E.INC[v].name), false];
    return [FXN[k][0] + T(' : ') + sg(v - 1) + T(' pendant ') + dur(t), (v - 1) * FXN[k][1] > 0];
  }
  const effs = l => l.map(z => { const x = effT(z); return `<li class="${x[1] ? 'gd' : 'bd'}">${x[0]}</li>`; }).join('');
  let dosR = null, cutK = '', cutV = 0;
  function cutN(v) { const k = v + ':' + Math.floor(S.play); if (k !== cutK) { cutK = k; cutV = E.dosCut(S, v); } return cutV; }
  function vDos(q) {
    return `<p class="r cat"><span class="tag">${CATS[q.cat][0]}</span><span class="sm mut">${T('Sans réponse, rien ne se passe.')}</span></p><p>${esc(q.txt)}</p>` + (q.con ? `<p class="sm mut">${T('Ce contrat paie ') + eur(q.con.pay) + T('/s, encore ') + dur(q.con.dur - q.con.t)}.</p>` : '') + '<div class="dopts">' + q.opts.map((o, i) => {
      const c = o.sure.concat(o.win).find(z => z[0] === 'cap' && z[1] < 1), n = c ? cutN(c[1]) : 0;
      return `<section class="dopt"><h3>${o.l}</h3>${o.sure.length ? `<ul>${effs(o.sure)}</ul>` : ''}${o.p == null ? '' : `<div class="odds${o.lose.length ? '' : ' nl'}" aria-hidden="true"><i style="width:${pct(o.p).replace('\u00a0', '')}"></i></div><div class="duo"><div><b class="good">${pct(o.p)}</b><ul>${o.win.length ? effs(o.win) : `<li>${T('Rien ne se passe')}</li>`}</ul></div><div><b class="${o.lose.length ? 'bad' : 'mut'}">${pct(1 - o.p)}</b><ul>${o.lose.length ? effs(o.lose) : `<li>${T('Rien ne se passe')}</li>`}</ul></div></div>`}${n ? `<p class="sm warnc">${T('Attention : ') + n + (n > 1 ? T(' contrats passeraient en coupure.') : T(' contrat passerait en coupure.'))}</p>` : ''}${btn('dos', i, `<span>${o.p == null ? T('Choisir') : T('Tenter')}</span>${o.cost ? `<span class="n">${eur(o.cost)}</span>` : ''}`, 'b k', o.cost > S.cash)}</section>`;
    }).join('') + '</div>' + btn('dosno', '', T('Laisser passer'), 'lnk cen');
  }
  const vFx = () => S.fx.length ? `<section class="card fxs"><h2>${T('Effets en cours')}</h2>${S.fx.map(x => { const g = effT([x.k, x.v, x.t]); return `<div class="kv"><span>${FXN[x.k][0]} <b class="${g[1] ? 'good' : 'bad'}">${sg(x.v - 1)}</b></span><span class="n">${dur(x.t)}</span></div>`; }).join('')}</section>` : '';
  const mmss = t => { t = Math.ceil(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const dosOn = () => S.dos ? E.dosNow(S, D) : null;

  /* ---------- Alerte d'incident ---------- */
  function vAlert() {
    const z = S.hz && S.hz.fin && !(wide.matches ? tab === 'hz' : tab === 'home' && hsub === 'hz') ? btn('tab', 'hz', T`<span>${svg('clock', 16)}Assemblage final</span><span class="n">${dur(E.FIN.t - S.hz.fin.t)} ›</span>`, 'incm ok') : '';
    return z + OTH.map(o => btn('focus', o.i, `<span>${svg(E.INC[o.id].icon, 16)}${nm(o.site)} : ${T.low(E.INC[o.id].name)}, ${o.cut ? o.cut + T(' contrat') + (pl(o.cut)) + T(' en coupure') : o.hurt ? T('service réduit') : o.id !== 'drill' && o.rel ? T('relayée') : T('sans impact')}</span><span class="n">${dur(o.t)} ›</span>`, 'incm' + (o.hurt ? '' : ' ok'))).join('') + vInc() + (!wide.matches && !S.inc && dosOn() ? btn('sheet', 'dos', `<span>${svg('doc', 16)}${dosOn().name}</span><span class="n">${dur(S.dos.t)} ›</span>`, 'incm dosl') : '') + vCoach();
  }
  function vInc() {
    const c = S.inc; if (!c) return '';
    if (c.safe) return T`<div class="inc ok"><div class="r"><span class="ico">${svg(E.INC.power.icon, 24)}</span><div class="gr"><h3>Exercice : votre première panne</h3><p class="sm mut">${c.mode === 'fix' ? T('Bien joué. La réparation est en cours.') : T('Le courant faiblit. En vrai, vos serveurs ralentiraient et vos clients s\u2019en plaindraient. Cette fois, rien n\u2019est perdu. Choisissez « Réparer » : c\u2019est offert.')}</p></div><span class="n sm">${dur(c.t)}</span></div>${c.mode ? '' : T`<div class="bs">${btn('repair', '', T('<span>Réparer</span><span class="n">offert</span>'), 'b k tgt')}</div><p class="sm mut" style="margin-top:6px">Les prochaines pannes seront réelles. Une réserve de courant et de froid les absorbe toute seule.</p>`}<span class="eb" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></span></div>`;
    if (c.id === 'drill' || c.id === 'test') { const ts = c.id === 'test', cut = S.con.filter(x => D.ratio[x.id] < 0.999).length; return `<div class="inc ${cut ? '' : 'ok'}"><div class="r"><span class="ico">${svg('grid', 24)}</span><div class="gr"><h3>${ts ? T('Test de résilience') : T('Exercice de bascule : ') + nm(S.site)}</h3><p class="sm mut">${cut ? T`${ts ? T('La réserve') : T('Le réseau')} ne suffit pas : ${cut} contrat${pl(cut)} en coupure.` : ts ? T('Votre réserve tient tous vos contrats.') : T('Campus coupé. Les autres tiennent tous ses contrats.')}</p></div><span class="n sm">${dur(c.t)}</span>${btn('stopdrill', '', T('<span>Interrompre</span>'), 'pill')}</div><span class="eb" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></span></div>`; } const def = E.INC[c.id], hurt = E.incHurts(S, D);
    // masquée : il reste une ligne discrète, et le message complet revient si la panne s\u2019aggrave
    if (hid && hid.c === c && !(hurt && !hid.hurt) && c.casc === hid.casc) return btn('show', '', T`<span>${svg(def.icon, 16)}${def.name} en cours, ${hurt ? (c.mode === 'fix' ? T('réparation en cours') : T('effet limité')) : T('sans impact')}</span><span class="n">${dur(c.t)}</span>`, 'incm' + (hurt ? '' : ' ok'), false, T(' aria-label="Panne en cours, afficher le détail"'));
    const rc = E.riskCost(S);
    const what = c.id === 'cyber' ? T('Les ventes au marché libre s\u2019effondrent.') : c.id === 'srv' ? T`Les serveurs ${E.FAMILIES[c.f].long} perdent ${pct(c.sev)} de capacité.` : T`Capacité ${c.id === 'power' ? T('électrique') : T('de froid')} : \u2212${pct(c.sev)}. Service rendu à ${pctf(D.eff)}.`;
    const danger = S.con.filter(x => D.ratio[x.id] < 0.999).length;
    const fixing = c.mode === 'fix';
    return `<div class="inc ${hurt ? '' : 'ok'}"><div class="r"><span class="ico">${svg(def.icon, 24)}</span><div class="gr"><h3>${def.name}${c.casc ? T(' en cascade') : ''}${!hurt ? (D.helped ? T(' : relayée') : T(' : absorbée')) : ''}</h3><p class="sm mut">${hurt ? what + (danger ? T` ${danger} contrat${pl(danger)} en coupure.` : '') : D.helped ? T('Vos autres campus prennent le relais. Aucun client ne s\u2019en aperçoit.') : T('Votre réserve tient. Aucun client ne s\u2019en aperçoit.')}</p></div><span class="n sm">${dur(c.t)}</span>${!hurt || c.mode ? btn('hide', '', '×', 'round', false, T(' aria-label="Masquer ce message"')) : ''}</div>
      ${fixing ? T('<p class="sm" style="margin-top:6px">Réparation en cours.</p>') : hurt ? `<div class="bs">${btn('repair', '', T`<span>Réparer</span><span class="n">${eur(c.cost)}</span>`, 'b', S.cash < c.cost)}${c.mode ? '' : btn('soften', '', T('<span>Limiter</span><small>moitié moins grave, plus long</small>'), 'b o')}${c.mode || c.tried ? '' : btn('risk', '', T`<span>Tenter</span><span class="n">${eur(rc)} · ${pct(E.RISK_ODDS)}</span>`, 'b o', S.cash < rc)}</div>` : ''}<span class="eb" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></span></div>`;
  }

  /* ---------- Navigation ---------- */
  function vTabs() {
    const t = [['home', T('Ensemble'), 'home'], ...(hzTab() ? [['hz', T('Horizon'), 'star']] : []), ['salle', net() ? T('Salles') : T('Salle'), 'salle']]; if (showRech()) t.push(['rech', T('Recherche'), 'rech']); if (showTeam()) t.push(['team', T('Équipe'), 'team']); if (showCli()) t.push(['clients', T('Contrats'), 'missions']);
    const dot = { rech: openRes().some(r => r.cost <= S.cash), clients: S.offers.length > 0 && slots(), home: !!E.gateReady(S) || specs().length > 0, team: showTeam() && S.cands.some(c => c.cost <= S.cash && E.landing(S, c) >= 0) || showTeam() && S.team.some(c => E.canTrain(c) && E.trainCost(S, c) <= S.cash) }, cur = wide.matches && tab === 'home' ? 'salle' : tab;
    return t.map(x => btn('tab', x[0], `${svg(x[2], 22)}<span>${x[1]}</span>${dot[x[0]] ? T('<span class="dot" aria-label="à voir"></span>') : ''}`, '', false, cur === x[0] ? ' aria-current="page"' : '')).join('') + (wide.matches && dosOn() ? btn('sheet', 'dos', `${svg('doc', 20)}<span class="lb">${T('Dossier')}</span><span class="n">${mmss(S.dos.t)}</span>`, 'dosb', false, ` aria-label="${T('Dossier à trancher : ') + dosOn().name}"`) : '');
  }

  /* ---------- Fenêtres : explications et choix ---------- */
  const tranches = ch => E.WORKS.filter(w => w.ch === ch), total = ch => eur(tranches(ch).reduce((a, w) => a + w.cost, 0));
  const goal = (title, how) => T`<div class="aim"><p class="sm mut">Votre objectif</p><h3>${title}</h3><p class="sm">${how}</p></div><h3 style="margin-top:14px">Ce qui change</h3>`;
  const ostr = (mood, t, x, more) => `<div class="ost">${window.Scene.rival(mood)}<div class="gr"><h3>${t}</h3><p class="sm">${x}</p>${more || ''}</div></div>`;
  const withOst = (g, o) => g.replace('<h3 style="margin-top:14px">', o + '<h3 style="margin-top:14px">');
  // une demande telle qu'elle apparaîtra, pour reconnaître la marque d'Ostral
  const ostDemo = () => `<div class="odemo" aria-hidden="true">${fi('web')}<b>${T('Radio Tangente')} ${T(' <span class="chip k">Ostral</span>')}</b><span class="sm mut">${T('encore ')}${dur(E.RIVAL.exp * E.DIFF[S.diff].covet)}</span></div>`;
  const ostRules = () => `${ostDemo()}<div class="orule"><p class="sm"><b class="good">${T('Vous signez avant lui')}</b><br>${T('Le client est à vous, et votre réputation monte.')}</p><p class="sm"><b class="bad">${T('Vous tardez')}</b><br>${T('Ostral signe, et le client disparaît de votre liste.')}</p></div>`;
  const chScreen = () => ['intro', 'ch2', 'ch3', 'ch4', 'ch5'][S.ch - 1];
  const kv = (a, b, c) => `<div class="kv ${c || ''}"><span>${a}</span><span class="n">${b}</span></div>`;
  function vSheet() {
    if (!sheet) return ''; const [k, id, id2] = sheet.split(':'); let t = '', b = '', close = T('Fermer'), wid = 0;
    if (k === 'dos' && dosR) {
      const r = dosR; t = r.name; b = `<div class="dres ${r.ok === false ? r.eff.length ? 'ko' : 'nl' : 'ok'}"><h3>${r.ok == null ? T('C\u2019est fait') : r.ok ? T('Pari gagné') : r.eff.length ? T('Pari perdu') : T('Sans suite')}</h3><p class="sm mut">${r.l}${r.cost ? ' : \u2212' + eur(r.cost) : ''}</p>${r.eff.length ? `<ul>${effs(r.eff)}</ul>` : `<p class="sm">${T('Rien ne se passe. Vous n\u2019avez rien perdu d\u2019autre.')}</p>`}</div>`;
    } else if (k === 'dos') { const q = dosOn(); t = q ? q.name : T('Dossier refermé'); close = T('Plus tard'); wid = q ? 1 : 0; b = q ? vDos(q) : `<p class="sm mut">${T('Ce dossier n\u2019est plus d\u2019actualité. Un autre viendra dans quelques minutes.')}</p>`;
    } else if (k === 'net') {
      t = T('D\u2019où vient votre revenu ?');
      b = net() ? camps().map(c => kv(nm(c.site), (c.d.net >= 0 ? '+' : '') + eur(c.d.net))).join('') + kv(T('Net par seconde'), eur(NT), 'tot') + T`<h3 style="margin:16px 0 4px">Détail : ${nm(S.site)}</h3>` : '';
      b += S.con.map(c => kv(T('Contrat ') + esc(c.client), '+' + eur(c.pay * D.ratio[c.id]))).join('') + E.FAM.filter(f => D.spot[f].rev > 0).map(f => kv(T('Marché libre, ') + E.FAMILIES[f].long, '+' + eur(D.spot[f].rev))).join('') + (D.hzRev > 0 ? kv(T('Horizon'), '+' + eur(D.hzRev)) : '') + kv(T('Électricité'), '\u2212' + eur(D.bill)) + kv(T('Entretien énergie et froid'), '\u2212' + eur(D.upkeep)) + (D.wages ? kv(T('Salaires des responsables'), '\u2212' + eur(D.wages)) : '') + kv(net() ? T('Net de ce campus') : T('Net par seconde'), eur(D.net), 'tot') + T`<p class="sm mut">Bonus déjà compris dans les prix du marché : +${pct(D.bonus - 1)} (succès, héritage, label bas carbone).</p>` + vFx();
    } else if (k === 'caps') {
      const v = A.map(d => gx(d, 'racks')), n = i => v.reduce((x, y) => x + y[i], 0); t = T('Tous vos campus'); b = vTotal('in') + (net() ? '<div class="list">' + btn('sheet', 'racks', `<span>${T('Baies occupées')}</span><span class="n">${n(0)} / ${n(1)} ›</span>`, 'li go') + '</div>' : '');
    } else if ((k === 'power' || k === 'cool' || k === 'racks') && net() && !id) {
      t = { power: T('Énergie'), cool: T('Froid'), racks: T('Baies') }[k] + T(' : tous les campus');
      b = '<div class="list">' + camps().map(c => { const v = gx(c.d, k), r = v[0] / v[1], f = x => k === 'racks' ? x : kw(x); return btn('gfo', k + ':' + c.i, `<span class="gr"><span class="r sp"><b>${nm(c.site)}</b><span class="n sm ${k !== 'racks' && r > 1.0001 ? 'bad' : 'mut'}">${f(v[0])} / ${f(v[1])}${k === 'racks' ? '' : ' · ' + pctf(r)}</span></span>${trk(r, k === 'racks' ? 'w0' : r > 1 ? 'c' : r > 0.9 ? 'w' : '')}</span><span aria-hidden="true">›</span>`, 'li gfo'); }).join('') + '</div>';
    } else if (k === 'power' || k === 'cool') {
      const p = k === 'power', L = E.INFRA.filter(x => x.g === k && S.owned[x.id]); t = (p ? T('Énergie') : T('Froid')) + (net() ? ' : ' + nm(S.site) : '');
      b = kv(T('Consommé par les serveurs'), kw(D.kw)) + kv(T('Installation de base'), kw(8 * (p ? 1 : D.m.cool))) + L.map(x => kv(S.owned[x.id] + ' × ' + x.name, kw(S.owned[x.id] * x.kw * (p ? (x.id === 'pw2' ? E.SITES[S.site].solar : 1) : D.m.cool)))).join('') + (S.inc && (S.inc.id === k || S.inc.casc) ? kv(T('Panne en cours'), '\u2212' + kw((p ? D.rawSupply : D.rawCool) - (p ? D.supply : D.cool))) : '') + kv(T('Disponible'), kw(p ? D.supply : D.cool), 'tot') + (p ? kv(T('Part décarbonée'), pctf(D.green)) + `<p class="sm mut">${D.label ? T('Label bas carbone obtenu : prix du marché +8\u00a0%.') : T('Label bas carbone à partir de 80\u00a0% : prix du marché +8\u00a0%.')}</p>` : kv('PUE', T.dec(D.pue.toFixed(2))) + T('<p class="sm mut">Le PUE compare l\u2019énergie totale à celle des serveurs. 1,0 serait parfait : tout le reste est dépensé pour refroidir.</p>'));
    } else if (k === 'racks') { t = T('Baies') + (net() ? ' : ' + nm(S.site) : ''); b = E.SERVERS.filter(x => S.owned[x.id]).map(x => kv(S.owned[x.id] + ' × ' + x.name, fmtn(S.owned[x.id] * E.mastFx(S, x.id).rack))).join('') + kv(T('Total'), fmtn(D.racks) + ' / ' + D.m.slots, 'tot') + T('<p class="sm mut">Salle pleine, un petit serveur se remplace par un plus gros avec 40\u00a0% de remise. Des recherches ajoutent des baies.</p>'); } else if (k === 'fam') {
      const x = D.spot[id], F = E.FAMILIES[id]; t = F.long;
      b = T`<p class="sm mut">${F.desc} La capacité se compte en unités par seconde (u/s). Un contrat passe avant le marché : la part vendue au marché reste disponible pour un contrat.</p>` + kv(T('Capacité disponible'), cap(D.avail[id])) + kv(T('Réservé aux contrats'), cap(D.res[id])) + (D.hzw[id] ? kv(T('Confié à Horizon'), cap(D.hzw[id])) : '') + kv(T('Vendu au marché libre'), cap(x.sold)) + kv(T('Invendu'), cap(x.rest - x.sold)) + kv(T('Prix unitaire actuel'), (EN ? '€' + x.price.toFixed(2) : T.dec(x.price.toFixed(2)) + '\u00a0€')) + kv(T('Revenu du marché libre'), eur(x.rev) + '/s', 'tot') + T`<p class="sm mut">Ce marché absorbe facilement jusqu\u2019à ${cap(x.D)}. Au-delà, chaque unité se vend de moins en moins bien. La réputation l\u2019agrandit.${net() ? T(' Demande locale : ') + pct(E.SITES[S.site].dem[id]) + '.' : ''}</p>`;
    } else if (k === 'rep') { const r = E.repProgress(S); t = T('Réputation ') + r.level; b = trk(r.cur / r.need) + kv(T('Vers le niveau ') + (r.level + 1), pt1(r.cur) + ' / ' + pt1(r.need + 0.05)) + kv(T('Contrats honorés'), S.st.honored) + kv(T('Contrats perdus'), S.st.lost) + kv(T('Pannes absorbées'), S.st.absorbed) + T('<p class="sm mut">Chaque niveau agrandit tous les marchés de 45\u00a0% et débloque des équipements. Un contrat perdu la fait baisser, d\u2019autant plus que vous êtes connu.</p>'); } else if (k === 'mast' && E.byId[id].g !== 'srv') {
      const x = E.byId[id], n = S.owned[id] || 0, one = x.kw * (x.g === 'power' ? (id === 'pw2' ? E.SITES[S.site].solar : 1) : D.m.cool); t = x.name;
      b = kv(T('Installés ici'), n) + kv(T('Chacun apporte'), '+' + kw(one)) + (n ? kv(T('Au total'), '+' + kw(one * n), 'tot') : '') + `<p class="sm mut">${x.g === 'cool' ? T('Surcoût électrique : ') + pct(x.ovh) + '.' : x.carbon === null ? T('Alimenté par le réseau local, à ') + pct(1 - D.m.grid) + T(' décarboné.') : x.carbon > 0.5 ? T('Source carbonée : elle éloigne le label bas carbone.') : T('Source décarbonée : elle rapproche du label bas carbone.')}</p>` + sellBtn(x);
    } else if (k === 'mast' || k === 'spec') {
      const m = E.mastery(S, id), x = E.byId[id], n = [[10, T('Capacité +10\u00a0%')], [20, T('Choix d\u2019une spécialité')], [35, T('Prix d\u2019achat \u221215\u00a0%')], [50, T('Capacité +25\u00a0%')]]; t = x.name;
      b = kv(T('Maîtrise'), m.lvl + ' / ' + E.MAX_MAST) + trk(m.lvl >= E.MAX_MAST ? 1 : m.cur / m.need) + T`<p class="sm mut" style="margin:8px 0">Chaque niveau ajoute 1\u00a0% de capacité à ce modèle. Il progresse tant que vos serveurs tournent.</p>` + n.map(v => T`<div class="kv"><span class="${m.lvl >= v[0] ? 'good' : ''}">Niveau ${v[0]}</span><span>${v[1]}</span></div>`).join('');
      if (m.choice) b += T`<h3 style="margin-top:12px">Quelle spécialité ? Le choix est définitif.</h3>` + btn('spec', id + ':dense', T('<span>Dense<br><span class="sm" style="font-weight:400">Occupe 20\u00a0% de baies en moins</span></span>'), 'b o') + btn('spec', id + ':eco', T('<span>Sobre<br><span class="sm" style="font-weight:400">Consomme 20\u00a0% d\u2019énergie en moins</span></span>'), 'b o');
      else if (m.spec) b += kv(T('Spécialité'), m.spec === 'eco' ? T('Sobre') : T('Dense'));
      if (k === 'mast') b += sellBtn(x);
    } else if (k === 'lic') { t = T('La course à la licence'); close = T('Compris'); b = E.licLive(S) ? licBody() : `<p class="sm mut">${T('La course est terminée.')}</p>`;
    } else if (k === 'bilan') { wid = 1; t = T('Chapitre ') + S.ch + T(' terminé'); close = T('Pas encore'); b = vBilan();
    } else if (k === 'move' || k === 'open') {
      const f = k === 'move', first = f || !net(), L = Object.keys(E.SITES).filter(x => x !== 'home' && (f ? !E.SITES[x].ch : !E.taken(S).includes(x)));
      t = f ? T('Où construire ?') : first ? T('Où ouvrir le deuxième campus ?') : T('Où ouvrir le troisième campus ?'); close = T('Pas encore');
      b = `<p class="sm mut">${f ? T('Ce campus vous suivra jusqu\u2019à la fin du jeu. Vos recherches et votre réputation aussi.') : T('Chaque campus vend à son propre marché. Cherchez un site qui complète les vôtres.')}</p>` + L.map(x => { const q = E.SITES[x]; return btn('site', x, `<b>${q.name}</b><p class="sm good">${q.plus}</p><p class="sm bad">${q.minus}</p>${f ? '' : `<span class="need">${E.FAM.map(y => `<span>${fi(y)}<span class="n sm ${q.dem[y] >= 1.4 ? 'good' : q.dem[y] < 1 ? 'bad' : ''}">${pct(q.dem[y])}</span></span>`).join('')}</span>`}`, 'site', false, ` aria-pressed="${site === x}"`); }).join('') + (f ? '' : T('<p class="sm mut" style="margin-top:8px">Les pourcentages indiquent la demande locale par métier.</p>')) + btn(f ? 'move' : 'expand', '', site ? T('Construire : ') + nm(site) : T('Choisissez un site'), 'b k c', !site);
    } else if (k === 'voc') {
      t = T('Vocation : ') + nm(S.site); close = T('Plus tard');
      b = T`<p class="sm mut">Un métier gagne ${pct(E.VOC + D.m.voc)} de capacité sur ce campus. Le choix est définitif.</p>` + E.FAM.map(f => btn('voc', f, arm === 'voc' + f ? T`<span>Confirmer : ${E.FAMILIES[f].long}</span>` : T`<span class="r">${fi(f)}<span>${E.FAMILIES[f].long}</span></span><span class="sm mut">demande locale ${pct(E.SITES[S.site].dem[f])}</span>`, arm === 'voc' + f ? 'b d' : 'b o')).join('');
    } else if (k === 'camp') {
      const q = E.SITES[S.site], x = E.drillTest(S, A), gr = S.con.some(c => c.grace > 0); t = q.name;
      const why = !D.m.relay ? T('Il faut d\u2019abord la recherche « Interconnexion des campus ».') : !S.con.length ? T('Il faut au moins un contrat sur ce campus.') : S.inc || OTH.length ? T('Attendez la fin de la panne en cours.') : gr ? T('Attendez la mise en service du dernier contrat.') : S.drillIn > 0 ? T('Prochain exercice possible dans ') + dur(S.drillIn) + '.' : '';
      b = `<p class="sm good">${q.plus}</p><p class="sm bad">${q.minus}</p>` + kv(T('Vocation'), S.voc ? E.FAMILIES[S.voc].long : T('à choisir')) + kv(T('Contrats honorés ici'), S.chon) + E.FAM.map(f => T`<div class="kv"><span>Demande locale, ${E.FAMILIES[f].name}</span><span class="n ${q.dem[f] >= 1.4 ? 'good' : q.dem[f] < 1 ? 'bad' : ''}">${pct(q.dem[f])}</span></div>`).join('') + (S.voc ? '' : btn('voc1', S.cur, T('Choisir la vocation'), 'b k c')) + (tab === 'salle' ? '' : btn('room', '', T('Ouvrir la salle'), 'b o c')) +
        T`<h3 style="margin-top:16px">Exercice de bascule</h3><p class="sm mut">Vous coupez ce campus pendant ${E.DRILL_T} secondes. Si les autres tiennent tous ses contrats, vous gagnez ${fmtn(E.DRILL_REP * E.REP_X)} points de réputation. Sinon, les contrats subissent la coupure.</p>` + (x && D.m.relay ? Object.keys(x.need).map(f => { const r = E.backup(S, { [f]: x.need[f] }, A); return T`<div class="kv"><span>Secours en ${E.FAMILIES[f].name}</span><span class="n ${r >= 1 ? 'good' : 'bad'}">${r >= 1 ? T('suffisant') : T('il manque ') + cap(x.need[f] * (1 - r))}</span></div>`; }).join('') : '') + (why ? `<p class="sm warnc" style="margin-top:8px">${why}</p>` : btn('drill', '', arm === 'drill' ? T('Confirmer : couper malgré le risque') : T('Couper le campus'), x && x.ok ? 'b k c' : 'b d c'));
    } else if (k === 'mv') {
      const c = S.con.find(v => v.id === +id); t = T('Déplacer un contrat');
      b = c ? T`<p class="sm mut">${esc(c.client)} : ${Object.keys(c.need).map(f => cap(c.need[f]) + ' en ' + E.FAMILIES[f].name).join(', ')}. Le transfert coûte ${eur(E.moveFee(c))} et 20 secondes de remise en service.</p>` + camps().filter(q => !q.on).map(q => { const k2 = E.cover(S, c, q.d) >= 1 && !(c.eco && q.d.green < E.ECO_MIN); return btn('mvto', c.id + ':' + q.i, `<span>${nm(q.site)}</span><span class="sm ${k2 ? 'good' : 'bad'}">${k2 ? T('capacité disponible') : T('capacité insuffisante')}</span>`, 'b o', !k2 || S.cash < E.moveFee(c)); }).join('') : T('<p class="sm mut">Ce contrat est terminé.</p>');
    } else if (k === 'todo') { const l = todos(); t = T('Décisions en attente'); b = `<div class="list">${l.length ? l.join('') : T('<p class="sm mut">Plus rien à décider pour l\u2019instant.</p>')}</div>`;
    } else if (k === 'hz') { t = T('Horizon, mode d\u2019emploi'); b = T('<ul><li><b>Horizon est servi d\u2019abord.</b> Contrats et marché prennent ce qui reste.</li><li><b>Au-delà de 50\u00a0% de réserve, le rendement baisse.</b> 85\u00a0% de rendement à 75\u00a0%, 70\u00a0% à 100\u00a0%.</li><li><b>Une panne non absorbée fait reculer</b> au dernier point de sauvegarde, marqué par un trait sur la barre.</li><li><b>Ostral profite des clients que vous lui laissez.</b> Chaque client pris le retarde.</li></ul>');
    } else if (k === 'offer') { const o = S.offers.find(x => x.id === +id); t = o ? esc(o.client) : T('Demande expirée'); close = T('Plus tard'); b = o ? vOffer(o, true) : T('<p class="sm mut">Ce client est parti voir ailleurs. Un autre arrive bientôt.</p>');
    } else if (k === 'con') { const c = inCamp(+id, () => S.con.find(x => x.id === +id2)); t = c ? esc(c.client) : T('Contrat terminé'); b = c ? inCamp(+id, () => conBody(c, +id)) : T('<p class="sm mut">Ce contrat est terminé.</p>');
    } else if (k === 'cand') { const c = S.cands.find(x => x.id === +id); t = c ? esc(c.name) : T('Candidat parti'); b = c ? T`<div class="r cand">${face(c)}<div class="gr"><b>${E.ROLES[c.role].name}</b> <span class="stars">${stars(c)}</span><p class="sm">${fxOf(c)}</p></div></div><p class="sm mut">${E.ROLES[c.role].auto}. Salaire : ${c.star}\u00a0% du revenu de son campus.</p>${hireBtn(c)}` : T('<p class="sm mut">Il a trouvé un autre poste, ou vous venez de le recruter.</p>');
    } else if (k === 'acq') { t = T('Recherches acquises'); wid = 1; b = `<div class="list tri">${E.RES.filter(r => E.resState(S, r, D.L) === 'have').map(r => `<div class="li res">${ico(r)}<span class="gr"><b>${r.name}</b><span class="sm mut">${r.eff}</span></span></div>`).join('')}</div>`;
    } else if (k === 'rest') { t = T('Recherches à lancer'); b = `<div class="list">${openRes().filter(r => !r.alt).sort((x, y) => x.cost - y.cost).map(resRow).join('')}</div>`;
    } else if (k === 'path') { wid = 1; t = T('Votre parcours'); b = vPath();
    } else if (k === 'aide') { wid = 1; t = T('Aide'); b = vAide();
    } else if (k === 'save') { t = T('Sauvegarde'); b = vSave();
    } else if (k === 'set') { t = T('Réglages'); wid = 1; b = vSet();
    } else if (k === 'other') { t = T('Partie ouverte ailleurs'); close = T('Reprendre ici'); b = T('<p class="sm">Le jeu vient d’avancer dans une autre fenêtre. Celle-ci est en pause, pour ne rien écraser.</p>');
    } else if (k === 'man') {
      const c = S.team.find(x => x.id === +id), P = E.posts(S); t = c ? esc(c.name) : T('Responsable');
      b = c ? `<div class="r cand">${face(c)}<div><b>${E.ROLES[c.role].name}</b><br><span class="stars">${stars(c)}</span> <span class="sm mut">${c.at != null && camps()[c.at] ? nm(camps()[c.at].site) : T('en réserve')}</span></div></div>` + T`<p class="sm" style="margin:8px 0">${E.ROLES[c.role].auto}. Effet actuel : <b>${fxOf(c)}</b>.</p>` + kv(T('Niveau'), c.lvl + ' / ' + E.MAX_LVL) + trk(c.lvl >= E.MAX_LVL ? 1 : c.xp / E.lvlNeed(c.lvl)) + T`<p class="sm mut" style="margin:6px 0">Il progresse tant qu\u2019il est en poste. Salaire : ${c.star}\u00a0% du revenu de son campus.</p>` + vTrain(c) + camps().filter(q => q.i !== c.at).map(q => { const l = S.team.filter(x => x.at === q.i), dup = l.some(x => x.role === c.role), full = l.length >= P; return btn('assign', c.id + ':' + q.i, T`<span>Affecter à ${nm(q.site)}</span><span class="sm ${dup || full ? 'bad' : 'good'}">${dup ? T('métier déjà pris') : full ? T('complet') : T('poste libre')}</span>`, 'b o', dup || full); }).join('') + (c.at != null ? btn('assign', c.id + ':', T('Mettre en réserve'), 'b o') : '') + btn('fire', c.id, arm === 'fire' + c.id ? T('Confirmer le départ') : T('Se séparer de cette personne'), arm === 'fire' + c.id ? 'b d c' : 'lnk') : T('<p class="sm mut">Cette personne est partie.</p>');
    } else if (k === 'ch5') { wid = 1;
      t = T('Chapitre 5 : Horizon'); close = T('C\u2019est parti');
      b = withOst(goal(T('Achever le calcul du siècle'), T('Cinq phases de calcul, puis un assemblage final de deux minutes, tous campus mobilisés.')), ostr('win', T('Ostral passe à l\u2019attaque'), T('Il ne se contente plus de vos clients : il lance le même calcul que vous. Une course en cinq phases commence.'), `<div class="orule"><p class="sm"><b class="good">${T('Pour le ralentir')}</b><br>${T('Prenez-lui des clients, ou lancez une campagne de communication.')}</p><p class="sm"><b class="bad">${T('Attention')}</b><br>${T('S\u2019il est distancé, il accélère.')}</p></div>`)) + T`<ul><li><b>Réservez une part de capacité à Horizon.</b> Il est servi en priorité : contrats et marché prennent ce qui reste. À vous de doser.</li><li><b>Chaque phase veut d\u2019autres métiers.</b> Stockage, IA, science : adaptez vos salles avant de la lancer.</li><li><b>Les points de sauvegarde.</b> Une panne non absorbée ramène au dernier. Rien n\u2019est jamais perdu en entier.</li></ul><p class="sm mut">Pas d\u2019échec possible, mais une médaille à la fin : or, argent ou bronze.</p>`;
    } else if (k === 'ch4') { wid = 1;
      t = T('Chapitre 4 : l\u2019opérateur'); close = T('C\u2019est parti');
      b = withOst(goal(T('Obtenir la licence d\u2019opérateur mondial'), T`Financez ses quatre tranches (${total(4)} au total) et atteignez la réputation ${E.FINAL4.rep}.`), ostr('eq', T('Ostral veut la même licence'), T('Dès votre première tranche, une course commence : à qui financera les trois suivantes. Il continue aussi de viser vos clients.') + (S.st.rvw + S.st.rvl ? ' ' + T('Clients disputés avec Ostral') + T(' : ') + T`Vous ${S.st.rvw}, Ostral ${S.st.rvl}` + '.' : ''))) + T`<ul><li><b>L\u2019énergie a un prix qui bouge.</b> Vous achetez désormais au prix de gros : bon marché la nuit, très cher de 18 h à 21 h, à l\u2019heure de chaque campus. Une journée dure 8 minutes.</li><li><b>Les batteries.</b> Chargez la nuit, videz le soir. Tenir toute la pointe, c\u2019est un effacement : argent et réputation.</li><li><b>Les responsables.</b> Recrutez des gens qui réparent, signent ou gèrent l\u2019énergie à votre place.</li></ul><p class="sm mut">Votre revenu va baisser un peu au début : c\u2019est la nouvelle facture d\u2019électricité. Une prime de départ vous permet de recruter tout de suite.</p>`;
    } else if (k === 'ch3') { wid = 1;
      t = T('Chapitre 3 : le réseau'); close = T('C\u2019est parti');
      b = withOst(goal(T('Bâtir le centre de pilotage mondial'), T`Financez ses quatre tranches (${total(3)} au total) et atteignez la réputation ${E.FINAL3.rep}.`), ostr('eq', T('Un concurrent arrive : Ostral'), T('Cet opérateur veut grandir aussi vite que vous. De temps en temps, il vise un client qui vient vous voir. La demande porte alors sa marque :'), ostRules())) + T`<ul><li><b>Tous vos campus tournent en même temps.</b> Changez de campus avec les boutons en haut de l\u2019écran. L\u2019argent, la réputation et la recherche sont communs.</li><li><b>Chaque site a sa demande.</b> Un même serveur rapporte plus là où son métier est recherché.</li><li><b>Placez chaque contrat</b> là où la capacité existe, ou là où le client le préfère pour être mieux payé.</li><li><b>Reliez les campus</b> par la recherche : la capacité libre de l\u2019un secourt les contrats de l\u2019autre.</li></ul><p class="sm mut">Votre nouveau campus démarre avec 12 serveurs. Première décision : sa vocation.</p>`;
    } else if (k === 'ch2') {
      t = T('Chapitre 2 : les clients'); close = T('C\u2019est parti');
      b = goal(T('Financer un deuxième campus'), T`Trois tranches de travaux (${total(2)} au total) et la réputation ${E.FINAL.rep}.`) + T`<ul><li><b>Quatre types de charge.</b> Web, stockage, IA et calcul scientifique ont chacun leurs serveurs et leur marché.</li><li><b>Un niveau de service à promettre.</b> Critique paie bien plus, mais une seule panne non absorbée suffit à tout perdre.</li><li><b>La redondance.</b> Une réserve d\u2019énergie et de froid absorbe les pannes. Réparer prend 12 secondes : trop long pour un contrat critique.</li><li><b>La réputation</b> agrandit vos marchés et débloque la suite.</li></ul>`;
    } else if (k === 'intro') {
      t = 'Uptimopolis'; close = T('Commencer');
b = T`<p style="text-align:center;margin-bottom:12px">Vous reprenez une salle de serveurs presque vide. Faites-en un opérateur mondial.</p>${S.ng ? T`<p class="sm mut">Nouvelle partie + : +${pct(S.perk)} de capacité, mais des pannes plus graves.</p>` : ''}${S.legacy ? T`<p class="sm good">Trophée ${LEG[S.legacy]} pour votre partie 2.x : +${S.legacy * 2}\u00a0% sur tous vos prix.</p>` : ''}` + (S.ch === 1 && S.play < 60 ? vDiff() : '');
    } else if (k === 'away' && awayR) {
      const o = E.current(S), p = o && !o.gate ? o.p(S, D) : null; t = T('Bon retour'); close = T('Reprendre');
      b = T`<div class="r cand"><span class="fi big-fi t-star">${svg('coin', 24)}</span><div class="gr"><h3>+${eur(awayR.got)}</h3><p class="sm mut">${pct(E.AWAY_RATE)} de votre revenu pendant ${dur(awayR.t)}${awayR.full ? T(', le maximum') : ''}.</p></div></div>` +
        (p ? T`<div class="aim"><p class="sm mut">Vous étiez en train de</p><h3>${o.name}</h3>${trk(Math.max(0, p[0] / p[1]))}</div>` : '') + T('<p class="sm mut" style="margin-top:10px">Rien ne s\u2019est passé sans vous : ni panne, ni contrat perdu. Vos contrats reprennent là où ils en étaient.</p>');
    } else if (k === 'news') {
t = T('Version 0.27'); b = T('<ul><li><b>Nouveau nom, nouveau logo :</b> Racktopia devient Uptimopolis. Votre partie continue sans changement.</li><li><b>Une équipe au complet.</b> Au chapitre 4, réputation 34, la recherche « Direction de campus » ouvre un quatrième poste sur chaque campus.</li><li><b>Recruter devient raisonnable :</b> 40\u00a0Md€ au plus par étoile, et toujours un candidat pour vos postes libres.</li><li><b>Le responsable énergie vaut son salaire :</b> vos effacements sont mieux payés grâce à lui.</li><li><b>Le chapitre 2 attend moins.</b> Journées portes ouvertes, un contrat de plus et des tranches moins chères.</li></ul>');
    } else if (k === 'end') {
      const e = S.done, c = (v, l, k) => `<span><b class="n ${k || ''}">${v}</b>${l}</span>`; wid = 1; t = T('Horizon est achevé'); close = T('Continuer en partie libre');
      b = `<div class="bil fin"><div class="bhero"><img class="lge" src="icons/logo.svg" alt="" width="1044" height="964"><div class="medal m${e.medal}">${svg('trophy', 96)}<h3>${T`Médaille ${MEDM[e.medal]}`}</h3></div>${confetti()}</div><div><p>${T('D\u2019une salle presque vide au calcul du siècle : vous avez terminé Uptimopolis.')}${e.won >= 3 ? T(' Ostral vous félicite, un peu vexé.') : T(' Ostral a couru plus vite, mais c\u2019est votre résultat qui a tenu.')}</p>` +
        `<div class="cells bcells">${c(e.won + ' / 5', T('phases avant Ostral'), e.won >= 3 ? 'good' : '')}${c(dur(e.play), T('de jeu'))}${c(dur(e.ch5), T('au chapitre 5'))}${c(e.back, e.back > 1 ? T('retours en arrière') : T('retour en arrière'))}${c(e.take, T('clients pris à Ostral'))}${c(e.honored, T('contrats honorés'), 'good')}${c(e.lost, T('contrats perdus'), e.lost ? 'bad' : '')}${c(e.absorbed, T('pannes absorbées'), 'good')}${c(eur(e.earned), T('gagnés au total'))}</div>` +
        `<p class="sm mut">${T('Or : 4 phases gagnées et 3 retours en arrière au plus. Argent : 2 phases gagnées.')}</p>${btn('share', '', T('Partager mon score'), 'b o c')}${shareMsg ? `<p class="sm mut">${esc(shareMsg)}</p>` : ''}` +
        T`<div class="aim"><h3>Nouvelle partie +</h3><p class="sm">Vous repartez du chapitre 1 avec <b>+${pct(E.PERK[e.medal])} de capacité</b> pour toujours (médaille ${MEDM[e.medal]}), en plus de vos succès. En échange, les pannes sont plus graves et Ostral plus rapide.</p><p class="sm warnc">Elle remplace cette partie. Pour la garder, exportez-la d\u2019abord.</p><div class="bs">${btn('sheet', 'save', T('Exporter ma partie'), 'b o c')}${btn('again', '', arm === 'again' ? T('Confirmer : tout recommencer') : T('Commencer'), arm === 'again' ? 'b d c' : 'b k c')}</div></div></div></div>`;
    }
    return `<div class="ov" data-a="back"><div class="sheet${wid ? ' w' : ''}" role="dialog" aria-modal="true" aria-label="${esc(t)}">${k === 'intro' || k === 'away' ? `<div class="lgh${k === 'away' ? ' lgs' : ''}"><img src="icons/logo.svg" alt="" width="1044" height="964"></div>` : ''}<h2${k === 'intro' ? ' class="vh"' : ''}>${t}</h2>${b}${btn('close', '', close, 'b c')}</div></div>`;
  }

  /* ---------- Messages ---------- */
  const tq = []; let tOn = false;
  function toast(m) { if (tq.length < 4) tq.push(m); if (!tOn) pump(); }
  const place = () => { const el = $('toast'); el.style.bottom = wide.matches && !$('alert').offsetHeight ? '' : Math.round(innerHeight - ($('alert').offsetHeight ? $('alert') : $('tabs')).getBoundingClientRect().top + 8) + 'px'; };
  function pump() { const el = $('toast'); if (sheet && tq.length) { tOn = true; el.hidden = true; setTimeout(pump, 400); return; }   // une fenêtre est ouverte : on attend qu'elle soit fermée
    const m = tq.shift(); if (!m) { el.hidden = true; tOn = false; return; } tOn = true; el.textContent = typo(m); place(); el.hidden = false; setTimeout(pump, tq.length ? 1700 : 2600); }
  function messages() {
    E.drain(S).forEach(m => {
      if (m.t === 'inc') { SND.play('alert'); $('say').textContent = ''; $('say').textContent = E.INC[m.id] ? E.INC[m.id].name : ''; } else if (['honored', 'obj', 'absorbed', 'rep', 'ach'].includes(m.t)) SND.play('good'); else if (m.t === 'lost' || m.t === 'cascade') SND.play('alert'); else if (m.t === 'surge' || m.t === 'bigo') SND.play('ping'); else if (m.t === 'licw' || m.t === 'bigr' || m.t === 'big' && m.why === 'ok') SND.play('good'); else if (m.t === 'big' && m.why === 'lost') SND.play('alert'); else if (m.t === 'lic') { SND.play('ping'); if (!sheet) openSheet('lic'); } else if (m.t === 'covet') SND.play('ping'); else if (m.t === 'dos') { SND.play('ping'); $('say').textContent = T('Dossier à trancher : ') + m.name; } else if (m.t === 'shed') SND.play(m.ok ? 'good' : 'tick'); else if (m.t === 'drill') SND.play(m.ok ? 'good' : 'alert');
      const tx = { licw: () => T`Tranche ${m.n} gagnée avant Ostral : +${eur(m.cash)}, +${fmtn(m.rep)} réputation`, licr: () => m.lost ? T`Ostral a financé sa tranche ${m.n} avant vous` : T`Ostral a financé sa tranche ${m.n}, après vous`, bigo: () => T('Très grand contrat : ') + m.client + T(' attend votre réponse'), bigr: () => T('Les trois campus sont prêts : ') + m.client + T(' est en service'), big: () => m.client + (m.why === 'ok' ? T(' : très grand contrat honoré, +') + eur(m.cash) + ', +' + fmtn(m.rep) + T(' réputation') : m.why === 'lost' ? T(' est parti : la coupure a trop duré') : m.why === 'late' ? T(' est parti : les campus n\u2019étaient pas prêts') : T(' n\u2019a pas eu de réponse')), covet: () => T('Ostral convoite ') + m.client + T(' : signez avant lui'), rival: () => m.ok ? m.client + (m.rep ? T(' : pris à Ostral, +') + fmtn(m.rep) + T(' réputation') : T(' : pris à Ostral, il est retardé')) : T('Ostral a signé ') + m.client, rivalph: () => T('Ostral a terminé sa phase ') + m.n, hzph: () => T('Phase ') + E.HZ[m.n].name + T(' terminée') + (m.first ? T(' avant Ostral') : '') + ' : +' + eur(m.cash) + ', +' + m.rep + T(' réputation'), hzback: () => T('Panne : Horizon revient au dernier point de sauvegarde'), fin: () => m.ok ? T('Assemblage réussi') : T('Assemblage interrompu : un campus a lâché'), honored: () => T('Contrat honoré : ') + m.c.client + ', +' + fmtn(m.c.rep * E.REP_X) + T(' réputation'), lost: () => T('Contrat perdu : ') + m.c.client + ', \u2212' + eur(m.c.pen), absorbed: () => T('Panne absorbée sans coupure : la réputation monte'), cascade: () => T('Panne en cascade : ') + (m.id === 'power' ? T('le froid lâche aussi') : T('l\u2019énergie lâche aussi')), surge: () => T('Prix +50\u00a0% : ') + E.FAMILIES[m.f].long + T(' pendant 75 s'), rep: () => T('Réputation ') + m.l + T(' : vos marchés grandissent'), obj: () => T('Objectif atteint : ') + m.o.name + (m.o.cash ? ', +' + eur(m.o.cash) : ''), ach: () => T('Succès : ') + m.a.name, drill: () => (m.id === 'test' ? T('Test ') + (m.ok ? T('réussi') : T('raté')) : T('Bascule ') + (m.ok ? T('réussie') : T('ratée'))) + (m.ok ? ' : +' + fmtn(E.DRILL_REP * E.REP_X) + T(' réputation') : T(' : des contrats ont été coupés')), shed: () => m.ok ? T('Effacement réussi, ') + nm(m.site) + ' : +' + eur(m.cash) + ', +' + fmtn(m.rep) + T(' réputation') : T('Effacement manqué : ') + nm(m.site), bat: () => m.who + T(' ajoute un module de batterie : ') + nm(m.site), lvl: () => m.m.name + T(' passe au niveau ') + m.m.lvl, signed: () => m.who + T(' signe ') + m.client + ' (' + E.SLA[m.lvl].name + ')', spec: () => E.byId[m.id].name + T(' : choisissez une spécialité'), mast: () => T('Maîtrise ') + m.l + ' : ' + E.byId[m.id].name }[m.t];
      if (tx) toast(tx());
    });
  }

  /* ---------- Actions ---------- */
  function setTab(t) { tab = t; shop.aim = true; document.body.dataset.tab = t; $('view').scrollTop = 0; $('home').scrollTop = 0; }
  function confirmArm(k) { if (arm === k) { arm = null; return true; } arm = k; setTimeout(() => { if (arm === k) { arm = null; render(); } }, 4000); return false; }
  function ok(r, snd) { if (r) SND.play(snd || 'buy'); return r; }
  const ACT = {
    tnext: () => { const g = guide(); if (g) step(g); save(); },
    tskip: () => { const g = guide(); if (g && g.id) { S.gd[g.id] = -1; S._gw = S.play + 25; save(); return; } if (confirmArm('tskip')) { S.tuto = -1; S.guide = false; save(); toast(T('Tutoriel fermé. Il reste disponible dans l\u2019aide, bouton « ? » en haut.')); } },
    treplay: () => { if (S.ch === 1) S.tuto = 0; else S.gd = {}; S._gw = 0; S.guide = true; closeSheet(); setTab('home'); save(); },
    gdoff: () => { if (S.gd.off) delete S.gd.off; else S.gd.off = 1; save(); },
    tab: i => { if (sheet) closeSheet(); if (i === 'hz' && !wide.matches) { hsub = 'hz'; i = 'home'; } setTab(i); }, hsub: i => { hsub = i; setTab('home'); }, sub: i => { sub = i; shop.aim = true; },
    fam: i => { shop.f = i; shop.srv = null; const t = tipB(); if (t && t.f === i) choose(t); }, pick: i => pickB(E.byId[i]), gen: i => { const p = i.split(':'), b = range(p[0], shop.f)[+p[1]]; if (b && shop[p[0]] !== b.id) { pickB(b); SND.play('tick'); } }, aim: () => { const t = tipB(); if (t) { sub = t.g; choose(t); shop.aim = false; } },
    shop: i => {
      const [k, id] = i.split(':'), b = E.byId[id], d = E.derive(S);
      if (k === 'sell') {
        // vente immédiate ; une confirmation seulement si elle fait manquer d'énergie, de froid, ou de capacité pour un contrat
        const n = Math.min(S.owned[id] || 0, qty === 0 ? S.owned[id] || 0 : qty); if (!n) return; const isS = b.g === 'srv', t = E.load(E.serialize(S)); for (let j = 0; j < n; j++) E.sell(t, id);
        const a = E.derive(t), left = b.g === 'cool' ? a.cool : a.supply, cut = S.con.some(c => d.ratio[c.id] >= 0.999 && a.ratio[c.id] < 0.999);
        if ((cut || !isS && a.kw > left * 1.0001) && !confirmArm('shop' + id + n)) return; for (let j = 0; j < n; j++) E.sell(S, id); SND.play('buy');
        const auto = isS ? S.auto.srv && d.m.abSrv && T('. L\u2019autoscaling peut en racheter') : S.auto.inf && d.m.abInf && left < a.kw * (1 + S.auto.margin) && T('. Le provisionnement automatique va compléter la réserve');
        toast(T('Vendu : ') + n + ' × ' + b.name + ', +' + eur(b.cost * 0.25 * n) + (auto || '')); return;
      }
      if (k === 'buy') ok(E.buy(S, id, qty === 0 ? Math.max(1, E.maxBuy(S, b, d)) : Math.min(qty, Math.max(1, E.room(S, b, d))))); else { const p = E.swapPlan(S, id, qty === 0 ? 100 : qty, d); let n = 0; for (let j = 0; p && j < p.n; j++) if (E.swap(S, id)) n++; ok(n > 0); } }, qty: i => { qty = +i; }, margin: i => { S.auto.margin = +i; }, auto: i => { S.auto[i] = !S.auto[i]; },
    focus: i => { E.focus(S, +i); arm = null; }, work: i => ok(E.build(S, i), 'good'),
    voc1: i => { E.focus(S, +i); openSheet('voc'); }, voc: i => { if (confirmArm('voc' + i) && ok(E.chooseVoc(S, i), 'good')) closeSheet(); },
    mvto: i => { const p = i.split(':'); if (ok(E.transfer(S, +p[0], +p[1]), 'good')) closeSheet(); },
    test: () => { if ((E.testOk(S) || confirmArm('test')) && E.test(S)) SND.play('ping'); },
    drill: () => { const x = E.drillTest(S, A); if ((x && x.ok || confirmArm('drill')) && E.drill(S)) { SND.play('ping'); closeSheet(); } }, stopdrill: () => E.stopDrill(S),
    expand: () => { if (site) { const f = !net(); if (E.expand(S, site)) { SND.play('good'); setTab('home'); sub = 'srv'; if (f) openSheet('ch3'); else openSheet('voc'); save(); } } },
    go: i => { if (i === 'infra') { const t = tipB(); sub = t && t.g === 'cool' ? 'cool' : 'power'; setTab('salle'); } else { if (i === 'salle') sub = 'srv'; ACT.tab(i); } },
    train: i => { if (confirmArm('train' + i) && ok(E.train(S, +i), 'good')) { const c = S.team.find(x => x.id === +i); toast(c.name + T(' gagne une étoile')); save(); } },
    room: () => { closeSheet(); sub = 'etat'; setTab('salle'); },
    dos: i => { const r = E.dosPick(S, +i); if (!r) return; dosR = r; SND.play(r.ok === false ? r.eff.length ? 'alert' : 'tick' : 'good'); save(); const m = $('modal').querySelector('.sheet'); if (m) { m.scrollTop = 0; m.focus({ preventScroll: true }); } },
    gfo: i => { const p = i.split(':'); E.focus(S, +p[1]); openSheet(p[0] + ':' + p[1]); },
    todem: () => { const x = document.querySelector('#view .dem'); if (x) x.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); },
    dosno: () => { E.dosSkip(S); closeSheet(); },
    sheet: i => openSheet(i), close: () => closeSheet(), sound: () => { SND.toggle(); SND.play('good'); },
buy: i => ok(E.buy(S, i, 1)),
    swap: i => ok(E.swap(S, i)), sell: i => { if (confirmArm('sell' + i)) E.sell(S, i); },
    res: i => { if (E.resById[i].alt && !confirmArm('res' + i)) return; ok(E.research(S, i), 'good'); },
    put: i => { const p = i.split(':'); put[p[0]] = +p[1]; }, lvl: i => { const p = i.split(':'); if (lvls[p[0]] !== +p[1]) SND.play('tick'); lvls[p[0]] = +p[1]; }, more: i => { more[i] = true; },
    sign: i => { const p = i.split(':'), o = S.offers.find(x => x.id === +p[0]); if (!o) return; const k = S.cur, at = siteOf(o); if (net()) E.focus(S, at); if (ok(E.sign(S, +p[0], p[1]), 'good')) { if (sheet) closeSheet(); if (net()) toast(o.client + T(' : signé, ') + nm(S.site)); } if (net()) E.focus(S, k); }, decline: i => { E.decline(S, +i); if (sheet) closeSheet(); },
    quit: i => { if (!confirmArm('quit' + i)) return; const p = i.split(':').map(Number); inCamp(p[0], () => E.quit(S, p[1])); closeSheet(); }, mvopen: i => { const p = i.split(':'); if (net()) E.focus(S, +p[0]); openSheet('mv:' + p[1]); },
    works: () => { const w = document.querySelector('#home .works'); if (w) w.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); },
    past: () => { past = !past; }, stt: i => { stt = i; },
    show: () => { hid = null; },
    hide: () => { if (S.inc) hid = { c: S.inc, hurt: E.incHurts(S, E.derive(S)), casc: S.inc.casc }; }, repair: () => ok(E.repair(S)), soften: () => ok(E.soften(S)), risk: () => { const r = E.risk(S); if (r === 'ok') { SND.play('good'); toast(T('Réparation réussie')); } else if (r) { SND.play('alert'); toast(T('Réparation ratée : la panne repart')); } },
    spec: i => { const p = i.split(':'); if (ok(E.chooseSpec(S, p[0], p[1]), 'good')) closeSheet(); }, site: i => { site = i; },
    move: () => { if (site && E.move(S, site)) { SND.play('good'); setTab('home'); sub = 'srv'; openSheet('ch2'); save(); } }, hire: i => { const c = S.cands.find(x => x.id === +i); if (!c || E.landing(S, c) < 0 && !confirmArm('hire' + i)) return; if (ok(E.hire(S, +i), 'good')) { if (sheet) closeSheet(); toast(c.name + (c.at != null ? T(' rejoint ') + nm(camps()[c.at].site) : T(' rejoint la réserve'))); }; }, assign: i => { const p = i.split(':'); if (ok(E.assign(S, +p[0], p[1] === '' ? null : +p[1]), 'good')) closeSheet(); }, fire: i => { if (confirmArm('fire' + i) && E.fire(S, +i)) closeSheet(); },
    bmode: i => { const p = i.split(':'); ok(E.setBat(S, p[0], +p[1]), 'tick'); }, bat: i => ok(E.buyBat(S, i === '' ? null : +i)),
    final: () => { if (E.promote(S)) { SND.play('good'); setTab('home'); openSheet(S.ch > 4 ? 'ch5' : 'ch4'); save(); } else if (E.finish(S)) { SND.play('good'); openSheet('end'); save(); } },
    diff: i => { if (S.diff !== i && E.setDiff(S, i)) { SND.play('tick'); save(); } },
    theme: i => PREFS.set('theme', i), vib: () => APP && APP.vibToggle(),
    lang: i => { if (PREFS.get('lang') === i) return; const was = PREFS.lang(); PREFS.set('lang', i); if (PREFS.lang() !== was) { save(); locked = true; location.reload(); } },   // les textes sont lus au démarrage
    restore: n => { if (!confirmArm('restore' + n)) return; const s = DB.restore(n); if (!s) { saveMsg = T('Cette copie est illisible.'); return; } take(s, T('Copie reprise. Votre partie précédente est gardée dans « Avant remplacement ».')); },
    fileout: () => { fileOut(); }, filein: () => { fileIn(); },
    wipe: () => { if (!confirmArm('wipe')) return; locked = true; try { DB.wipe(); } catch (e) { /* stockage indisponible */ } const go = () => location.reload(); if (APP) APP.wipe().then(go, go); else if (window.caches) caches.keys().then(l => Promise.all(l.map(x => caches.delete(x)))).then(go, go); else go(); },
    export: () => { const t = E.serialize(S), el = $('box'); el.value = t; el.select(); saveMsg = T('Copiez ce texte pour conserver votre partie.'); try { navigator.clipboard.writeText(t).then(() => { saveMsg = T('Sauvegarde copiée.'); render(); }, () => {}); } catch (e) { /* copie manuelle */ } },
    import: () => openText($('box').value),
    fair: () => { if (ok(E.fair(S), 'good')) toast(T`Portes ouvertes : +${E.FAIR.rep} points de réputation`); },
    bigGo: () => ok(E.bigGo(S), 'good'), bigNo: () => { if (S.big && S.big.st === 'prep' && !confirmArm('bigNo')) return; E.bigNo(S); },
    bigat: i => { E.focus(S, +i); const x = E.bigList(S).find(q => q.i === +i); if (x) { shop.f = x.f; shop.srv = null; } sub = 'srv'; setTab('salle'); shop.aim = false; },
    hzgo: () => ok(E.hzGo(S), 'good'), share: i => { if (i === '') share(); else ok(E.hzShare(S, +i), 'tick'); }, slow: () => ok(E.slow(S), 'good'),
    fin: () => { if ((E.finCheck(S).every(x => x.ok) || confirmArm('fin')) && E.finGo(S)) SND.play('ping'); },
    again: () => { if (!confirmArm('again')) return; const n = E.again(S); if (n) { DB.before(S, Date.now()); S = n; setTab('home'); sub = 'srv'; save(); SND.play('good'); openSheet('intro'); } },
    reset: () => { if (confirmArm('reset')) { DB.before(S, Date.now()); const l = S.legacy, df = S.diff; S = E.newState(); S.legacy = l; S.diff = S.low = df; setTab('home'); sub = 'srv'; saveMsg = ''; save(); openSheet('intro'); } }
  };
  // remplacer la partie : l'ancienne est toujours mise de côté avant
  function take(s, msg) { const k = DB.before(S, Date.now()); S = s; S._advT = 0; saveMsg = k ? msg : T('Partie ouverte. L’ancienne n’a pas pu être gardée.'); save(); }
  function openText(t) { let s = null; try { s = E.load(String(t).trim()); } catch (e) { /* illisible */ } if (s) take(s, T('Partie ouverte. La précédente est gardée dans « Avant remplacement ».')); else saveMsg = T('Texte illisible. Vérifiez qu’il est complet.'); }
  function fileOut() {
    const d = new Date(), name = `racktopia-chapitre-${S.ch}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`, f = new File([E.serialize(S)], name, { type: 'text/plain' });
    if (APP) { APP.shareFile(name, E.serialize(S)).then(() => {}, () => { saveMsg = T('Le partage n\u2019a pas abouti. Vous pouvez copier le code ci-dessous.'); render(); }); return; }
    const dl = () => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); saveMsg = T('Fichier créé : ') + name; render(); };
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(e => { if (!e || e.name !== 'AbortError') dl(); }); else dl();
  }
  function fileIn() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.json,text/plain,application/json'; i.hidden = true; document.body.appendChild(i);
    i.onchange = () => { const f = i.files[0]; i.remove(); if (!f) return; if (f.size > 2e6) { saveMsg = T('Ce fichier n’est pas une sauvegarde.'); render(); return; } f.text().then(t => { openText(t); render(); }, () => { saveMsg = T('Fichier illisible.'); render(); }); };
    i.click();
  }
  function openSheet(i) { if (sheet === 'other') return; dosR = null; if (i !== 'save') saveMsg = ''; if (i.startsWith('camp:')) E.focus(S, +i.slice(5)); sheet = i; back = document.activeElement; if (i === 'move' || i === 'open') site = null; if (i === 'end') shareMsg = ''; calc(); const m = $('modal'); morph(m, vSheet()); const b = m.querySelector('.sheet'); if (b) { b.scrollTop = 0; b.tabIndex = -1; b.focus({ preventScroll: true }); } }
  let back = null;
  function closeSheet() { if (sheet === 'other') { location.reload(); return; } sheet = null; morph($('modal'), ''); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  function share() {
    const u = APP ? '' : 'https://salleblanche.neuschwander.com/', t = S.done && S.ch > 4 ? T`Uptimopolis : Horizon achevé, médaille ${MEDM[S.done.medal] + lowTag(S.done.low)}, en ${dur(S.done.play)} de jeu. ${S.done.won} phases sur 5 gagnées. Tu fais mieux ? ${u}` : T`Uptimopolis : réputation ${E.repLevel(S) + lowTag(S.low)} en ${dur(S.play)} de jeu, ${S.st.honored} contrats honorés. Tu fais mieux ? ${u}`;
    const copy = () => { const ko = () => { shareMsg = t; render(); }; try { navigator.clipboard.writeText(t).then(() => { shareMsg = T('Score copié : collez-le dans un message.'); render(); }, ko); } catch (e) { ko(); } };
    if (APP) { APP.shareText(t.trim()).catch(copy); return; }
    if (navigator.share) navigator.share({ text: t }).catch(e => { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    const a = el.dataset.a;
    if (a === 'back') { if (ev.target === el && sheet !== 'intro' && sheet !== 'other') closeSheet(); render(); return; }
    if (a === 'job') { const v = E.click(S); SND.play('tick'); const r = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'fl'; f.textContent = '+' + eur(v); f.style.left = Math.min(r.width - 80, Math.max(10, (ev.clientX || r.left + r.width / 2) - r.left - 20)) + 'px'; f.style.top = '14px'; el.appendChild(f); setTimeout(() => f.remove(), 800); render(); return; }
    if (ACT[a]) { ACT[a](el.dataset.i); S._advT = 0; render(); }
  });
  document.addEventListener('input', ev => { const el = ev.target; if (el.dataset && el.dataset.r) { ACT[el.dataset.r](el.dataset.i + ':' + el.value); render(); } });
  // raccourcis, pour jouer au clavier sur Mac ; ev.code donne la touche des chiffres même sur un clavier français
  const mouse = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function shortcut(ev) {
    if (sheet || ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return; const el = ev.target, inp = el && /^(INPUT|TEXTAREA)$/.test(el.tagName), k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, d = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code), all = s => Array.from(document.querySelectorAll(s)).filter(x => x.offsetParent && !x.disabled);
    let b = null; if (d) b = all('#tabs [data-a="tab"]')[d[1] - 1];
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inp) { const l = all('#view [data-a="sub"]'), n = l.findIndex(x => x.getAttribute('aria-pressed') === 'true'); b = n < 0 ? null : l[n + (k === 'ArrowLeft' ? -1 : 1)]; }
    else if (k === 'j') b = usable(q('job')); else if (k === 'a') b = usable('#home .now .b:not([data-a="job"]), #home .adv .b'); else if (k === 'c' && net()) b = usable(q('focus', (S.cur + 1) % S.camps.length));
    else if (k === 'd' && dosOn()) b = usable(q('sheet', 'dos')); else if (k === 'r') b = usable(q('sheet', 'set')); else if (k === '?' || k === 'h') b = usable(q('sheet', 'aide'));
    if (b) { ev.preventDefault(); b.click(); }
  }
  document.addEventListener('keydown', ev => {
    shortcut(ev);
    if (ev.key === 'Escape' && sheet && sheet !== 'other') { closeSheet(); render(); }
    if (ev.key === 'Tab' && sheet) { const f = Array.from($('modal').querySelectorAll('button:not(:disabled):not([tabindex="-1"]), a[href], textarea, input')); if (!f.length) return; const i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { f[f.length - 1].focus(); ev.preventDefault(); } else if (!ev.shiftKey && i === f.length - 1) { f[0].focus(); ev.preventDefault(); } }
  });

  /* ---------- Rendu et boucle ---------- */
  function calc() {
    A = E.network(S); D = A[S.camps ? S.cur : 0]; NT = E.sum(A, 'net'); OTH = [];
    if (S.camps) { const k = S.cur; E.each(S, i => { if (i !== k && S.inc) OTH.push({ i, site: S.site, id: S.inc.id, t: S.inc.t, hurt: E.incHurts(S, A[i]), rel: A[i].helped, cut: S.con.filter(c => A[i].ratio[c.id] < 0.999).length }); }); }
  }
  function render() {
    calc(); tutoStep();
    if (!S._adv || !(S._advT > S.play)) { S._adv = E.advice(S, D); S._advT = S.play + 1.5; }
    if (tab === 'hz' && !hzTab()) setTab(wide.matches ? 'salle' : 'home'); const t = wide.matches && tab === 'home' ? 'salle' : tab;
    $('home').setAttribute('role', wide.matches ? 'complementary' : 'main');
    morph($('top'), vTop()); if (wide.matches || t === 'home') morph($('home'), vHome());
    if (t !== 'home') morph($('view'), { salle: vSalle, clients: vClients, rech: vRech, team: vTeam, hz: vHorizon }[t]());
    morph($('alert'), vAlert()); morph($('tabs'), vTabs()); if (t === 'salle') { fitStage(); shrink(); } if (!$('toast').hidden) place(); if (sheet) morph($('modal'), vSheet());
    // le bouton mis en évidence se cherche une fois l'écran à jour ; la bulle se met à jour s'il manque de l'argent
    const was = short; pointer(); if (was !== short) morph($('alert'), vAlert());
  }
  /* Sur iPad et Mac, la salle garde la même hauteur d'un onglet à l'autre : celle que permet l'onglet le plus long.
     On la mesure hors écran, une fois par taille de fenêtre et par étape du jeu. */
  let fitK = '';
  function fitStage() {
    const v = $('view'); if (!wide.matches || tab !== 'salle' && tab !== 'home') return;
    const k = [innerWidth, innerHeight, S.ch, net(), showInfra(), !!D.m.abSrv, !!D.m.abInf, !!S.bat, !!E.chief(S, 'energy'), Math.round(v.getBoundingClientRect().top), document.fonts ? document.fonts.status : '', getComputedStyle(document.documentElement).getPropertyValue('--tz')].join(); if (k === fitK) return;
    const keep = sub, cs = getComputedStyle(v), p = document.createElement('div'); p.className = v.className + ' probe'; p.setAttribute('aria-hidden', 'true'); p.style.width = v.clientWidth + 'px'; v.parentNode.appendChild(p); let need = 0;
    for (const q of showInfra() ? ['etat', 'srv', 'power', 'cool'].concat(S.ch > 3 ? ['bat'] : []) : ['srv']) { sub = q; p.innerHTML = typo(vSalle()); const a = p.querySelector('.stage'), z = p.lastElementChild; if (a && z !== a) need = Math.max(need, z.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom); }
    p.remove(); sub = keep; if (!need) return; fitK = k;
    const room = innerHeight - v.getBoundingClientRect().top - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(getComputedStyle($('app')).paddingBottom) - need;
    v.style.setProperty('--sh', Math.round(Math.max(innerHeight < 700 ? 74 : 112, Math.min(room, innerHeight * 0.46, v.clientWidth * 0.78))) + 'px');
  }
  let locked = false;   // une autre fenêtre a repris la partie, ou les données viennent d'être supprimées
  function save() { if (locked) return; saveOk = DB.save(S); if (saveOk && S.play > 600) DB.copy(S, Date.now()); if (APP) APP.save(document.hidden); }
  const CLAIM = KEY + '-fenetre';
  window.addEventListener('storage', e => { if (locked || e.key !== KEY && e.key !== CLAIM && e.key !== null) return; locked = true; sheet = null; openSheet('other'); });
  // demande au navigateur de ne pas effacer la partie ; Firefox poserait une question, on l'évite
  function keep() { try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch (e) { /* non pris en charge */ } }
  // voyants et ventilateurs avancent avec la boucle du jeu : une animation CSS dans un SVG occuperait le processeur en continu
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'); let beat = 0;
  function alive() {
    const r = document.querySelector('#view .room'); if (!r || calm.matches || r.getBoundingClientRect().bottom < 0) return; beat++;
    if (beat % 5 === 0) r.classList.toggle('b1');
    if (r.classList.contains('st-ok') || r.classList.contains('st-srv') || r.classList.contains('st-cyber')) r.querySelectorAll('.fan:not(.off) .bl').forEach(x => x.setAttribute('transform', 'rotate(' + beat * 50 % 360 + ')'));
  }
  // la scène reste en haut de l'écran et rétrécit quand on défile : on voit encore la baie qu'on vient d'acheter
  function shrink() {
    const v = $('view'), st = v.querySelector('.stage'); if (!st) return; const H = st.offsetHeight, min = wide.matches ? 120 : 84, y = Math.max(0, Math.min(v.scrollTop, H - min));
    if (H > min) { v.style.setProperty('--st', (min - H) + 'px'); v.style.setProperty('--sy', y + 'px'); v.style.setProperty('--ss', ((H - y) / H).toFixed(4)); }
  }
  $('view').addEventListener('scroll', shrink, { passive: true });
  let last = 0, saveT = 0, awayR = null;
  // heure du dernier instant joué, pour calculer l'absence au retour
  const STAMP = KEY + '-t';
  function stamp() { if (locked) return; try { localStorage.setItem(STAMP, Date.now()); } catch (e) { /* stockage indisponible */ } }
  function welcome() {
    let t = 0; try { t = +localStorage.getItem(STAMP) || 0; } catch (e) { return; }
    const r = t ? E.away(S, (Date.now() - t) / 1000) : null; stamp(); if (!r || !(r.got > 0)) return; if (r.t < 300) { toast(T('Revenu d\u2019absence : +') + eur(r.got)); return; }
    awayR = r; S._advT = 0; save(); if (!sheet || !['intro', 'ch2', 'ch3', 'ch4', 'ch5', 'move', 'open'].includes(sheet)) openSheet('away');
  }
  function loop() {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (locked || document.hidden || sheet === 'intro' || sheet === 'ch2' || sheet === 'ch3' || sheet === 'ch4' || sheet === 'ch5' || sheet === 'move' || sheet === 'open' || sheet === 'bilan') return;   // le jeu s'arrête en arrière-plan et pendant les grands choix
    S._read = sheet === 'dos';   // le délai s'arrête pendant la lecture d'un dossier
    E.tick(S, dt); messages(); render(); alive();
    saveT += dt; if (saveT > 10) { saveT = 0; save(); stamp(); }
  }
  // Safari garde un léger zoom involontaire et décale la page : on le remet à zéro. Un vrai zoom, voulu, reste possible.
  const vv = window.visualViewport, meta = document.querySelector('meta[name="viewport"]'); let vvT = 0;
  function unzoom() { if (!vv || vv.scale <= 1.001 || vv.scale > 1.15) return; const c = meta.content; meta.content = c + ', maximum-scale=1'; setTimeout(() => { meta.content = c; window.scrollTo(0, 0); }, 300); }
  if (vv && meta) { vv.addEventListener('resize', () => { clearTimeout(vvT); vvT = setTimeout(unzoom, 700); }); setTimeout(unzoom, 800); }
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { stamp(); save(); } else welcome(); }); window.addEventListener('pagehide', save); wide.addEventListener('change', () => { S && render(); });

  let old = 0; try { old = E.legacyOf(JSON.parse(ls.getItem(OLD) || 'null')); } catch (e) { /* pas de partie 2.x */ }   // trophée discret des parties 2.x
  const got = DB.open(); S = got.s || null; const fresh = !S; if (fresh) S = E.newState(); if (old > S.legacy) S.legacy = old;
  setTab('home'); last = performance.now(); render(); if (fresh) openSheet('intro'); if (got.from) toast(T('Partie abîmée : la copie de secours a pris le relais. ') + when(got.from) + '.'); if (got.broken) toast(T('Sauvegarde illisible, mise de côté. Nouvelle partie.'));
  keep(); try { ls.setItem(CLAIM, Date.now() + '-' + Math.random()); } catch (e) { /* stockage indisponible */ }   // la dernière fenêtre ouverte prend la main, les autres se mettent en pause
  if (fresh) stamp(); else welcome();
  // téléphone : portrait seulement (Safari ne permet pas de bloquer la rotation, le CSS affiche ce message en paysage)
  const rot = document.createElement('div'); rot.className = 'rot'; rot.innerHTML = window.LOGO + T('<i></i><b>Redressez votre téléphone</b><span>Uptimopolis se joue à la verticale. Votre salle continue de tourner.</span>'); document.body.appendChild(rot);
  setInterval(loop, 200);
})();
