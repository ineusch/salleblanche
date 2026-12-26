/* Salle Blanche 3 : interface. Chaque vue renvoie du HTML, morph() ne modifie que ce qui a changé. */
(function () {
  'use strict';
  const E = window.Engine3, SND = window.Sound, VERSION = '4.1.0', KEY = 'salle-blanche-3-beta', OLD = 'salle-blanche-v1';   // KEY garde le nom de la bêta : les parties commencées alors continuent
  const $ = id => document.getElementById(id), svg = (n, s) => window.Icons.svg(n, s || 18);
  const wide = window.matchMedia('(min-width: 860px)');
  let S = null, D = null, A = [], NT = 0, OTH = [], tab = 'home', sub = 'srv', qty = 1, sheet = null, site = null, arm = null, saveMsg = '', shareMsg = '', hid = null, saveOk = true, has2 = false;

  /* ---------- Formats ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const UN = ['', '\u00a0k', '\u00a0M', '\u00a0Md', '\u00a0T', '\u00a0Qa'];
  function fmt(v) {
    const neg = v < 0; v = Math.abs(v); if (!isFinite(v)) return '0';
    let i = 0; while (v >= 999.5 && i < UN.length - 1) { v /= 1000; i++; }
    const dg = i === 0 ? (v < 10 && v % 1 ? 1 : 0) : v < 10 ? 2 : v < 100 ? 1 : 0;
    return (neg ? '\u2212' : '') + v.toFixed(dg).replace('.', ',') + UN[i];
  }
  const cap = v => fmt(v) + '\u00a0u/s', eur = v => fmt(v) + (Math.abs(v) >= 999.5 ? '' : '\u00a0') + '€', pct = v => Math.round(v * 100) + '\u00a0%', pctf = v => Math.floor(v * 100 + 1e-6) + '\u00a0%';
  const kw = v => v >= 1e6 ? fmtn(v / 1e6) + '\u00a0GW' : v >= 1000 ? fmtn(v / 1000) + '\u00a0MW' : fmtn(v) + '\u00a0kW';
  const fmtn = v => (v < 10 ? v.toFixed(1) : v.toFixed(0)).replace('.', ',').replace(',0', '');
  const dur = t => { t = Math.max(0, Math.ceil(t)); if (t < 60) return t + '\u00a0s'; const m = Math.floor(t / 60); if (m < 60) return m + '\u00a0min' + (t % 60 && m < 10 ? '\u00a0' + String(t % 60).padStart(2, '0') : ''); return Math.floor(m / 60) + '\u00a0h\u00a0' + String(m % 60).padStart(2, '0'); };
  const btn = (a, i, html, cls, dis, extra) => `<button type="button" class="${cls == null ? 'b' : cls}" data-a="${a}" data-i="${esc(i == null ? '' : i)}"${dis ? ' disabled' : ''}${extra || ''}>${html}</button>`;
  const trk = (r, cls) => `<div class="trk"><i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, r * 100)).toFixed(1)}%"></i></div>`;
  const fi = f => `<span class="fi f-${f}">${svg(f, 15)}</span>`;

  /* ---------- Mise à jour minimale du DOM ---------- */
  function morph(el, html) { html = html.replace(/ ([?:!])(?=[\s<]|$)/g, '\u00a0$1').replace(/ rép\./g, '\u00a0rép.'); if (el._h === html) return; el._h = html; const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
  function kids(a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) { const yn = y.nextSibling; if (!x) a.appendChild(y); else { const xn = x.nextSibling; node(x, y); x = xn; } y = yn; }
    while (x) { const xn = x.nextSibling; if (!(x.classList && x.classList.contains('fl'))) a.removeChild(x); x = xn; }
  }
  function node(x, y) {
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { x.parentNode.replaceChild(y, x); return; }
    if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
    for (const at of Array.from(x.attributes)) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of Array.from(y.attributes)) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.nodeName === 'TEXTAREA') return;
    kids(x, y);
  }

  /* ---------- Déblocage progressif ---------- */
  const showInfra = () => S.ch > 1 || S.obj.o2, showRech = () => S.ch > 1 || S.obj.o3, showCli = () => S.ch > 1 || S.obj.o5;
  const slots = () => E.conAll(S) < D.m.cslots;
  const net = () => !!S.camps, camps = () => S.camps.map((c, i) => ({ i, on: i === S.cur, site: i === S.cur ? S.site : c.site, con: i === S.cur ? S.con : c.con, voc: i === S.cur ? S.voc : c.voc, d: A[i] })), nm = x => E.SITES[x].name;
  const specs = () => Object.keys(S.mast).filter(k => E.mastery(S, k).choice);
  const openRes = () => E.RES.filter(r => E.resState(S, r, D.L) === 'open');

  /* ---------- En-tête ---------- */
  // les jauges et le choix du campus n'apparaissent que là où ils servent, dès qu'il y a plusieurs campus
  const local = () => !net() || wide.matches || tab === 'salle' || tab === 'clients';
  function vTop() {
    const g = (id, name, need, has, m) => { const r = need / has; return btn('sheet', id, `<span class="r sp"><span>${name}</span><span class="n">${pctf(Math.min(9.99, r))}</span></span>${trk(r, r > 1 ? 'c' : r > 0.9 ? 'w' : '')}`, 'g', false, ` aria-label="${name} : ${kw(need)} sur ${kw(has)}, voir le détail"`); };
    return `<div class="r sp"><span class="r"><span class="brand">Salle Blanche</span>${btn('sheet', 'news', 'v' + VERSION, 'ver')}</span><span class="r"><span class="chip">${S.ch > 1 ? 'Réputation ' + D.L : 'Chapitre 1'}</span>${btn('sound', '', '♪', 'round', false, ` aria-pressed="${!SND.muted()}" aria-label="Son"`)}${btn('sheet', 'help', '?', 'round', false, ' aria-label="Aide"')}</span></div>
      <div class="r sp"><span class="n big">${eur(S.cash)}</span>${btn('sheet', 'net', `<span class="n ${NT < 0 ? 'bad' : ''}">${NT >= 0 ? '+' : ''}${eur(NT)}/s</span>`, 'tapn', false, ' aria-label="Détail du revenu net"')}</div>
      ${S.ch === 1 ? vGoal() : ''}${net() && local() ? `<div class="seg camps" role="group" aria-label="Campus affiché">${camps().map(c => btn('focus', c.i, nm(c.site) + (c.d.eff < 0.999 || c.con.some(x => c.d.ratio[x.id] < 0.999) ? '<span class="dot" aria-label="problème"></span>' : ''), '', false, ` aria-pressed="${c.on}"`)).join('')}</div>` : ''}
      ${local() ? `<div class="gs">${g('power', 'Énergie', D.kw, D.supply)}${g('cool', 'Froid', D.kw, D.cool)}${btn('sheet', 'racks', `<span class="r sp"><span>Baies</span><span class="n">${Math.min(D.m.slots, Math.ceil(D.racks - 1e-6))}/${D.m.slots}</span></span>${trk(D.racks / D.m.slots, 'w0')}`, 'g')}</div>` : ''}`;
  }

  // cap du chapitre 1, visible dans tous les onglets
  function vGoal() {
    const all = E.WORKS.filter(w => w.ch === 1), left = all.filter(w => !S.ups[w.id]), w = left[0], r = w ? Math.min(1, S.cash / w.cost) : 1;
    return `<div class="goal"><div class="r sp sm"><span class="nw">Vers le campus : <b>${Math.min(all.length, all.length - left.length + 1)}/${all.length}</b></span><span class="n">${!w ? 'tout est payé' : r >= 1 ? eur(w.cost) + ' : prêt' : eur(w.cost) + (NT > 0 ? ', dans ' + dur((w.cost - S.cash) / NT) : '')}</span></div>${trk(r)}</div>`;
  }
  // chantier du chapitre : des tranches, chacune avec son avantage immédiat
  function vWorks() {
    if (S.ch > 4) return ''; const all = E.WORKS.filter(w => w.ch === S.ch), show = S.ch === 1 ? S.obj.o6 : S.ch === 2 ? D.L >= 7 : D.L >= (S.ch === 3 ? E.CAMP_REP - 1 : 30); if (!show || S.done || S.ch === 2 && E.gateReady(S)) return '';
    const n = all.filter(w => S.ups[w.id]).length, fin = S.ch === 2 ? E.FINAL.rep : S.ch === 3 ? E.FINAL3.rep : S.ch === 4 ? E.FINAL4.rep : 0, left = all.filter(w => !S.ups[w.id]), w = left[0];
    if (!w && D.L >= fin) return '';
    // une seule tranche à la fois : la prochaine, puis le nom de la suivante
    const ttl = { 1: 'premier campus', 2: 'deuxième campus', 3: 'pilotage mondial', 4: 'licence mondiale' }[S.ch], op = w && E.workOpen(S, w, D.L), can = w && S.cash >= w.cost;
    return `<section class="card ${can && op ? 'key' : ''}"><h2>Grand chantier : ${ttl}</h2><div class="r sp"><h3>${w ? w.name : 'Travaux terminés'}</h3><span class="n sm">${n} / ${all.length}</span></div>${trk(n / all.length)}
      ${w ? `<p class="sm mut" style="margin-top:8px">${w.eff}.</p>` : ''}${op ? btn('work', w.id, `<span>Financer</span><span class="n">${eur(w.cost)}${!can && NT > 0 ? ', dans ' + dur((w.cost - S.cash) / NT) : ''}</span>`, can ? 'b k' : 'b', !can) : ''}
      ${w && !op || !w ? `<p class="sm warnc" style="margin-top:8px">Il faut la réputation ${w ? w.rep : fin} (vous : ${D.L}).</p>` : left[1] ? `<p class="sm mut" style="margin-top:8px">Ensuite : ${left[1].name}, ${eur(left[1].cost)}.</p>` : D.L < fin ? `<p class="sm mut" style="margin-top:8px">Il faudra aussi la réputation ${fin}.</p>` : ''}</section>`;
  }
  // chapitre 2 : provoquer soi-même une panne pour prouver sa réserve
  function vTest() {
    if (S.ch !== 2 || !S.obj.c3 || S.done || S.inc && S.inc.id === 'test') return '';
    const good = E.testOk(S), why = !S.con.length ? 'Il faut au moins un contrat en cours.' : S.inc ? 'Attendez la fin de la panne en cours.' : S.drillIn > 0 ? 'Prochain test possible dans ' + dur(S.drillIn) + '.' : S.con.some(c => c.grace > 0) ? 'Attendez la mise en service du dernier contrat.' : '';
    return `<section class="card"><h2>Test de résilience</h2><p class="sm mut">${pct(E.TEST_SEV)} d\u2019énergie et de froid en moins pendant ${E.DRILL_T} secondes. Si vos contrats tiennent : +${E.DRILL_REP * E.REP_X} points de réputation.</p>${why ? `<p class="sm warnc" style="margin-top:8px">${why}</p>` : `<p class="sm ${good ? 'good' : 'bad'}" style="margin-top:8px">${good ? 'Votre réserve suffit.' : 'Votre réserve ne suffit pas : renforcez l\u2019énergie ou le froid.'}</p>${btn('test', '', arm === 'test' ? 'Confirmer : tester malgré le risque' : 'Lancer le test', good ? 'b c' : 'b d c')}`}</section>`;
  }
  // chapitre 4 : horloge locale, prix de l'énergie et batterie du campus affiché
  const hh = h => Math.floor(h) + '\u00a0h', xp = v => '×' + v.toFixed(1).replace('.', ',');
  const stars = c => '★'.repeat(c.star) + '☆'.repeat(3 - c.star), fxOf = c => E.ROLES[c.role].fx + (c.role === 'tech' || c.role === 'energy' ? ' ' : ' +') + pct(E.mgrFx(c, D.m));
  const vMan = c => btn('sheet', 'man:' + c.id, `<span class="r sp"><span><b>${esc(c.name)}</b> <span class="stars">${stars(c)}</span></span><span class="sm mut">${E.canTrain(c) ? '<b class="good">promotion possible</b>' : 'niveau ' + c.lvl} ›</span></span><span class="sm mut">${E.ROLES[c.role].name}, ${fxOf(c)}</span>`, 'fam');
  function vEnergy() {
    if (S.ch < 4) return '';
    const h = E.hourAt(S), p = E.priceAt(S), pk = E.inPeak(h), fit = E.batFit(D), ch = E.chief(S, 'energy'), r = D.store ? S.chg / D.store : 0, bc = S.bat < 20 ? E.batCost(S) : 0, W = 300, X = v => (v / 24 * W).toFixed(1), Y = v => (46 - v / 2.4 * 42).toFixed(1);
    let pts = ''; for (let i = 0; i <= 48; i++) pts += X(i / 2) + ',' + Y(E.curve(i / 2)) + ' ';
    return `<section class="card"><h2>Énergie : ${nm(S.site)}</h2><div class="r sp"><h3>Il est ${hh(h)}, prix <span class="${p > 1.4 ? 'bad' : p < 0.7 ? 'good' : ''}">${xp(p)}</span></h3><span class="sm ${pk ? 'bad' : 'mut'}">${pk ? 'pointe du soir, encore ' + dur((E.PEAK[1] - h) * E.HOUR) : 'pointe dans ' + dur(E.toPeak(S))}</span></div>
      <svg class="day" viewBox="0 0 ${W} 60" role="img" aria-label="Prix de l\u2019électricité sur 24 heures, pointe de 18 h à 21 h"><rect x="${X(18)}" y="0" width="${X(3)}" height="47" class="pk"/><polyline points="${pts}"/><line x1="${X(h)}" x2="${X(h)}" y1="0" y2="47"/><circle cx="${X(h)}" cy="${Y(p)}" r="4"/><text x="0" y="58">0 h</text><text x="${X(12)}" y="58" text-anchor="middle">12 h</text><text x="${X(19.5)}" y="58" text-anchor="middle">pointe</text></svg>
      ${S.bat ? `<div class="r sp sm" style="margin-top:8px"><span>Batterie <b>${pct(r)}</b>${D.dis > 0 ? ', se vide' : D.chg > 0 ? ', se charge' : ''}</span><span class="${fit >= 1 ? 'good' : 'bad'}">${fit >= 1 ? 'assez grande pour la pointe' : 'couvre ' + pctf(fit) + ' de la pointe'}</span></div>${trk(r, r < 0.2 ? 'w' : '')}
      ${ch ? `<p class="sm mut" style="margin-top:8px">Pilotée par ${esc(ch.name)}.</p>${tog('bat', 'Achat automatique des modules')}<p class="sm mut">${!S.auto.bat ? 'Vous achetez les modules vous-même.' : S.bat >= 20 ? 'Nombre maximal de modules atteint.' : fit >= 1.1 ? 'Rien à acheter : la batterie suffit.' : 'Il achètera dès que vous aurez trois fois le prix.'} Ce réglage vaut pour tous les campus.</p>` : `<div class="seg" role="group" aria-label="Batterie" style="margin:10px 0 0">${[['in', 'Charger'], ['idle', 'Attendre'], ['out', 'Vider']].map(x => btn('bmode', x[0] + ':' + S.cur, x[1], '', false, ` aria-pressed="${S.bmode === x[0]}"`)).join('')}</div>`}` : '<p class="sm mut" style="margin-top:8px">Une batterie se charge la nuit et couvre la pointe du soir.</p>'}
      ${bc && (fit < 1.15 || !S.bat) ? btn('bat', S.cur, `<span>${S.bat ? 'Ajouter un module' : 'Installer une batterie'}</span><span class="n">${eur(bc)}</span>`, S.cash >= bc ? 'b' : 'b', S.cash < bc) : ''}${S.st.shed ? `<p class="sm mut" style="margin-top:8px">Effacements réussis : ${S.st.shed}, dont ${S.streak} d\u2019affilée.</p>` : ''}</section>`;
  }
  // cumul de toutes les salles : puissance de calcul par métier, et ce qu'elle devient
  function vTotal() {
    if (S.ch < 2 || !A.some(d => d.nsrv)) return '';
    const t = (k, f) => A.reduce((a, d) => a + (f ? (d[k][f] || 0) : d[k]), 0), all = E.FAM.reduce((a, f) => a + t('avail', f), 0), load = t('load'), green = load > 0 ? A.reduce((a, d) => a + d.green * d.load, 0) / load : 0;
    const row = f => { const v = t('avail', f), x = Math.max(v, 1e-9), c = t('res', f), h = t('hzw', f), m = A.reduce((a, d) => a + d.spot[f].sold, 0), w = y => (y / x * 100).toFixed(1); return `<div class="trow f-${f}">${fi(f)}<span class="sm">${E.FAMILIES[f].name}</span><span class="trk"><i class="s1" style="width:${w(c)}%"></i>${h ? `<i class="s4" style="width:${w(h)}%"></i>` : ''}<i class="s2" style="width:${w(m)}%"></i><i class="s3" style="width:${w(Math.max(0, v - c - h - m))}%"></i></span><span class="n sm">${v > 0 ? cap(v) : 'aucun'}</span></div>`; };
    return `<section class="card"><h2>${net() ? 'Toutes vos salles' : 'Votre salle'}</h2><div class="r sp"><h3>Puissance de calcul</h3><span class="n totv">${cap(all)}</span></div>${E.FAM.map(row).join('')}<div class="lg f-web" style="margin-top:8px">${[['s1', 'Contrats']].concat(t('hzRev') > 0 ? [['s4', 'Horizon']] : [], [['s2', 'Marché'], ['s3', 'Invendu']]).map(v => `<span><i class="${v[0]}"></i>${v[1]}</span>`).join('')}</div><div class="cells c4"><span><b class="n">${t('nsrv')}</b>serveurs</span><span><b class="n">${kw(load)}</b>consommés</span><span><b class="n">${pctf(green)}</b>décarboné</span></div></section>`;
  }
  // réseau : un campus par ligne
  function vNet() {
    if (!net()) return '';
    return `<section class="card"><h2>Vos campus</h2>${camps().map(c => {
      const o = OTH.find(x => x.i === c.i), cut = c.con.filter(x => c.d.ratio[x.id] < 0.999).length, inc = c.on ? S.inc : S.camps[c.i].inc;
      const st = inc && inc.id === 'drill' ? ['warnc', 'exercice en cours'] : cut ? ['bad', cut + ' contrat' + (cut > 1 ? 's' : '') + ' en coupure'] : c.d.eff < 0.999 && !c.d.helped ? ['bad', 'service à ' + pctf(c.d.eff)] : inc ? ['warnc', c.d.helped ? 'en panne, relayé' : 'en panne'] : ['mut', c.con.length ? c.con.length + ' contrat' + (c.con.length > 1 ? 's' : '') : 'aucun contrat'];
      return btn('sheet', 'camp:' + c.i, `<span class="r sp"><span class="r">${c.voc ? fi(c.voc) : `<span class="fi f-power">${svg('campus', 15)}</span>`}<b>${nm(c.site)}</b></span><span class="n sm">${c.d.net >= 0 ? '+' : ''}${eur(c.d.net)}/s</span></span><span class="r sp sm" style="margin-top:3px"><span class="${st[0]}">${st[1]}</span><span class="mut">${S.ch > 3 && c.voc ? hh(E.hourAt(S, c.site)) + ', énergie ' + xp(E.curve(E.hourAt(S, c.site))) : c.voc ? 'vocation ' + E.FAMILIES[c.voc].name : 'vocation à choisir'} ›</span></span>${wide.matches ? '' : `<span class="r sm mut mini">${[['Énergie', c.d.kw / c.d.supply], ['Froid', c.d.kw / c.d.cool], ['Baies', c.d.racks / c.d.m.slots]].map(v => `<span>${v[0]} <b class="n ${v[1] > 1.001 ? 'bad' : ''}">${pctf(Math.min(9.99, v[1]))}</b></span>`).join('')}</span>`}`, 'fam');
    }).join('')}${S.camps.length < E.MAX_CAMP ? (E.campReady(S) ? btn('sheet', 'open', `<span>Ouvrir un troisième campus</span><span class="n">${eur(E.CAMP_COST)}</span>`, S.cash >= E.CAMP_COST ? 'b k' : 'b', S.cash < E.CAMP_COST) : `<p class="sm mut" style="margin-top:8px">Troisième campus : réputation ${E.CAMP_REP} et ${eur(E.CAMP_COST)}.</p>`) : ''}</section>`;
  }

  /* ---------- Vue d'ensemble ---------- */
  // objectif d'exercice de bascule : accès direct à la fiche du campus qui reste à faire
  function drillBtn(id) {
    if (!(id === 'd4' || id === 'd7') || !net() || !D.m.relay) return '';
    const left = E.missing(S, id), i = left.length ? camps().find(q => q.site === left[0]).i : S.cur;
    return btn('sheet', 'camp:' + i, `<span>Préparer l\u2019exercice : ${nm(camps()[i].site)}</span><span aria-hidden="true">›</span>`, 'b o');
  }
  // avancement : les cinq chapitres, le but du chapitre, et l'objectif en cours
  const AIM = ['', 'Ouvrir votre premier campus', 'Financer un deuxième campus', 'Bâtir le centre de pilotage mondial', 'Obtenir la licence d\u2019opérateur mondial', 'Achever le calcul du siècle'];
  const finRep = () => S.ch === 2 ? E.FINAL.rep : S.ch === 3 ? E.FINAL3.rep : S.ch === 4 ? E.FINAL4.rep : 0;
  function vChapter(o, gate) {
    const ob = E.OBJ.filter(x => x.ch === S.ch), n = ob.filter(x => S.obj[x.id]).length, wk = E.WORKS.filter(w => w.ch === S.ch), nw = wk.filter(w => S.ups[w.id]).length, fin = finRep(), full = S.done ? 1 : 0;
    const cell = (l, a, b) => `<span><b class="n ${a >= b ? 'good' : ''}">${a}<small> / ${b}</small></b>${l}</span>`;
    let h = `<section class="card">${btn('sheet', 'path', `<span class="r sp"><span class="sm mut">Chapitre ${S.ch} sur ${E.CHAPTERS.length} : ${S.ch > 4 ? 'Horizon' : E.CHAPTERS[S.ch - 1].name.toLowerCase()}</span><span class="sm mut">parcours ›</span></span><span class="chs" aria-hidden="true">${E.CHAPTERS.map(c => `<i><i style="width:${c.n < S.ch || full && c.n === S.ch ? 100 : c.n === S.ch ? (n / ob.length * 100).toFixed(0) : 0}%"></i></i>`).join('')}</span><h3>${S.done && S.ch > 4 ? 'Horizon achevé : ' + MEDAL[S.done.medal] : AIM[S.ch]}</h3>`, 'chap')}`;
    if (S.ch > 4) h += `<div class="cells">${cell('objectifs', n, ob.length)}${cell('phases', S.hz.ph, 5)}${cell('avant Ostral', S.hz.won, 5)}</div>`;
    else if (S.ch > 1) h += `<div class="cells">${cell('objectifs', n, ob.length)}${cell('tranches', nw, wk.length)}${cell('réputation', D.L, fin)}</div>`;
    if (o && !gate && !(o.gate && S.ch > 1)) {
      const p = o.p(S, D), r = Math.max(0, p[0] / p[1]), f = o.time ? dur : v => fmt(Math.floor(v * 10) / 10), left = E.missing(S, o.id);
      h += `<div class="nx"><p class="sm mut">Prochain objectif</p><div class="r sp"><b>${o.name}</b><span class="n sm">${o.id === 'c8' ? pctf(r) : f(Math.min(p[0], p[1])) + ' / ' + f(p[1])}</span></div>${trk(r)}<p class="sm mut" style="margin-top:6px">${o.tip}</p>${left.length ? `<p class="sm warnc" style="margin-top:4px">Reste à faire : ${left.map(nm).join(', ')}.</p>` : ''}${drillBtn(o.id)}</div>`;
    }
    return h + '</section>';
  }
  /* ---------- Chapitre 5 : Horizon ---------- */
  const MEDAL = ['', 'bronze', 'argent', 'or'];
  function vHorizon() {
    if (S.ch < 5 || S.done) return ''; const z = S.hz, P = E.HZ, p = P[z.ph], me = z.ph + (z.on ? Object.keys(p.mix).reduce((a, f) => a + E.hzFrac(S, f) * p.mix[f], 0) : 0), sc = S.cash >= E.slowCost(S);
    const lane = (n, v, c) => `<div class="lane"><span class="sm">${n}</span><span class="chs" aria-hidden="true">${P.map((x, i) => `<i><i class="${c}" style="width:${Math.max(0, Math.min(100, (v - i) * 100)).toFixed(1)}%"></i></i>`).join('')}</span><span class="n sm">${Math.min(5, v).toFixed(1).replace('.', ',')}</span></div>`;
    const mix = f => `<span class="r">${fi(f)}<b>${E.FAMILIES[f].name}</b></span>`; let h;
    if (z.ph < 5) {
      const rate = z.on ? E.hzRate(S, A) : {}, eta = z.on ? E.hzEta(S, A) : 0, nd = E.hzNeed(S), tr = A.reduce((a, d) => a + Object.keys(nd).reduce((b, f) => b + (d.rsv[f] || 0) * E.FAMILIES[f].price, 0), 0), got = tr > 0 ? A.reduce((a, d) => a + Object.keys(nd).reduce((b, f) => b + (d.hzw[f] || 0) * E.FAMILIES[f].price, 0), 0) / tr : 1, k = E.HZ_CP * D.m.hzcp;
      h = `<section class="card ${z.on ? '' : 'key'}"><h2>Horizon, phase ${z.ph + 1} sur 5</h2><div class="r sp"><h3>${p.name}</h3>${z.on ? `<span class="n sm">${isFinite(eta) ? 'environ ' + dur(eta) : 'à l\u2019arrêt'}</span>` : ''}</div><p class="sm mut">${p.desc}</p>`;
      h += Object.keys(p.mix).map(f => { const r = z.on ? E.hzFrac(S, f) : 0; return `<div class="hzl f-${f}"><div class="r sp">${mix(f)}<span class="n sm">${!z.on ? pct(p.mix[f]) + ' du travail' : r >= 1 ? 'terminé' : pctf(r) + ' · ' + cap(rate[f] || 0)}</span></div>${z.on ? `<div class="trk cp" style="--k:${(k * 100).toFixed(0)}%"><i style="width:${(r * 100).toFixed(1)}%"></i></div>` : ''}</div>`; }).join('');
      if (!z.on) h += `<p class="sm mut" style="margin-top:8px">Préparez vos salles pour ces métiers, puis lancez. Ostral, lui, n\u2019attend pas.</p>` + btn('hzgo', '', 'Lancer la phase', 'b k c');
      else h += `<p class="sm mut" style="margin:10px 0 6px">Part de votre capacité réservée à Horizon</p><div class="seg" role="group" aria-label="Part réservée à Horizon" style="margin:0">${[0, 0.25, 0.5, 0.75, 1].map(v => btn('share', v, v ? pct(v) : 'Rien', '', false, ` aria-pressed="${z.share === v}"`)).join('')}</div>${z.share ? `<div class="kv" style="margin-top:4px"><span>Rendement de la capacité réservée</span><span class="n ${E.hzEff(S) < 1 ? 'warnc' : 'good'}">${pct(E.hzEff(S))}</span></div>` : ''}${got < 0.97 && z.share > 0 ? `<p class="sm warnc" style="margin-top:8px">Horizon reçoit ${pctf(got)} de sa réserve : des contrats signés avant occupent le reste. Elle se remplira quand ils se termineront.</p>` : ''}<p class="sm mut" style="margin-top:8px">Horizon est servi d\u2019abord, les nouveaux contrats prennent ce qui reste. Au-delà de 50\u00a0%, le rendement baisse. Ostral profite des clients que vous lui laissez. Une panne non absorbée ramène au dernier point de sauvegarde (traits sur la barre).</p>`;
      const nx = P[z.ph + 1]; if (nx) h += `<p class="sm" style="margin-top:8px">Ensuite, ${nx.name} : ${Object.keys(nx.mix).map(f => E.FAMILIES[f].name + ' ' + pct(nx.mix[f])).join(', ')}.</p>`;
    } else if (z.fin) h = `<section class="card key"><h2>Horizon</h2><div class="r sp"><h3>Assemblage final en cours</h3><span class="n">${dur(E.FIN.t - z.fin.t)}</span></div>${trk(z.fin.t / E.FIN.t)}<p class="sm mut" style="margin-top:8px">Une panne touche chaque campus à son tour. Tenez jusqu\u2019au bout.</p>`;
    else if (z.ok) return '';
    else {
      const l = E.finCheck(S), ok = l.every(x => x.ok), busy = S.inc || OTH.length;
      h = `<section class="card key"><h2>Horizon</h2><h3>Assemblage final</h3><p class="sm mut">Deux minutes. Une panne grave frappe chaque campus à son tour, et votre réserve doit tout absorber.</p>${l.map(x => `<div class="kv"><span>${nm(x.site)}</span><span class="n ${x.ok ? 'good' : 'bad'}">${x.ok ? 'prêt' : (x.g === 'power' ? 'énergie' : 'froid') + ' +' + pct(Math.max(0, x.have)) + ', il faut +' + pct(x.need)}</span></div>`).join('')}${z.finIn > 0 ? `<p class="sm warnc" style="margin-top:8px">Nouvel essai possible dans ${dur(z.finIn)}.</p>` : busy ? '<p class="sm warnc" style="margin-top:8px">Attendez la fin de la panne en cours.</p>' : btn('fin', '', arm === 'fin' ? 'Confirmer : lancer malgré le risque' : 'Lancer l\u2019assemblage', ok ? 'b k c' : 'b d c')}`;
    }
    h += '</section>';
    const lead = me - z.riv, first = z.ph < 5 && z.riv < z.ph + 1;
    return h + `<section class="card"><div class="r sp"><h2>La course</h2><span class="sm ${Math.abs(lead) < 0.05 ? 'mut' : lead > 0 ? 'good' : 'bad'}">${z.ph >= 5 ? z.won + ' phases gagnées sur 5' : Math.abs(lead) < 0.05 ? 'au coude à coude' : lead > 0 ? (E.rivalRush(S) && !(z.slow > 0) ? 'vous menez, Ostral accélère' : 'vous menez') : 'Ostral mène'}</span></div>${lane('Vous', me, '')}${lane('Ostral', z.riv, 'rv')}<div class="kv" style="margin-top:8px"><span>Retours en arrière</span><span class="n ${z.back > 3 ? 'bad' : ''}">${z.back}${z.back > 3 ? ', plus d\u2019or possible' : ' (3 au plus pour l\u2019or)'}</span></div><div class="kv"><span>Médaille encore possible</span><span><b>${MEDAL[E.medalMax(S)]}</b></span></div>${z.ph < 5 ? `<p class="sm mut" style="margin-top:8px">${first ? 'Finir cette phase avant lui double la récompense.' : 'Il a déjà fini cette phase. Prenez de l\u2019avance sur la suivante.'}</p>` : ''}${z.ph < 5 && z.riv < 5 ? (z.slow > 0 ? `<p class="sm good">Campagne en cours : Ostral ralenti pendant ${dur(z.slow)}.</p>` : z.slowIn > 0 ? `<p class="sm mut">Prochaine campagne possible dans ${dur(z.slowIn)}.</p>` : btn('slow', '', `<span>Campagne de communication<small class="blk">ralentit Ostral pendant 3 min</small></span><span class="n">${eur(E.slowCost(S))}</span>`, sc ? 'b' : 'b o', !sc)) : ''}</section>`;
  }
  function vHome() {
    let h = ''; const adv = S._adv, o = E.current(S), gate = E.gateReady(S);
    if (gate === 'move') h += `<section class="card key"><h2>Fin du chapitre 1</h2><h3>Votre premier campus vous attend</h3><p class="mut sm">Tout est payé. Vos équipements seront repris à moitié prix.</p>${btn('sheet', 'move', 'Choisir le site', 'b k c')}</section>`;
    if (gate === 'final') h += `<section class="card key"><h2>Fin du chapitre 2</h2><h3>Votre deuxième campus est prêt</h3><p class="mut sm">Le premier continue de tourner. Vous pilotez désormais un réseau.</p>${btn('sheet', 'open', 'Choisir le site', 'b k c')}</section>`;
    if (gate === 'end3') h += `<section class="card key"><h2>Fin du chapitre 3</h2><h3>Le centre de pilotage mondial est achevé</h3>${btn('final', '', 'Inaugurer', 'b k c')}</section>`;
    if (gate === 'end4') h += `<section class="card key"><h2>Fin du chapitre 4</h2><h3>La licence mondiale est à vous</h3>${btn('final', '', 'Recevoir la licence', 'b k c')}</section>`;
    if (gate === 'end5') h += `<section class="card key"><h2>Fin du chapitre 5</h2><h3>Le calcul du siècle est achevé</h3><p class="mut sm">Les trois campus ont tenu. Le monde attend le résultat.</p>${btn('final', '', 'Découvrir le résultat', 'b k c')}</section>`;
    if (S.done && S.ch > 4) h += `<section class="card"><h2>Partie libre</h2><p class="sm mut">Horizon est achevé. Continuez sans limite, ou repartez plus fort.</p>${btn('sheet', 'end', 'Résultat et Nouvelle partie +', 'b o c')}</section>`;
    h += vChapter(o, gate) + vHorizon();
    const wk = vWorks(), same = wk && adv && (adv.k === 'work' || adv.k === 'save'); if (same) h += wk;
    if (adv && !same && adv.k !== 'hz' && !(adv.k === 'fin' && adv.tip && adv.tip.act === 'fin') && !(S.inc && adv.lvl === 'bad')) {
      const t = adv.tip, c = t && t.cost, cls = adv.lvl === 'bad' ? 'bad' : adv.lvl === 'warn' ? 'warn' : adv.lvl === 'good' ? 'goodk' : '';
      h += `<section class="card adv ${cls}"><h2>${adv.lvl === 'good' ? 'La suite' : adv.lvl === 'info' && adv.k === 'market' ? 'Conseil' : 'Ce qui vous freine'}${net() && (t && (t.act === 'buy' || t.act === 'swap') || ['lack', 'eco', 'power', 'cool', 'racks', 'grow'].includes(adv.k)) ? ' : ' + nm(S.site) : ''}</h2><div class="st"><h3>${esc(adv.title)}</h3></div><p class="sm mut">${esc(adv.text)}</p>${t ? btn(t.act === 'tab' ? 'go' : t.act, t.id, `<span>${esc(t.label)}</span>${c != null ? `<span class="n">${c > S.cash && NT > 0 ? 'dans ' + dur((c - S.cash) / NT) : eur(c)}</span>` : ''}`, 'b k', c != null && c > S.cash) : ''}</section>`;
    }
    h += vTotal() + (same ? '' : wk) + vNet();
    const todo = [];
    if (showCli() && S.offers.length && slots()) todo.push(btn('tab', 'clients', `<span>${S.offers.length > 1 ? S.offers.length + ' clients attendent' : 'Un client attend'} une réponse</span><span aria-hidden="true">›</span>`, 'b o'));
    specs().forEach(k => todo.push(btn('sheet', 'spec:' + k, `<span>Choisir la spécialité : ${E.byId[k].name}</span><span aria-hidden="true">›</span>`, 'b o')));
    const doc = openRes().find(r => r.alt && r.cost <= S.cash); if (doc) todo.push(btn('tab', 'rech', `<span>Doctrine à trancher : ${doc.doc.toLowerCase()}</span><span aria-hidden="true">›</span>`, 'b o'));
    if (net()) camps().forEach(c => { if (!c.voc) todo.push(btn('voc1', c.i, `<span>Choisir la vocation : ${nm(c.site)}</span><span aria-hidden="true">›</span>`, 'b o')); });
    if (todo.length) h += `<section class="card"><h2>Décisions en attente</h2>${todo.join('')}</section>`;
    h += btn('job', '', `<span>Lancer un job</span><span class="n">+${eur(E.clickValue(S, D))}</span>`, S.ch > 1 ? 'b job' : 'b k job');
    return h + `<div class="r links">${btn('sheet', 'stats', 'Succès et maîtrise', 'lnk')}${btn('sheet', 'save', 'Sauvegarde', 'lnk')}</div>`;
  }
  // état du campus affiché : ce qu'il vend, ses contrats, ses baies
  function vCampus() {
    let h = vTest();
    if (D.nsrv) {
      h += `<section class="card"><h2>${net() ? 'Capacité : ' + nm(S.site) : 'Votre capacité'}</h2>${E.FAM.filter(f => D.cap[f] > 0 || E.famOpen(S, f)).map(f => {
        const x = D.spot[f], tot = Math.max(D.avail[f], 1e-9), hz = D.hzw[f] || 0, up = S.surge && S.surge.f === f;
        return btn('sheet', 'fam:' + f, `<span class="r sp"><span class="r">${fi(f)}<b>${E.FAMILIES[f].name}</b>${up ? `<span class="chip k">Prix +50\u00a0% · ${dur(S.surge.t)}</span>` : S.ch > 1 ? `<span class="sm mut">prix ${pct(S.mkt[f])}</span>` : ''}</span><span class="n sm">${D.cap[f] ? cap(D.avail[f]) : 'aucun serveur'}</span></span>${D.cap[f] ? `<span class="trk"><i class="s1" style="width:${(D.res[f] / tot * 100).toFixed(1)}%"></i>${hz ? `<i class="s4" style="width:${(hz / tot * 100).toFixed(1)}%"></i>` : ''}<i class="s2" style="width:${(x.sold / tot * 100).toFixed(1)}%"></i><i class="s3" style="width:${Math.max(0, (x.rest - x.sold) / tot * 100).toFixed(1)}%"></i></span><span class="lg">${[['s1', 'Contrats', D.res[f]]].concat(hz ? [['s4', 'Horizon', hz]] : [], [['s2', 'Marché', x.sold], ['s3', 'Invendu', Math.max(0, x.rest - x.sold)]]).filter(v => !hz || v[2] / tot >= 0.005).map(v => `<span class="${v[0] === 's3' && v[2] / tot > 0.4 ? 'warnc' : ''}"><i class="${v[0]}"></i>${v[1]} <b class="n">${pct(v[2] / tot)}</b></span>`).join('')}</span>` : ''}`, 'fam f-' + f);
      }).join('')}</section>`;
      h += `<section class="card"><h2>${E.SITES[S.site].name}</h2>${vWall()}</section>`;
    }
    return h || '<section class="card"><p class="sm mut">Aucun serveur pour l\u2019instant.</p></section>';
  }
  function vWall() {
    let c = '', k = 0; const rk = Math.min(D.m.slots, Math.ceil(D.racks - 1e-6)), n = D.nsrv, ratio = n ? rk / n : 0;
    // une case par baie, regroupées par métier ; le chiffre est la génération
    const list = []; E.SERVERS.forEach(b => { for (let i = 0; i < (S.owned[b.id] || 0); i++) list.push(b); });
    list.sort((a, b) => E.FAM.indexOf(a.f) - E.FAM.indexOf(b.f) || b.gen - a.gen);
    for (k = 0; k < rk; k++) { const b = list[Math.min(n - 1, Math.floor(k / ratio))]; c += `<b class="f-${b.f}${S.inc && S.inc.id === 'srv' && S.inc.f === b.f ? ' hit' : ''}">${b.gen}</b>`; }
    for (; k < D.m.slots; k++) c += '<b></b>';
    return `<div class="wall ${S.inc && E.incHurts(S, D) ? S.inc.id : S.inc && (S.inc.id === 'drill' || S.inc.id === 'test') ? 'power' : S.inc && S.inc.id === 'srv' ? 'srv' : ''}" role="img" aria-label="${rk} baies occupées sur ${D.m.slots}">${c}</div>`;
  }
  function conLine(c, d, where) {
    const r = (d || D).ratio[c.id], left = c.max - c.down, bad = r < 0.999;
    return `<div style="padding:7px 0"><div class="r sp"><b class="sm">${esc(c.client)}${where ? ` <span class="mut">· ${where}</span>` : ''}</b><span class="sm ${bad ? 'bad' : 'mut'}">${c.grace > 0 ? 'démarre sous ' + dur(c.grace) : bad ? 'coupure : ' + dur(left) + ' de marge' : dur(c.dur - c.t)}</span></div>${trk(c.t / c.dur, bad ? 'c' : '')}</div>`;
  }

  /* ---------- Salle ---------- */
  function vSalle() {
    let h = '';
    if (!showInfra()) sub = 'srv';
    if (showInfra()) h += `<div class="seg" role="group" aria-label="Équipements">${[['etat', 'État'], ['srv', 'Serveurs'], ['power', 'Énergie'], ['cool', 'Froid']].map(x => btn('sub', x[0], x[1], '', false, ` aria-pressed="${sub === x[0]}"`)).join('')}</div>`;
    if (sub === 'etat') return h + `<div class="cols">${vCampus()}${net() ? `<section class="card"><h2>Campus</h2>${btn('sheet', 'camp:' + S.cur, `<span>Demande locale et exercice de bascule</span><span aria-hidden="true">›</span>`, 'b o')}</section>` : ''}</div>`;
    if (sub === 'power') h += vEnergy();
    const autos = [];
    if (sub === 'srv' && D.m.abSrv) autos.push(tog('srv', D.m.abGen ? 'Autoscaling complet des serveurs' : 'Autoscaling des serveurs courants'), `<p class="sm mut">${{ infra: 'Il renforce d\u2019abord l\u2019énergie ou le froid.', eff: 'En pause : énergie ou froid insuffisant.', cash: 'Il attend l\u2019argent du prochain achat utile.', done: 'Rien d\u2019utile à acheter : le marché ou les baies sont saturés.', gen: 'La suite utile est en dernière génération : à acheter à la main (ou recherche « Autoscaling complet »).', margin: 'Bloqué par la marge de sécurité.' }[S._why] || 'Il achète ou remplace selon le meilleur gain.'}</p>`);
    if (sub !== 'srv' && D.m.abInf) autos.push(tog('inf', 'Provisionnement automatique'), sub === 'power' ? tog('green', 'Ne jamais acheter de turbine à gaz') : '');
    if (autos.length) h += `<section class="card">${autos.join('')}${sub !== 'srv' ? `<p class="sm mut" style="margin:8px 0 6px">Réserve visée</p><div class="seg" style="margin:0">${[0, 0.2, 0.5, 0.8].map(v => btn('margin', v, v ? pct(v) : 'Aucune', '', false, ` aria-pressed="${S.auto.margin === v}"`)).join('')}</div>` : ''}</section>`;
    if (sub !== 'srv') h += vMargin(sub);
    h += `<div class="seg" role="group" aria-label="Quantité">${[1, 10, 0].map(q => btn('qty', q, q ? '×' + q : 'Max', '', false, ` aria-pressed="${qty === q}"`)).join('')}</div><div class="cols">`;
    const list = (sub === 'srv' ? E.SERVERS : E.INFRA.filter(b => b.g === sub));
    // les modèles dépassés et non possédés disparaissent de la liste
    const open = list.filter(b => E.unlocked(S, b, D.L)), vis = list.filter(b => S.owned[b.id] > 0 || open.includes(b) && (b.id === 'pw2' || open.filter(x => (x.f || x.g) === (b.f || b.g) && x.cost > b.cost).length < 2));
    const next = list.filter(b => !E.unlocked(S, b, D.L) && !S.owned[b.id] && (b.g !== 'srv' || b.ch <= S.ch)).sort((a, b) => a.rep - b.rep)[0];
    h += vis.map(vRow).join('');
    if (next) h += `<section class="card"><h3 class="mut">${next.name}</h3><p class="sm mut">${next.rep > D.L ? 'Se débloque à la réputation ' + next.rep : 'Se débloque bientôt : continuez à gagner de l\u2019argent'}.</p></section>`;
    return h + '</div>';
  }
  const tog = (k, l) => btn('auto', k, `<span>${l}</span><i></i>`, 'tog', false, ` aria-pressed="${!!S.auto[k]}"`);
  function vMargin(g) {
    const m = g === 'power' ? D.mp : D.mc, wh = g === 'power' ? 'd\u2019énergie' : 'de froid';
    const worst = 0.55 * D.m.sev, need = 1 / (1 - (S.ch > 1 ? worst : 0.35)) - 1, r = Math.min(1, m / need);
    const txt = m >= need ? ['good', 'Toute panne serait absorbée sans coupure.'] : m > 0.33 ? ['warnc', 'Une panne légère serait absorbée, pas une grave.'] : ['bad', 'La moindre panne couperait une partie du service.'];
    return `<section class="card"><h2>Réserve ${wh}</h2><div class="r sp"><h3 class="${txt[0]}">${D.kw ? (m >= 0 ? '+' : '\u2212') + pct(Math.abs(Math.min(m, 9.99))) : 'aucune charge'}</h3><span class="sm mut">pour tout absorber : +${pct(need)}</span></div>${trk(Math.max(0, r), r >= 1 ? '' : m > 0.33 ? 'w' : 'c')}<p class="sm mut" style="margin-top:8px">${txt[1]} Entretenir la réserve coûte de l\u2019argent.</p></section>`;
  }
  function vRow(b) {
    const own = S.owned[b.id] || 0, un = E.unlocked(S, b, D.L), rm = E.room(S, b, D), mx = E.maxBuy(S, b, D), n = qty === 0 ? Math.max(1, mx) : Math.min(qty, Math.max(1, rm)), c = E.cost(S, b, n, D.m), can = un && rm >= n && c <= S.cash;
    const sw = un ? E.swapInfo(S, b.id, D) : null, isS = b.g === 'srv'; let fx, extra = '';
    if (isS) {
      const x = E.mastFx(S, b.id), m = E.mastery(S, b.id); fx = `+${cap(b.cap * x.cap * D.m.cap * D.m.fam[b.f])} · ${kw(b.kw * x.kw * D.m.kw)}`;
      if (own || m.lvl) extra = btn('sheet', 'mast:' + b.id, `<span class="r sp sm"><span>Maîtrise ${m.lvl}${m.spec ? ' · ' + (m.spec === 'eco' ? 'sobre' : 'dense') : ''}</span><span class="mut">détail ›</span></span>${trk(m.lvl >= E.MAX_MAST ? 1 : m.cur / m.need)}`, 'g', false, ' style="grid-column:1/-1;margin-top:8px;width:100%"');
      if (m.choice) extra += btn('sheet', 'spec:' + b.id, '<span>Choisir la spécialité</span><span aria-hidden="true">›</span>', 'b k', false, ' style="grid-column:1/-1"');
    } else {
      const k = b.kw * (b.id === 'pw2' ? E.SITES[S.site].solar : 1) * (b.g === 'cool' ? D.m.cool : 1); fx = '+' + kw(k) + (b.g === 'power' ? ' · ' + (b.carbon === null ? 'réseau local, ' + pct(1 - D.m.grid) + ' décarboné' : b.carbon > 0.5 ? 'carboné' : 'décarboné') : ' · surcoût ' + pct(b.ovh));
    }
    return `<section class="card"><div class="row"><span class="fi f-${b.f || b.g}" style="width:34px;height:34px">${svg(isS ? b.f : b.id, 20)}</span><div><h3>${b.name}</h3><p class="n mut" style="font-size:12px;white-space:normal">${fx}</p></div><span class="n own">${own}</span>${extra}</div>
      ${un ? (rm > 0 ? btn('buy', b.id, `<span>Acheter${n > 1 ? ' ' + n : ''}${can && S._adv.tip && S._adv.tip.id === b.id ? ' <small>· conseillé</small>' : ''}</span><span class="n">${eur(c)}</span>`, 'b' + (can && S._adv.tip && S._adv.tip.id === b.id ? ' k' : ''), !can) : `<p class="sm mut" style="margin-top:8px">${isS ? 'Plus de baie libre.' : 'Plus d\u2019emplacement libre.'}</p>`) : ''}
      ${sw ? btn('swap', b.id, `<span>Remplacer\u00a0: ${sw.from.name}</span><span class="n">${eur(sw.cost)} (\u2212${pct(sw.off)})</span>`, 'b o', sw.cost > S.cash) : ''}
      ${own ? btn('sell', b.id, arm === 'sell' + b.id ? `<span>Confirmer la vente d\u2019un exemplaire</span><span class="n">+${eur(b.cost * 0.25)}</span>` : 'Revendre un exemplaire', arm === 'sell' + b.id ? 'b d' : 'lnk', false) : ''}</section>`;
  }

  /* ---------- Équipe (chapitre 4) ---------- */
  const showTeam = () => S.ch > 3, freePost = () => S.team.filter(x => x.at != null).length < E.posts(S) * S.camps.length;
  function vTeam() {
    const P = E.posts(S), bench = S.team.filter(x => x.at == null);
    let h = `<div class="r sp" style="margin-bottom:10px"><h3>${S.team.length - bench.length} / ${P * S.camps.length} postes pourvus</h3>${S.team.length ? '' : `<span class="sm warnc">Recrutez ci-dessous</span>`}</div><div class="cols">`;
    h += camps().map(c => { const l = S.team.filter(x => x.at === c.i), miss = Object.keys(E.ROLES).filter(r => !l.some(x => x.role === r)); return `<section class="card"><div class="r sp"><h2>${nm(c.site)}</h2><span class="sm mut">${l.length} / ${P}</span></div>${l.map(vMan).join('')}${l.length < P ? `<p class="sm mut" style="margin-top:6px">Poste libre. Il manque : ${miss.map(r => E.ROLES[r].short.toLowerCase()).join(', ')}.</p>` : ''}</section>`; }).join('');
    if (bench.length) h += `<section class="card"><h2>En réserve</h2>${bench.map(vMan).join('')}</section>`;
    return h + `<section class="card"><div class="r sp"><h2>Candidats</h2><span class="sm mut">renouvelés dans ${dur(S.candIn)}</span></div>${(S.cands.length ? S.cands.map(c => `<div class="wk"><div class="r sp"><b>${esc(c.name)}</b><span class="stars">${stars(c)}</span></div><p class="sm">${E.ROLES[c.role].name}, ${fxOf(c)}</p><p class="sm mut">${E.ROLES[c.role].auto}. Salaire : ${c.star}\u00a0% du revenu de son campus.</p>${hireBtn(c)}</div>`).join('') : '<p class="sm mut">Tous recrutés. D\u2019autres arrivent bientôt.</p>')}</section></div>`;
  }

  // où ira le candidat ; sans poste libre pour lui, on prévient et on demande confirmation
  function hireBtn(c) {
    const at = E.landing(S, c), no = S.cash < c.cost || S.team.length >= 12, free = freePost();
    if (S.team.length >= 12) return '<p class="sm warnc">Équipe au complet : 12 personnes au maximum.</p>';
    if (at >= 0) return `<p class="sm good">Rejoindra ${nm(camps()[at].site)}.</p>` + btn('hire', c.id, `<span>Recruter</span><span class="n">${eur(c.cost)}</span>`, no ? 'b' : 'b k', no);
    return `<p class="sm warnc" style="margin-top:4px"><b>Ira en réserve.</b> ${free ? 'Les campus qui ont un poste libre ont déjà ce métier.' : 'Aucun poste n\u2019est libre.'} En réserve, il n\u2019apporte rien et ne progresse pas.</p>` + btn('hire', c.id, arm === 'hire' + c.id ? `<span>Confirmer : payer pour la réserve</span><span class="n">${eur(c.cost)}</span>` : `<span>Recruter pour la réserve</span><span class="n">${eur(c.cost)}</span>`, arm === 'hire' + c.id ? 'b d' : 'b o', no);
  }
  function vTrain(c) {
    if (c.star >= 3) return '';
    if (!E.canTrain(c)) return `<p class="sm mut" style="margin:6px 0">Au niveau ${E.MAX_LVL}, une formation pourra lui donner une étoile de plus.</p>`;
    const k = E.trainCost(S, c), aft = pct(E.mgrFx(Object.assign({}, c, { star: c.star + 1, lvl: E.TRAIN_LVL }), D.m)), top = pct(E.mgrFx(Object.assign({}, c, { star: c.star + 1 }), D.m)), no = S.cash < k;
    return `<div class="aim" style="margin:10px 0"><h3>Promotion : ${stars({ star: c.star + 1 })}</h3><p class="sm">Son niveau redescend à ${E.TRAIN_LVL}. Effet : ${pct(E.mgrFx(c, D.m))} aujourd\u2019hui, ${aft} juste après, puis ${top} au niveau ${E.MAX_LVL}. Salaire : ${c.star + 1}\u00a0%.</p>${btn('train', c.id, arm === 'train' + c.id ? 'Confirmer la promotion' : `<span>Former</span><span class="n">${eur(k)}${no && NT > 0 ? ', dans ' + dur((k - S.cash) / NT) : ''}</span>`, no ? 'b' : 'b k', no)}</div>`;
  }

  /* ---------- Contrats ---------- */
  function vClients() {
    let h = `<div class="r sp" style="margin-bottom:10px"><h3>${E.conAll(S)} / ${D.m.cslots} contrat${D.m.cslots > 1 ? 's' : ''}</h3>${btn('sheet', 'rep', `Réputation ${D.L}`, 'tapn sm')}</div>`;
    h += '<div class="cols">'; const off = S.offers.length ? S.offers.map(vOffer).join('') : `<section class="card"><h3>Aucune demande en ce moment</h3><p class="sm mut">Un nouveau client se présente toutes les 30 secondes environ.</p></section>`;
    if (net() && slots()) h += off;
    S.con.forEach(c => {
      const l = E.SLA[c.lvl], r = D.ratio[c.id], bad = r < 0.999, av = c.t > 0 ? 1 - c.down / Math.max(1, c.t) : 1;
      h += `<section class="card ${bad && c.grace <= 0 ? 'bad' : ''}"><div class="r sp"><h3>${esc(c.client)}</h3><span class="chip">${l.name}</span></div>${need(c, true)}${trk(c.t / c.dur, bad ? 'c' : '')}
        <div class="kv"><span>Reste</span><span class="n">${c.grace > 0 ? 'mise en service, ' + dur(c.grace) : dur(c.dur - c.t)}</span></div><div class="kv"><span>Paiement</span><span class="n">${eur(c.pay * r)}/s</span></div>
        <div class="kv"><span>Coupure encore tolérée</span><span class="n ${c.down > c.max * 0.5 ? 'bad' : ''}">${dur(c.max - c.down)} sur ${dur(c.max)}</span></div><div class="kv"><span>Si vous échouez</span><span class="n">\u2212${eur(c.pen)}, \u2212${fmtn(c.loss)} rép.</span></div>
        ${btn('quit', c.id, arm === 'quit' + c.id ? `Confirmer : \u2212${eur(c.pen / 2)} et \u2212${fmtn(c.loss / 2)} réputation` : 'Rompre le contrat', arm === 'quit' + c.id ? 'b d c' : 'lnk')}${net() && !(c.grace > 0) ? btn('sheet', 'mv:' + c.id, 'Déplacer vers un autre campus', 'lnk') : ''}</section>`;
    });
    if (net()) { const l = camps().filter(c => !c.on && c.con.length); if (l.length) h += `<section class="card"><h2>Sur vos autres campus</h2>${l.map(c => c.con.map(x => conLine(x, c.d, nm(c.site))).join('')).join('')}</section>`; } if (!net() || !slots()) h += off;
    return h + '</div>';
  }
  function need(o, act) {
    return `<div class="need">${Object.keys(o.need).map(f => { const lib = D.avail[f] - D.res[f] - (D.rsv[f] || 0), ok = act ? D.ratio[o.id] >= 0.999 : lib >= o.need[f], held = !act && !ok && D.avail[f] - D.res[f] >= o.need[f]; return `<span>${fi(f)}<span class="n sm">${cap(o.need[f])}</span>${act ? '' : `<span class="sm ${ok ? 'good' : 'bad'}">${ok ? 'disponible' : held ? 'réservé à Horizon' : 'il manque ' + fmt(o.need[f] - Math.max(0, lib))}</span>`}</span>`; }).join('')}${o.eco ? `<span class="sm ${D.green >= E.ECO_MIN ? 'good' : 'bad'}">Exige 70\u00a0% décarboné (vous : ${pctf(D.green)})</span>` : ''}</div>`;
  }
  // Que ferait une panne d'énergie ou de froid sur ce contrat ? Donne un avis lisible par niveau.
  function riskOf(o, lvl) {
    const bk = net() && D.m.relay ? E.backup(S, o.need, A) : 0, cov = E.cover(S, o, D), mm = Math.min(D.mp, D.mc), sev = (S.ch > 1 ? 0.45 : 0.3) * D.m.sev, eff = Math.min(1, (1 + mm) * (1 - sev));
    let r = 9; for (const f in o.need) r = Math.min(r, (D.cap[f] * eff - D.res[f]) / o.need[f]);
    if (cov < 1) return ['bad', net() ? 'Capacité insuffisante sur ce campus' : 'Capacité insuffisante aujourd\u2019hui'];
    if (bk >= 1) return ['good', 'Vos autres campus prendraient le relais'];
    if (lvl === 'geo') return ['bad', 'Vos autres campus n\u2019ont pas la capacité de secours'];
    if (r >= 1) return ['good', 'Une panne courante serait absorbée'];
    return lvl === 'std' ? ['warnc', 'Une panne serait rattrapable'] : lvl === 'pre' ? ['warnc', 'Une panne non absorbée serait serrée'] : ['bad', 'Une seule panne romprait le contrat'];
  }
  // campus proposé pour une demande : votre choix, sinon le site préféré s'il a la place, sinon le mieux payé qui l'a
  const put = {}, more = {};
  const fits = (o, c) => E.cover(S, o, c.d) >= 1 && !(o.eco && c.d.green < E.ECO_MIN);
  function siteOf(o) {
    if (!net()) return 0; if (put[o.id] != null && S.camps[put[o.id]]) return put[o.id];
    const l = camps().filter(c => fits(o, c)); if (!l.length) return S.cur;
    return (l.find(c => c.site === o.pref) || l.sort((a, b) => E.SITES[b.site].con - E.SITES[a.site].con || a.i - b.i)[0]).i;
  }
  // affiche une demande depuis le campus proposé, puis revient au campus courant
  function vOffer(o) {
    if (!net()) return offerCard(o); const k = S.cur, d = D; E.focus(S, siteOf(o)); D = A[S.cur]; const h = offerCard(o); E.focus(S, k); D = d; return h;
  }
  function offerCard(o) {
    const ls = S.ch > 1 ? ['std', 'pre', 'cri'].concat(D.m.relay && net() ? ['geo'] : []) : ['std'], ok = slots(), mul = E.siteMul(S, o, D.m), riv = o.riv && E.hzLive(S) ? ' <span class="chip k">Ostral</span>' : '';
    const place = net() ? `<p class="sm mut" style="margin:8px 0 6px">Où le placer ?${o.pref ? ` <b class="good">Préfère ${nm(o.pref)} : +${pct(E.PREF + D.m.pref)}</b>` : ''}</p><div class="seg place" role="group" aria-label="Campus">${camps().map(c => { const k = fits(o, c); return btn('put', o.id + ':' + c.i, `${nm(c.site)}<small class="${c.on ? '' : k ? 'good' : 'bad'}">${k ? 'possible' : 'insuffisant'}</small>`, '', false, ` aria-pressed="${c.on}"`); }).join('')}</div>` : '';
    if (!ok) return `<section class="card"><div class="r sp"><h3 class="mut">${esc(o.client)}${riv}</h3><span class="sm mut">expire dans ${dur(o.exp)}</span></div>${need(o)}<p class="sm mut">${eur(o.pay * mul)}/s en Standard. Tous vos créneaux sont pris.</p></section>`;
    if (net() && !more[o.id] && !camps().some(c => fits(o, c))) return `<section class="card"><div class="r sp"><h3>${esc(o.client)}${riv}</h3><span class="sm mut">expire dans ${dur(o.exp)}</span></div>${need(o)}<p class="sm warnc">${camps().some(c => Object.keys(o.need).every(f => c.d.avail[f] - c.d.res[f] >= o.need[f])) ? 'La place existe, mais vous l\u2019avez réservée à Horizon.' : 'Gros client : aucun campus n\u2019a la place aujourd\u2019hui.'} ${eur(o.pay * mul)}/s en Standard.</p>${btn('more', o.id, 'Signer quand même', 'lnk')}${btn('decline', o.id, riv ? 'Laisser à Ostral' : 'Refuser', 'lnk')}</section>`;
    return `<section class="card"><div class="r sp"><h3>${esc(o.client)}${riv}</h3><span class="sm mut">expire dans ${dur(o.exp)}</span></div>${place}${need(o)}<p class="sm mut">Pendant ${dur(o.dur)}. ${S.ch > 1 ? 'Quel niveau de service promettez-vous ?' : ''}</p>
      <div class="lv">${ls.map(l => { const t = E.terms(o, l, D.L, mul), k = riskOf(o, l); return btn('sign', o.id + ':' + l, `<b>${S.ch > 1 ? E.SLA[l].name : 'Signer'}</b><span class="n">${eur(t.pay)}/s</span><span class="sm mut">${t.down < 5 ? 'Presque aucune coupure tolérée' : dur(t.down) + ' de coupure tolérées'} · échec : \u2212${eur(t.pen)}, \u2212${fmtn(t.loss)} rép.</span><span class="sm mut">Réussi : +${fmtn(t.rep * E.REP_X)} réputation</span><span class="sm ${k[0]}">${k[1]}</span>`, 'lvb', !ok); }).join('')}</div>
      ${btn('decline', o.id, riv ? 'Laisser à Ostral' : 'Refuser', 'lnk')}</section>`;
  }

  /* ---------- Recherche ---------- */
  function vRech() {
    const st = r => E.resState(S, r, D.L), open = E.RES.filter(r => st(r) === 'open').sort((a, b) => a.cost - b.cost), docs = open.filter(r => r.alt), rest = open.filter(r => !r.alt);
    const next = E.RES.filter(r => st(r) === 'locked').sort((a, b) => a.rep - b.rep).slice(0, 4), have = E.RES.filter(r => st(r) === 'have'); let h = '<div class="cols">';
    const seen = {};
    docs.forEach(r => { if (seen[r.doc]) return; seen[r.doc] = 1; const p = [r, E.resById[r.alt]]; const can = p.some(x => S.cash >= x.cost), low = Math.min(...p.map(x => x.cost)); h += `<section class="card ${can ? 'key' : ''}"><h2>Doctrine : ${r.doc.toLowerCase()}</h2><p class="sm">Un choix définitif. L\u2019autre option se ferme.</p>${can ? '' : `<p class="sm warnc" style="margin-top:6px">Pas encore assez d\u2019argent : il manque ${eur(low - S.cash)}${NT > 0 ? ', soit ' + dur((low - S.cash) / NT) : ''}.</p>`}${p.map(x => btn('res', x.id, arm === 'res' + x.id ? `<span>Confirmer : ${x.name}</span><span class="n">${eur(x.cost)}</span>` : `<span>${x.name}<br><span class="sm" style="font-weight:400">${x.eff}</span></span><span class="n">${eur(x.cost)}</span>`, arm === 'res' + x.id ? 'b d' : 'b o', S.cash < x.cost)).join('')}</section>`; });
    rest.forEach(r => { h += `<section class="card"><h3>${r.name}</h3><p class="sm mut">${r.eff}</p>${btn('res', r.id, `<span>Lancer</span><span class="n">${S.cash < r.cost && NT > 0 ? eur(r.cost) + ', dans ' + dur((r.cost - S.cash) / NT) : eur(r.cost)}</span>`, S.cash >= r.cost ? 'b k' : 'b', S.cash < r.cost)}</section>`; });
    if (!open.length) h += '<section class="card"><h3>Tout est recherché pour l\u2019instant</h3></section>';
    if (next.length) h += `<section class="card"><h2>À venir</h2>${next.map(r => `<div class="kv"><span>${r.alt ? 'Doctrine : ' + r.name : r.name}</span><span class="mut">réputation ${r.rep}</span></div>`).join('')}</section>`;
    if (have.length) h += `<section class="card"><h2>Acquis (${have.length})</h2>${have.map(r => `<div class="kv"><span>${r.name}</span><span class="mut sm">${r.eff}</span></div>`).join('')}</section>`;
    return h + '</div>';
  }

  /* ---------- Parcours ---------- */
  function spark() {
    const a = S.hist; if (a.length < 3) return ''; const mx = Math.max(...a, 1), mn = Math.min(0, ...a), w = 300, y = v => 41 - (v - mn) / (mx - mn) * 38;
    return `<section class="card"><h2>Revenu net, ${a.length * 10 >= 120 ? Math.round(a.length / 6) + ' dernières minutes' : 'dernière minute'}</h2><svg class="sp" viewBox="0 0 ${w} 44" preserveAspectRatio="none" role="img" aria-label="Maximum ${eur(mx)} par seconde"><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" points="${a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/></svg><div class="r sp sm mut"><span>maximum <span class="n">${eur(mx)}/s</span></span><span>maintenant <span class="n">${eur(NT)}/s</span></span></div></section>`;
  }
  const LEG = ['', 'Bronze', 'Argent', 'Or'];
  // fenêtres ouvertes depuis la vue d'ensemble
  function vPath() { const cur = E.current(S); return `<section class="card"><h2>Les cinq chapitres</h2><ul class="steps">${E.CHAPTERS.map(c => `<li class="${c.n < S.ch || S.done && c.n === S.ch ? 'dn' : c.n === S.ch ? 'cu' : ''}"><div><b>${c.n}. ${c.name}</b><br><span class="sm mut">${c.desc}</span></div></li>`).join('')}</ul></section><section class="card"><h2>Objectifs du chapitre ${S.ch}</h2>${btn('sheet', chScreen(), 'Revoir la présentation du chapitre', 'b o c')}<ul class="steps">${E.OBJ.filter(o => o.ch === S.ch).map(o => `<li class="${S.obj[o.id] ? 'dn' : cur && cur.id === o.id ? 'cu' : ''}">${o.name}</li>`).join('')}</ul></section>`; }
  function vStats() { let h = spark(); const ms = E.SERVERS.filter(b => S.mast[b.id]); if (ms.length) h += `<section class="card"><h2>Maîtrise</h2>${ms.map(b => { const m = E.mastery(S, b.id); return btn('sheet', 'mast:' + b.id, `<span class="r sp"><span class="r">${fi(b.f)}<span>${b.name}</span></span><span class="n sm">${m.lvl} / ${E.MAX_MAST}</span></span>${trk(m.lvl / E.MAX_MAST)}`, 'fam'); }).join('')}</section>`;
    return h + `<section class="card"><h2>Succès (${Object.keys(S.ach).length} / ${E.ACH.length}), +1\u00a0% de prix chacun</h2><div class="ach">${E.ACH.map(a => `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${a.name}</b>${a.desc}</div>`).join('')}</div></section>
      <section class="card"><h2>Défi familial</h2><p class="sm mut">${S.done ? 'Chapitres terminés en ' + dur(S.done.play) + '.' : 'Terminez les cinq chapitres dans le moins de temps de jeu possible. Temps actuel : ' + dur(S.play) + '.'}</p>${btn('share', '', 'Partager mon score', 'b o c')}<p class="sm mut">${esc(shareMsg)}</p></section>`; }
  const vSave = () => `<section class="card"><h2>Héritage de la 2.x</h2><p class="sm">${S.legacy ? `Trophée ${LEG[S.legacy]} : +${S.legacy * 2}\u00a0% sur tous vos prix.` : 'Aucune partie 2.x trouvée ici. Collez sa sauvegarde dans le cadre ci-dessous pour récupérer votre trophée.'}</p><p class="sm" style="margin-top:8px"><a href="/v2/">Jouer à la version 2.4</a></p></section>
      <section class="card"><h2>Sauvegarde</h2><p class="sm mut">${saveOk ? 'Partie enregistrée sur cet appareil.' : '<b class="bad">Cet appareil refuse l\u2019enregistrement. Exportez votre partie avant de fermer.</b>'} L\u2019icône de l\u2019écran d\u2019accueil et Safari ont chacun leur sauvegarde.</p><textarea id="box" rows="3" spellcheck="false" aria-label="Texte de sauvegarde"></textarea><div class="bs">${btn('export', '', 'Exporter', 'b o c')}${btn('import', '', 'Importer', 'b o c')}</div><p class="sm" style="margin-top:8px">${esc(saveMsg)}</p>${btn('reset', '', arm === 'reset' ? 'Confirmer : tout effacer' : 'Recommencer à zéro', arm === 'reset' ? 'b d c' : 'lnk')}</section>`;

  /* ---------- Tutoriel du chapitre 1 : une bulle, un bouton mis en évidence, une action à la fois ---------- */
  const q = (a, i) => `[data-a="${a}"]` + (i == null ? '' : `[data-i="${i}"]`);
  const TAB = id => `.tabs [data-i="${id}"]`;
  // acheter un serveur : le bouton s'il est à l'écran, sinon le chemin pour y aller
  const buyPath = (act, id) => { const b = E.byId[id]; return [q(act, id), q('sub', b && b.g !== 'srv' ? b.g : 'srv'), TAB('salle')]; };
  const advBuy = () => { const t = S._adv && S._adv.tip; return t && (t.act === 'buy' || t.act === 'swap') ? t : null; };
  const TUTO = [
    { t: 'Votre premier revenu', x: () => `Touchez « Lancer un job » : ${Math.min(10, S.clicks)} sur 10.`, done: () => S.obj.o1, to: () => [q('job'), TAB('home')] },
    { t: 'Un serveur travaille seul', x: () => 'Achetez un Serveur 1U. Il rapporte chaque seconde, sans rien toucher.', done: () => D.nsrv >= 1, to: () => buyPath('buy', 'web1') },
    { t: 'Courant, froid, baies', x: () => 'En haut, trois jauges. Un serveur consomme du courant et chauffe. Au-delà de 100\u00a0%, tout ralentit. Les baies sont vos places.', to: () => ['.top .gs'] },
    { t: 'Agrandissez la salle', x: () => `Installez 5 serveurs : ${Math.min(5, D.nsrv)} sur 5.`, done: () => S.obj.o2, to: () => buyPath('buy', 'web1') },
    { t: 'Votre assistant', x: () => 'Sur l\u2019onglet Ensemble, cette carte dit ce qui vous freine et propose le bon geste. En cas de doute, suivez-la.', to: () => ['#home .adv', TAB('home')] },
    { t: 'Montez à 15 kW', x: () => 'Ajoutez des serveurs. Quand une jauge approche 100\u00a0%, achetez de l\u2019énergie ou du froid (onglet Salle).', done: () => S.obj.o3, to: () => {
      const g = D.kw > D.supply * 0.85 ? ['power', 'pw1'] : D.kw > D.cool * 0.85 ? ['cool', 'cl1'] : null, t = advBuy();
      return t ? buyPath(t.act, t.id) : g ? [q('buy', g[1]), q('sub', g[0]), TAB('salle')] : buyPath('buy', 'web1'); } },
    { t: 'La recherche', x: () => 'Une recherche est une amélioration permanente. Ouvrez l\u2019onglet et lancez-en une.', done: () => S.obj.o4, to: () => [q('res'), TAB('rech')] },
    { t: 'Le marché se sature', x: () => 'Le marché n\u2019achète pas à l\u2019infini : chaque serveur de plus rapporte un peu moins. Dans Salle, « État » montre ce qui reste invendu.', to: () => ['#view .fam', q('sub', 'etat'), TAB('salle')] },
    { t: 'Plus de puissance', x: () => `Atteignez 60 de capacité Web : ${Math.min(60, Math.floor(D.cap.web))} sur 60.`, done: () => S.obj.o5, to: () => { const t = advBuy(); return t ? buyPath(t.act, t.id) : [q('buy', 'web2'), q('buy', 'web1'), q('swap', 'web2'), q('sub', 'srv'), TAB('salle')]; } },
    { t: 'Votre premier client', x: () => 'Un contrat paie mieux que le marché. Ouvrez Contrats et signez une demande. Si aucune ne tient, attendez la suivante.', done: () => S.con.length > 0 || S.st.honored > 0, to: () => [q('sign'), TAB('clients')] },
    { t: 'Tenir sa promesse', x: () => 'Un contrat réserve de la capacité. Gardez-la jusqu\u2019au bout : sinon le client part et vous payez une pénalité.', to: () => [TAB('home')] },
    { t: 'Le grand chantier', x: () => 'Votre but : financer le campus en trois tranches. Chacune donne un avantage immédiat. Votre première panne sera un exercice guidé.', to: () => ['.goal'] }
  ];
  const tutoOn = () => S.ch === 1 && S.tuto >= 0 && S.tuto < TUTO.length && !E.gateReady(S);
  const usable = sel => Array.from(document.querySelectorAll(sel)).find(el => el.offsetParent && !el.disabled);
  function tutoStep() { while (tutoOn() && TUTO[S.tuto].done && TUTO[S.tuto].done()) S.tuto++; if (S.tuto >= TUTO.length) S.tuto = -1; }
  function vCoach() {
    if (!tutoOn() || S.inc) return '';
    const s = TUTO[S.tuto];
    // pas assez d'argent pour le geste demandé : on le dit, et on montre le bouton des jobs
    return `<div class="coach"><div class="r sp"><h3>${s.t}</h3><span class="sm mut">Tutoriel ${S.tuto + 1} / ${TUTO.length}</span></div><p class="sm">${s.x()}${short ? ' <b>Pas encore assez d\u2019argent : lancez des jobs ou patientez.</b>' : ''}</p><div class="r sp">${btn('tskip', '', arm === 'tskip' ? 'Confirmer : passer' : 'Passer le tutoriel', 'lnk')}${s.done ? '' : btn('tnext', '', S.tuto === TUTO.length - 1 ? 'Terminer' : 'Compris', 'b k')}</div></div>`;
  }
  let short = false, shown = '';
  function pointer() {
    let el = null, key = ''; short = false;
    if (tutoOn() && !S.inc && !sheet) {
      // d'abord un bouton utilisable ; sinon on manque d'argent ; sinon on montre le chemin
      const nav = x => x.startsWith(q('sub')) || x.startsWith(q('tab')) || x.startsWith('.tabs') || x.startsWith('[data-a="sub"]');
      const list = TUTO[S.tuto].to(), seen = sel => Array.from(document.querySelectorAll(sel)).filter(x => x.offsetParent);
      const pick = f => { for (const sel of list) { const x = f(sel); if (x) { el = x; key = S.tuto + sel; return true; } } return false; };
      if (!pick(sel => !nav(sel) && seen(sel).find(x => !x.disabled))) {
        if (list.some(sel => !nav(sel) && seen(sel).length)) { short = true; el = usable(q('job')) || usable(TAB('home')); key = S.tuto + 'job'; }
        else pick(sel => nav(sel) && seen(sel).find(x => x.getAttribute('aria-pressed') !== 'true' && !x.hasAttribute('aria-current')));
      }
    }
    document.querySelectorAll('.tgt').forEach(x => { if (x !== el) x.classList.remove('tgt'); });
    if (el) { el.classList.add('tgt'); if (shown !== key) { shown = key; el.scrollIntoView({ block: 'nearest' }); } }
  }

  /* ---------- Alerte d'incident ---------- */
  function vAlert() {
    const z = S.hz && S.hz.fin && tab !== 'home' && !wide.matches ? btn('tab', 'home', `<span>${svg('clock', 16)}Assemblage final</span><span class="n">${dur(E.FIN.t - S.hz.fin.t)} ›</span>`, 'incm ok') : '';
    return z + OTH.map(o => btn('focus', o.i, `<span>${svg(E.INC[o.id].icon, 16)}${nm(o.site)} : ${E.INC[o.id].name.toLowerCase()}, ${o.cut ? o.cut + ' contrat' + (o.cut > 1 ? 's' : '') + ' en coupure' : o.hurt ? 'service réduit' : o.id !== 'drill' && o.rel ? 'relayée' : 'sans impact'}</span><span class="n">${dur(o.t)} ›</span>`, 'incm' + (o.hurt ? '' : ' ok'))).join('') + vInc() + vCoach();
  }
  function vInc() {
    const c = S.inc; if (!c) return '';
    if (c.safe) return `<div class="inc ok"><div class="r">${svg(E.INC.power.icon, 24)}<div class="gr"><h3>Exercice : votre première panne</h3><p class="sm mut">${c.mode === 'fix' ? 'Bien joué. La réparation est en cours.' : 'Le courant faiblit. En vrai, vos serveurs ralentiraient et vos clients s\u2019en plaindraient. Cette fois, rien n\u2019est perdu. Touchez « Réparer » : c\u2019est offert.'}</p></div><span class="n sm">${dur(c.t)}</span></div>${c.mode ? '' : `<div class="bs">${btn('repair', '', '<span>Réparer</span><span class="n">offert</span>', 'b k tgt')}</div><p class="sm mut" style="margin-top:6px">Les prochaines pannes seront réelles. Une réserve de courant et de froid les absorbe toute seule.</p>`}<i class="eb" style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></div>`;
    if (c.id === 'drill' || c.id === 'test') { const ts = c.id === 'test', cut = S.con.filter(x => D.ratio[x.id] < 0.999).length; return `<div class="inc ${cut ? '' : 'ok'}"><div class="r">${svg('grid', 24)}<div class="gr"><h3>${ts ? 'Test de résilience' : 'Exercice de bascule : ' + nm(S.site)}</h3><p class="sm mut">${cut ? `${ts ? 'La réserve' : 'Le réseau'} ne suffit pas : ${cut} contrat${cut > 1 ? 's' : ''} en coupure.` : ts ? 'Votre réserve tient tous vos contrats.' : 'Campus coupé. Les autres tiennent tous ses contrats.'}</p></div><span class="n sm">${dur(c.t)}</span></div><div class="bs">${btn('stopdrill', '', '<span>Interrompre</span>', 'b o')}</div><i class="eb" style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></div>`; } const def = E.INC[c.id], hurt = E.incHurts(S, D);
    // masquée : il reste une ligne discrète, et le message complet revient si la panne s\u2019aggrave
    if (hid && hid.c === c && !(hurt && !hid.hurt) && c.casc === hid.casc) return btn('show', '', `<span>${svg(def.icon, 16)}${def.name} en cours, ${hurt ? (c.mode === 'fix' ? 'réparation en cours' : 'effet limité') : 'sans impact'}</span><span class="n">${dur(c.t)}</span>`, 'incm' + (hurt ? '' : ' ok'), false, ' aria-label="Panne en cours, afficher le détail"');
    const rc = E.riskCost(S);
    const what = c.id === 'cyber' ? 'Les ventes au marché libre s\u2019effondrent.' : c.id === 'srv' ? `Les serveurs ${E.FAMILIES[c.f].long} perdent ${pct(c.sev)} de capacité.` : `Capacité ${c.id === 'power' ? 'électrique' : 'de froid'} : \u2212${pct(c.sev)}. Service rendu à ${pctf(D.eff)}.`;
    const danger = S.con.filter(x => D.ratio[x.id] < 0.999).length;
    const fixing = c.mode === 'fix';
    return `<div class="inc ${hurt ? '' : 'ok'}"><div class="r">${svg(def.icon, 24)}<div class="gr"><h3>${def.name}${c.casc ? ' en cascade' : ''}${!hurt ? (D.helped ? ' : relayée' : ' : absorbée') : ''}</h3><p class="sm mut">${hurt ? what + (danger ? ` ${danger} contrat${danger > 1 ? 's' : ''} en coupure.` : '') : D.helped ? 'Vos autres campus prennent le relais. Aucun client ne s\u2019en aperçoit.' : 'Votre réserve tient. Aucun client ne s\u2019en aperçoit.'}</p></div><span class="n sm">${dur(c.t)}</span>${!hurt || c.mode ? btn('hide', '', '×', 'round', false, ' aria-label="Masquer ce message"') : ''}</div>
      ${fixing ? '<p class="sm" style="margin-top:6px">Réparation en cours.</p>' : hurt ? `<div class="bs">${btn('repair', '', `<span>Réparer</span><span class="n">${eur(c.cost)}</span>`, 'b', S.cash < c.cost)}${c.mode ? '' : btn('soften', '', '<span>Limiter</span><small>moitié moins grave, plus long</small>', 'b o')}${c.mode || c.tried ? '' : btn('risk', '', `<span>Tenter</span><span class="n">${eur(rc)} · ${pct(E.RISK_ODDS)}</span>`, 'b o', S.cash < rc)}</div>` : ''}<i class="eb" style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></div>`;
  }

  /* ---------- Navigation ---------- */
  function vTabs() {
    const t = [['home', 'Ensemble', 'home'], ['salle', net() ? 'Salles' : 'Salle', 'salle']]; if (showRech()) t.push(['rech', 'Recherche', 'rech']); if (showTeam()) t.push(['team', 'Équipe', 'team']); if (showCli()) t.push(['clients', 'Contrats', 'missions']);
    const dot = { rech: openRes().some(r => r.cost <= S.cash), clients: S.offers.length > 0 && slots(), home: !!E.gateReady(S) || specs().length > 0, team: showTeam() && S.cands.some(c => c.cost <= S.cash && E.landing(S, c) >= 0) || showTeam() && S.team.some(c => E.canTrain(c) && E.trainCost(S, c) <= S.cash) }, cur = wide.matches && tab === 'home' ? 'salle' : tab;
    return t.map(x => btn('tab', x[0], `${svg(x[2], 22)}<span>${x[1]}</span>${dot[x[0]] ? '<span class="dot" aria-label="à voir"></span>' : ''}`, '', false, cur === x[0] ? ' aria-current="page"' : '')).join('');
  }

  /* ---------- Fenêtres : explications et choix ---------- */
  const tranches = ch => E.WORKS.filter(w => w.ch === ch), total = ch => eur(tranches(ch).reduce((a, w) => a + w.cost, 0));
  const goal = (title, how) => `<div class="aim"><p class="sm mut">Votre objectif</p><h3>${title}</h3><p class="sm">${how}</p></div><h3 style="margin-top:14px">Ce qui change</h3>`;
  const chScreen = () => ['intro', 'ch2', 'ch3', 'ch4', 'ch5'][S.ch - 1];
  const kv = (a, b, c) => `<div class="kv ${c || ''}"><span>${a}</span><span class="n">${b}</span></div>`;
  function vSheet() {
    if (!sheet) return ''; const [k, id] = sheet.split(':'); let t = '', b = '', close = 'Fermer';
    if (k === 'net') {
      t = 'D\u2019où vient votre revenu ?';
      b = net() ? camps().map(c => kv(nm(c.site), (c.d.net >= 0 ? '+' : '') + eur(c.d.net))).join('') + kv('Net par seconde', eur(NT), 'tot') + `<h3 style="margin:16px 0 4px">Détail : ${nm(S.site)}</h3>` : '';
      b += S.con.map(c => kv('Contrat ' + esc(c.client), '+' + eur(c.pay * D.ratio[c.id]))).join('') + E.FAM.filter(f => D.spot[f].rev > 0).map(f => kv('Marché libre, ' + E.FAMILIES[f].long, '+' + eur(D.spot[f].rev))).join('') + (D.hzRev > 0 ? kv('Horizon', '+' + eur(D.hzRev)) : '') + kv('Électricité', '\u2212' + eur(D.bill)) + kv('Entretien énergie et froid', '\u2212' + eur(D.upkeep)) + (D.wages ? kv('Salaires des responsables', '\u2212' + eur(D.wages)) : '') + kv(net() ? 'Net de ce campus' : 'Net par seconde', eur(D.net), 'tot') + `<p class="sm mut">Bonus déjà compris dans les prix du marché : +${pct(D.bonus - 1)} (succès, héritage, label bas carbone).</p>`;
    } else if (k === 'power' || k === 'cool') {
      const p = k === 'power', L = E.INFRA.filter(x => x.g === k && S.owned[x.id]); t = p ? 'Énergie' : 'Froid';
      b = kv('Consommé par les serveurs', kw(D.kw)) + kv('Installation de base', kw(8 * (p ? 1 : D.m.cool))) + L.map(x => kv(S.owned[x.id] + ' × ' + x.name, kw(S.owned[x.id] * x.kw * (p ? (x.id === 'pw2' ? E.SITES[S.site].solar : 1) : D.m.cool)))).join('') + (S.inc && (S.inc.id === k || S.inc.casc) ? kv('Panne en cours', '\u2212' + kw((p ? D.rawSupply : D.rawCool) - (p ? D.supply : D.cool))) : '') + kv('Disponible', kw(p ? D.supply : D.cool), 'tot') + (p ? kv('Part décarbonée', pctf(D.green)) + `<p class="sm mut">${D.label ? 'Label bas carbone obtenu : prix du marché +8\u00a0%.' : 'Label bas carbone à partir de 80\u00a0% : prix du marché +8\u00a0%.'}</p>` : kv('PUE', D.pue.toFixed(2).replace('.', ',')) + '<p class="sm mut">Le PUE compare l\u2019énergie totale à celle des serveurs. 1,0 serait parfait : tout le reste est dépensé pour refroidir.</p>');
    } else if (k === 'racks') { t = 'Baies'; b = E.SERVERS.filter(x => S.owned[x.id]).map(x => kv(S.owned[x.id] + ' × ' + x.name, fmtn(S.owned[x.id] * E.mastFx(S, x.id).rack))).join('') + kv('Total', fmtn(D.racks) + ' / ' + D.m.slots, 'tot') + '<p class="sm mut">Salle pleine, un petit serveur se remplace par un plus gros avec 40\u00a0% de remise. Des recherches ajoutent des baies.</p>'; } else if (k === 'fam') {
      const x = D.spot[id], F = E.FAMILIES[id]; t = F.long;
      b = `<p class="sm mut">${F.desc} La capacité se compte en unités par seconde (u/s). Un contrat passe avant le marché : la part vendue au marché reste disponible pour un contrat.</p>` + kv('Capacité disponible', cap(D.avail[id])) + kv('Réservé aux contrats', cap(D.res[id])) + (D.hzw[id] ? kv('Confié à Horizon', cap(D.hzw[id])) : '') + kv('Vendu au marché libre', cap(x.sold)) + kv('Invendu', cap(x.rest - x.sold)) + kv('Prix unitaire actuel', x.price.toFixed(2).replace('.', ',') + '\u00a0€') + kv('Revenu du marché libre', eur(x.rev) + '/s', 'tot') + `<p class="sm mut">Ce marché absorbe facilement jusqu\u2019à ${cap(x.D)}. Au-delà, chaque unité se vend de moins en moins bien. La réputation l\u2019agrandit.${net() ? ' Demande locale : ' + pct(E.SITES[S.site].dem[id]) + '.' : ''}</p>`;
    } else if (k === 'rep') { const r = E.repProgress(S); t = 'Réputation ' + r.level; b = trk(r.cur / r.need) + kv('Vers le niveau ' + (r.level + 1), fmtn(r.cur) + ' / ' + fmtn(r.need)) + kv('Contrats honorés', S.st.honored) + kv('Contrats perdus', S.st.lost) + kv('Pannes absorbées', S.st.absorbed) + '<p class="sm mut">Chaque niveau agrandit tous les marchés de 45\u00a0% et débloque des équipements. Un contrat perdu la fait baisser, d\u2019autant plus que vous êtes connu.</p>'; } else if (k === 'mast' || k === 'spec') {
      const m = E.mastery(S, id), x = E.byId[id], n = [[10, 'Capacité +10\u00a0%'], [20, 'Choix d\u2019une spécialité'], [35, 'Prix d\u2019achat \u221215\u00a0%'], [50, 'Capacité +25\u00a0%']]; t = x.name;
      b = kv('Maîtrise', m.lvl + ' / ' + E.MAX_MAST) + trk(m.lvl >= E.MAX_MAST ? 1 : m.cur / m.need) + `<p class="sm mut" style="margin:8px 0">Chaque niveau ajoute 1\u00a0% de capacité à ce modèle. Il progresse tant que vos serveurs tournent.</p>` + n.map(v => `<div class="kv"><span class="${m.lvl >= v[0] ? 'good' : ''}">Niveau ${v[0]}</span><span>${v[1]}</span></div>`).join('');
      if (m.choice) b += `<h3 style="margin-top:12px">Quelle spécialité ? Le choix est définitif.</h3>` + btn('spec', id + ':dense', '<span>Dense<br><span class="sm" style="font-weight:400">Occupe 20\u00a0% de baies en moins</span></span>', 'b o') + btn('spec', id + ':eco', '<span>Sobre<br><span class="sm" style="font-weight:400">Consomme 20\u00a0% d\u2019énergie en moins</span></span>', 'b o');
      else if (m.spec) b += kv('Spécialité', m.spec === 'eco' ? 'Sobre' : 'Dense');
    } else if (k === 'move' || k === 'open') {
      const f = k === 'move', first = f || !net(), L = Object.keys(E.SITES).filter(x => x !== 'home' && (f ? !E.SITES[x].ch : !E.taken(S).includes(x)));
      t = f ? 'Où construire ?' : first ? 'Où ouvrir le deuxième campus ?' : 'Où ouvrir le troisième campus ?'; close = 'Pas encore';
      b = `<p class="sm mut">${f ? 'Ce campus vous suivra jusqu\u2019à la fin du jeu. Vos recherches et votre réputation aussi.' : 'Chaque campus vend à son propre marché. Cherchez un site qui complète les vôtres.'}</p>` + L.map(x => { const q = E.SITES[x]; return btn('site', x, `<b>${q.name}</b><p class="sm good">${q.plus}</p><p class="sm bad">${q.minus}</p>${f ? '' : `<span class="need">${E.FAM.map(y => `<span>${fi(y)}<span class="n sm ${q.dem[y] >= 1.4 ? 'good' : q.dem[y] < 1 ? 'bad' : ''}">${pct(q.dem[y])}</span></span>`).join('')}</span>`}`, 'site', false, ` aria-pressed="${site === x}"`); }).join('') + (f ? '' : '<p class="sm mut" style="margin-top:8px">Les pourcentages indiquent la demande locale par métier.</p>') + btn(f ? 'move' : 'expand', '', site ? 'Construire : ' + nm(site) : 'Choisissez un site', 'b k c', !site);
    } else if (k === 'voc') {
      t = 'Vocation : ' + nm(S.site); close = 'Plus tard';
      b = `<p class="sm mut">Un métier gagne ${pct(E.VOC + D.m.voc)} de capacité sur ce campus. Le choix est définitif.</p>` + E.FAM.map(f => btn('voc', f, arm === 'voc' + f ? `<span>Confirmer : ${E.FAMILIES[f].long}</span>` : `<span class="r">${fi(f)}<span>${E.FAMILIES[f].long}</span></span><span class="sm mut">demande locale ${pct(E.SITES[S.site].dem[f])}</span>`, arm === 'voc' + f ? 'b d' : 'b o')).join('');
    } else if (k === 'camp') {
      const q = E.SITES[S.site], x = E.drillTest(S, A), gr = S.con.some(c => c.grace > 0); t = q.name;
      const why = !D.m.relay ? 'Il faut d\u2019abord la recherche « Interconnexion des campus ».' : !S.con.length ? 'Il faut au moins un contrat sur ce campus.' : S.inc || OTH.length ? 'Attendez la fin de la panne en cours.' : gr ? 'Attendez la mise en service du dernier contrat.' : S.drillIn > 0 ? 'Prochain exercice possible dans ' + dur(S.drillIn) + '.' : '';
      b = `<p class="sm good">${q.plus}</p><p class="sm bad">${q.minus}</p>` + kv('Vocation', S.voc ? E.FAMILIES[S.voc].long : 'à choisir') + kv('Contrats honorés ici', S.chon) + E.FAM.map(f => `<div class="kv"><span>Demande locale, ${E.FAMILIES[f].name}</span><span class="n ${q.dem[f] >= 1.4 ? 'good' : q.dem[f] < 1 ? 'bad' : ''}">${pct(q.dem[f])}</span></div>`).join('') + (S.voc ? '' : btn('voc1', S.cur, 'Choisir la vocation', 'b k c')) + (tab === 'salle' ? '' : btn('room', '', 'Ouvrir la salle', 'b o c')) +
        `<h3 style="margin-top:16px">Exercice de bascule</h3><p class="sm mut">Vous coupez ce campus pendant ${E.DRILL_T} secondes. Si les autres tiennent tous ses contrats, vous gagnez ${E.DRILL_REP * E.REP_X} points de réputation. Sinon, les contrats subissent la coupure.</p>` + (x && D.m.relay ? Object.keys(x.need).map(f => { const r = E.backup(S, { [f]: x.need[f] }, A); return `<div class="kv"><span>Secours en ${E.FAMILIES[f].name}</span><span class="n ${r >= 1 ? 'good' : 'bad'}">${r >= 1 ? 'suffisant' : 'il manque ' + cap(x.need[f] * (1 - r))}</span></div>`; }).join('') : '') + (why ? `<p class="sm warnc" style="margin-top:8px">${why}</p>` : btn('drill', '', arm === 'drill' ? 'Confirmer : couper malgré le risque' : 'Couper le campus', x && x.ok ? 'b k c' : 'b d c'));
    } else if (k === 'mv') {
      const c = S.con.find(v => v.id === +id); t = 'Déplacer un contrat';
      b = c ? `<p class="sm mut">${esc(c.client)} : ${Object.keys(c.need).map(f => cap(c.need[f]) + ' en ' + E.FAMILIES[f].name).join(', ')}. Le transfert coûte ${eur(E.moveFee(c))} et 20 secondes de remise en service.</p>` + camps().filter(q => !q.on).map(q => { const k2 = E.cover(S, c, q.d) >= 1 && !(c.eco && q.d.green < E.ECO_MIN); return btn('mvto', c.id + ':' + q.i, `<span>${nm(q.site)}</span><span class="sm ${k2 ? 'good' : 'bad'}">${k2 ? 'capacité disponible' : 'capacité insuffisante'}</span>`, 'b o', !k2 || S.cash < E.moveFee(c)); }).join('') : '<p class="sm mut">Ce contrat est terminé.</p>';
    } else if (k === 'path') { t = 'Votre parcours'; b = vPath();
    } else if (k === 'stats') { t = 'Succès et maîtrise'; b = vStats();
    } else if (k === 'save') { t = 'Sauvegarde'; b = vSave();
    } else if (k === 'man') {
      const c = S.team.find(x => x.id === +id), P = E.posts(S); t = c ? esc(c.name) : 'Responsable';
      b = c ? `<p class="sm mut">${E.ROLES[c.role].name} <span class="stars">${stars(c)}</span></p>` + `<p class="sm" style="margin:8px 0">${E.ROLES[c.role].auto}. Effet actuel : <b>${fxOf(c)}</b>.</p>` + kv('Niveau', c.lvl + ' / ' + E.MAX_LVL) + trk(c.lvl >= E.MAX_LVL ? 1 : c.xp / E.lvlNeed(c.lvl)) + `<p class="sm mut" style="margin:6px 0">Il progresse tant qu\u2019il est en poste. Salaire : ${c.star}\u00a0% du revenu de son campus.</p>` + vTrain(c) + camps().filter(q => q.i !== c.at).map(q => { const l = S.team.filter(x => x.at === q.i), dup = l.some(x => x.role === c.role), full = l.length >= P; return btn('assign', c.id + ':' + q.i, `<span>Affecter à ${nm(q.site)}</span><span class="sm ${dup || full ? 'bad' : 'good'}">${dup ? 'métier déjà pris' : full ? 'complet' : 'poste libre'}</span>`, 'b o', dup || full); }).join('') + (c.at != null ? btn('assign', c.id + ':', 'Mettre en réserve', 'b o') : '') + btn('fire', c.id, arm === 'fire' + c.id ? 'Confirmer le départ' : 'Se séparer de cette personne', arm === 'fire' + c.id ? 'b d c' : 'lnk') : '<p class="sm mut">Cette personne est partie.</p>';
    } else if (k === 'ch5') {
      t = 'Chapitre 5 : Horizon'; close = 'C\u2019est parti';
      b = goal('Achever le calcul du siècle', 'Cinq phases de calcul, puis un assemblage final de deux minutes, tous campus mobilisés.') + `<ul><li><b>Réservez une part de capacité à Horizon.</b> Il est servi en priorité : contrats et marché prennent ce qui reste. À vous de doser.</li><li><b>Chaque phase veut d\u2019autres métiers.</b> Stockage, IA, science : adaptez vos salles avant de la lancer.</li><li><b>Les points de sauvegarde.</b> Une panne non absorbée ramène au dernier. Rien n\u2019est jamais perdu en entier.</li><li><b>Ostral vise le même but.</b> Prenez-lui des clients pour le retarder. S\u2019il est distancé, il accélère.</li></ul><p class="sm mut">Pas d\u2019échec possible, mais une médaille à la fin : or, argent ou bronze.</p>`;
    } else if (k === 'ch4') {
      t = 'Chapitre 4 : l\u2019opérateur'; close = 'C\u2019est parti';
      b = goal('Obtenir la licence d\u2019opérateur mondial', `Financez ses quatre tranches (${total(4)} au total) et atteignez la réputation ${E.FINAL4.rep}.`) + `<ul><li><b>L\u2019énergie a un prix qui bouge.</b> Vous achetez désormais au prix de gros : bon marché la nuit, très cher de 18 h à 21 h, à l\u2019heure de chaque campus. Une journée dure 8 minutes.</li><li><b>Les batteries.</b> Chargez la nuit, videz le soir. Tenir toute la pointe, c\u2019est un effacement : argent et réputation.</li><li><b>Les responsables.</b> Recrutez des gens qui réparent, signent ou gèrent l\u2019énergie à votre place.</li></ul><p class="sm mut">Votre revenu va baisser un peu au début : c\u2019est la nouvelle facture d\u2019électricité. Une prime de départ vous permet de recruter tout de suite.</p>`;
    } else if (k === 'ch3') {
      t = 'Chapitre 3 : le réseau'; close = 'C\u2019est parti';
      b = goal('Bâtir le centre de pilotage mondial', `Financez ses quatre tranches (${total(3)} au total) et atteignez la réputation ${E.FINAL3.rep}.`) + `<ul><li><b>Tous vos campus tournent en même temps.</b> Changez de campus avec les boutons en haut de l\u2019écran. L\u2019argent, la réputation et la recherche sont communs.</li><li><b>Chaque site a sa demande.</b> Un même serveur rapporte plus là où son métier est recherché.</li><li><b>Placez chaque contrat</b> là où la capacité existe, ou là où le client le préfère pour être mieux payé.</li><li><b>Reliez les campus</b> par la recherche : la capacité libre de l\u2019un secourt les contrats de l\u2019autre.</li></ul><p class="sm mut">Votre nouveau campus démarre avec 12 serveurs. Première décision : sa vocation.</p>`;
    } else if (k === 'ch2') {
      t = 'Chapitre 2 : les clients'; close = 'C\u2019est parti';
      b = goal('Financer un deuxième campus', `Trois tranches de travaux (${total(2)} au total) et la réputation ${E.FINAL.rep}.`) + `<ul><li><b>Quatre types de charge.</b> Web, stockage, IA et calcul scientifique ont chacun leurs serveurs et leur marché.</li><li><b>Un niveau de service à promettre.</b> Critique paie bien plus, mais une seule panne non absorbée suffit à tout perdre.</li><li><b>La redondance.</b> Une réserve d\u2019énergie et de froid absorbe les pannes. Réparer prend 12 secondes : trop long pour un contrat critique.</li><li><b>La réputation</b> agrandit vos marchés et débloque la suite.</li></ul>`;
    } else if (k === 'intro') {
      t = 'Chapitre 1 : la salle'; close = 'Commencer';
      b = `<p class="sm mut" style="margin-bottom:10px">Vous reprenez une salle de serveurs presque vide. À vous d\u2019en faire un opérateur reconnu.</p>` + goal('Ouvrir votre premier campus', `Financez-le en trois tranches (${total(1)} au total). Chacune donne tout de suite un avantage.`) + `<ul><li><b>Des serveurs qui travaillent seuls,</b> tant qu\u2019ils ont du courant et du froid.</li><li><b>Des clients</b> qui paient mieux que le marché.</li>${S.ng ? `<li><b>Nouvelle partie + :</b> +${pct(S.perk)} de capacité, mais des pannes plus graves.</li>` : '<li><b>Un tutoriel</b> vous montre où toucher. Vous pouvez le passer.</li>'}</ul><p class="sm mut">Quand vous fermez le jeu, contrats et ventes avancent encore une heure au maximum (argent à 50\u00a0%), sans panne ni perte.</p>${S.legacy ? `<p class="good">Trophée ${LEG[S.legacy]} pour votre partie 2.x : +${S.legacy * 2}\u00a0% sur tous vos prix.</p>` : ''}<p class="sm mut">Sur iPhone et iPad, ajoutez la page à l\u2019écran d\u2019accueil avant de commencer : cette icône a sa propre sauvegarde.</p>${has2 ? '<p class="sm"><b>Vous aviez une partie 2.x ?</b> <a href="/v2/">Elle vous attend ici</a>, intacte.</p>' : ''}`;
    } else if (k === 'help') {
      t = 'Comment jouer'; b = `<ul><li><b>Vendre :</b> les contrats d\u2019abord, le reste part au marché libre.</li><li><b>Alimenter et refroidir :</b> si l\u2019une des deux jauges dépasse 100\u00a0%, tout ralentit.</li><li><b>Prévoir une réserve :</b> elle absorbe les pannes et protège les contrats exigeants.</li><li><b>Diversifier :</b> un marché saturé achète de moins en moins cher.</li><li><b>Progresser :</b> contrats honorés et pannes absorbées font monter la réputation.</li></ul>`;
      b += btn('sheet', 'save', 'Sauvegarde', 'b o c');
      if (S.ch === 1) b += btn('treplay', '', 'Revoir le tutoriel', 'b o c');
    } else if (k === 'away' && awayR) {
      t = 'Pendant votre absence'; close = 'Reprendre';
      b = kv('Temps compté', dur(awayR.secs) + (awayR.max ? ' (maximum)' : '')) + kv('Argent gagné', '+' + eur(awayR.cash)) + kv('Contrats réussis', awayR.done) + kv('Réputation', '+' + fmtn(awayR.rep) + ' point' + (awayR.rep >= 2 ? 's' : '')) + '<p class="sm mut">Une heure au maximum, argent compté à 50\u00a0%. Aucune panne ni perte pendant ce temps.</p>';
    } else if (k === 'news') {
      t = 'Version 4.1'; b = `<ul><li><b>Horizon plus disputé.</b> Réserver plus de 50\u00a0% rend moins, Ostral accélère quand il est distancé et profite des clients que vous lui laissez.</li><li><b>Batteries.</b> Le responsable énergie achète aussi les modules quand la batterie devient trop juste. Réglable dans Salles, Énergie.</li><li><b>Toutes vos salles.</b> Ensemble affiche la puissance de calcul cumulée, par métier.</li><li><b>Chapitre 5 : Horizon.</b> Le calcul du siècle, en cinq phases, contre un opérateur rival. À la fin : une médaille, la partie libre et une Nouvelle partie +.</li><li><b>Des onglets plus clairs.</b> Ensemble montre l\u2019avancement du jeu. Puis viennent Salles, Recherche, Équipe (chapitre 4) et Contrats. La batterie est dans Salles, Énergie.</li><li><b>Promotions.</b> Un responsable au niveau 5 peut gagner une étoile, jusqu\u2019à trois. Son niveau redescend alors à 2.</li><li><b>Chapitre 1 guidé.</b> Un tutoriel pas à pas montre où toucher, et la première panne est un exercice sans risque. On peut le passer, ou le revoir depuis l\u2019aide.</li><li><b>Chaque chapitre s\u2019ouvre sur son objectif</b> et ce qui change. À revoir en touchant la carte du chapitre.</li><li><b>Une nouvelle partie, en chapitres.</b> D\u2019une salle presque vide à un réseau mondial. Cinq chapitres, jusqu\u2019au calcul du siècle.</li><li><b>Quatre métiers</b> (Web, stockage, IA, calcul scientifique) et des clients à qui promettre un niveau de service.</li><li><b>Des pannes à absorber</b> grâce à votre réserve, ou grâce à vos autres campus.</li><li><b>Jusqu\u2019à trois campus</b> en même temps, chacun avec sa demande locale et sa vocation.</li><li><b>L\u2019énergie jour et nuit</b>, des batteries, et des responsables à recruter.</li><li><b>Le jeu avance pendant votre absence :</b> une heure au maximum, sans panne ni perte.</li></ul><p class="sm mut">Une partie commencée dans la bêta continue ici. <a href="/v2/">La version 2.4 reste jouable</a>, avec sa propre sauvegarde.</p>`;
    } else if (k === 'end') {
      const e = S.done; t = 'Horizon est achevé'; close = 'Continuer en partie libre';
      b = `<div class="medal m${e.medal}">${svg('trophy', 44)}<h3>Médaille d${e.medal === 3 ? '\u2019or' : e.medal === 2 ? '\u2019argent' : 'e bronze'}</h3></div><p>D\u2019une salle presque vide au calcul du siècle : vous avez terminé Salle Blanche.${e.won >= 3 ? ' Ostral vous félicite, un peu vexé.' : ' Ostral a couru plus vite, mais c\u2019est votre résultat qui a tenu.'}</p>` + kv('Phases finies avant Ostral', e.won + ' / 5') + kv('Retours en arrière', e.back) + kv('Contrats pris à Ostral', e.take) + kv('Temps de jeu', dur(e.play)) + kv('dont chapitre 5', dur(e.ch5)) + kv('Contrats honorés', e.honored) + kv('Contrats perdus', e.lost) + kv('Pannes absorbées', e.absorbed) + kv('Total gagné', eur(e.earned)) +
        `<p class="sm mut">Or : 4 phases gagnées et 3 retours en arrière au plus. Argent : 2 phases gagnées.</p>` + btn('share', '', 'Partager mon score', 'b o c') + `<p class="sm mut">${esc(shareMsg)}</p><div class="aim" style="margin-bottom:10px"><h3>Nouvelle partie +</h3><p class="sm">Vous repartez du chapitre 1 avec <b>+${pct(E.PERK[e.medal])} de capacité</b> pour toujours (médaille ${MEDAL[e.medal]}), en plus de vos succès. En échange, les pannes sont plus graves et Ostral plus rapide.</p><p class="sm warnc">Elle remplace cette partie. Pour la garder, exportez-la d\u2019abord.</p>${btn('sheet', 'save', 'Exporter ma partie', 'b o c')}${btn('again', '', arm === 'again' ? 'Confirmer : tout recommencer' : 'Commencer une Nouvelle partie +', arm === 'again' ? 'b d c' : 'b k c')}</div>`;
    }
    return `<div class="ov" data-a="back"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t)}"><h2>${t}</h2>${b}${btn('close', '', close, 'b c')}</div></div>`;
  }

  /* ---------- Messages ---------- */
  const tq = []; let tOn = false;
  function toast(m) { if (tq.length < 4) tq.push(m); if (!tOn) pump(); }
  function pump() { const m = tq.shift(), el = $('toast'); if (!m) { el.hidden = true; tOn = false; return; } tOn = true; el.textContent = m; el.style.top = wide.matches ? '' : Math.round($('top').getBoundingClientRect().bottom + 6) + 'px'; el.hidden = false; setTimeout(pump, tq.length ? 1700 : 2600); }
  function messages() {
    E.drain(S).forEach(m => {
      if (m.t === 'inc') SND.play('alert'); else if (['honored', 'obj', 'absorbed', 'rep', 'ach'].includes(m.t)) SND.play('good'); else if (m.t === 'lost' || m.t === 'cascade') SND.play('alert'); else if (m.t === 'surge') SND.play('ping'); else if (m.t === 'shed') SND.play(m.ok ? 'good' : 'tick'); else if (m.t === 'drill') SND.play(m.ok ? 'good' : 'alert');
      const tx = { rival: () => m.ok ? m.client + ' : pris à Ostral, il est retardé' : 'Ostral a signé ' + m.client, rivalph: () => 'Ostral a terminé sa phase ' + m.n, hzph: () => 'Phase ' + E.HZ[m.n].name + ' terminée' + (m.first ? ' avant Ostral' : '') + ' : +' + eur(m.cash) + ', +' + m.rep + ' réputation', hzback: () => 'Panne : Horizon revient au dernier point de sauvegarde', fin: () => m.ok ? 'Assemblage réussi' : 'Assemblage interrompu : un campus a lâché', honored: () => 'Contrat honoré : ' + m.c.client + ', +' + fmtn(m.c.rep * E.REP_X) + ' réputation', lost: () => 'Contrat perdu : ' + m.c.client + ', \u2212' + eur(m.c.pen), absorbed: () => 'Panne absorbée sans coupure : la réputation monte', cascade: () => 'Panne en cascade : ' + (m.id === 'power' ? 'le froid lâche aussi' : 'l\u2019énergie lâche aussi'), surge: () => 'Prix +50\u00a0% : ' + E.FAMILIES[m.f].long + ' pendant 75 s', rep: () => 'Réputation ' + m.l + ' : vos marchés grandissent', obj: () => 'Objectif atteint : ' + m.o.name + (m.o.cash ? ', +' + eur(m.o.cash) : ''), ach: () => 'Succès : ' + m.a.name, drill: () => (m.id === 'test' ? 'Test ' + (m.ok ? 'réussi' : 'raté') : 'Bascule ' + (m.ok ? 'réussie' : 'ratée')) + (m.ok ? ' : +' + E.DRILL_REP * E.REP_X + ' réputation' : ' : des contrats ont été coupés'), shed: () => m.ok ? 'Effacement réussi, ' + nm(m.site) + ' : +' + eur(m.cash) + ', +' + fmtn(m.rep) + ' réputation' : 'Effacement manqué : ' + nm(m.site), bat: () => m.who + ' ajoute un module de batterie : ' + nm(m.site), lvl: () => m.m.name + ' passe au niveau ' + m.m.lvl, signed: () => m.who + ' signe ' + m.client + ' (' + E.SLA[m.lvl].name + ')', spec: () => E.byId[m.id].name + ' : choisissez une spécialité', mast: () => 'Maîtrise ' + m.l + ' : ' + E.byId[m.id].name }[m.t];
      if (tx) toast(tx());
    });
  }

  /* ---------- Actions ---------- */
  function setTab(t) { tab = t; document.body.dataset.tab = t; $('view').scrollTop = 0; $('home').scrollTop = 0; }
  function confirmArm(k) { if (arm === k) { arm = null; return true; } arm = k; setTimeout(() => { if (arm === k) { arm = null; render(); } }, 4000); return false; }
  function ok(r, snd) { if (r) SND.play(snd || 'buy'); return r; }
  const ACT = {
    tnext: () => { S.tuto++; if (S.tuto >= TUTO.length) S.tuto = -1; save(); },
    tskip: () => { if (confirmArm('tskip')) { S.tuto = -1; S.guide = false; save(); toast('Tutoriel fermé. Il reste disponible dans l\u2019aide « ? ».'); } },
    treplay: () => { S.tuto = 0; S.guide = true; closeSheet(); setTab('home'); save(); },
    tab: i => setTab(i), sub: i => { sub = i; }, qty: i => { qty = +i; }, margin: i => { S.auto.margin = +i; }, auto: i => { S.auto[i] = !S.auto[i]; },
    focus: i => { E.focus(S, +i); arm = null; }, work: i => ok(E.build(S, i), 'good'),
    voc1: i => { E.focus(S, +i); openSheet('voc'); }, voc: i => { if (confirmArm('voc' + i) && ok(E.chooseVoc(S, i), 'good')) closeSheet(); },
    mvto: i => { const p = i.split(':'); if (ok(E.transfer(S, +p[0], +p[1]), 'good')) closeSheet(); },
    test: () => { if ((E.testOk(S) || confirmArm('test')) && E.test(S)) SND.play('ping'); },
    drill: () => { const x = E.drillTest(S, A); if ((x && x.ok || confirmArm('drill')) && E.drill(S)) { SND.play('ping'); closeSheet(); } }, stopdrill: () => E.stopDrill(S),
    expand: () => { if (site) { const f = !net(); if (E.expand(S, site)) { SND.play('good'); setTab('home'); sub = 'srv'; if (f) openSheet('ch3'); else openSheet('voc'); save(); } } },
    go: i => { if (i === 'infra') { sub = 'power'; setTab('salle'); } else { if (i === 'salle') sub = 'srv'; setTab(i); } },
    train: i => { if (confirmArm('train' + i) && ok(E.train(S, +i), 'good')) { const c = S.team.find(x => x.id === +i); toast(c.name + ' gagne une étoile'); save(); } },
    room: () => { closeSheet(); sub = 'etat'; setTab('salle'); },
    sheet: i => openSheet(i), close: () => closeSheet(), sound: () => { SND.toggle(); SND.play('good'); },
    buy: i => { const b = E.byId[i], d = E.derive(S), n = tab === 'home' && !wide.matches ? 1 : qty === 0 ? Math.max(1, E.maxBuy(S, b, d)) : Math.min(qty, Math.max(1, E.room(S, b, d))); ok(E.buy(S, i, n)); },
    swap: i => ok(E.swap(S, i)), sell: i => { if (confirmArm('sell' + i)) E.sell(S, i); },
    res: i => { if (E.resById[i].alt && !confirmArm('res' + i)) return; ok(E.research(S, i), 'good'); },
    put: i => { const p = i.split(':'); put[p[0]] = +p[1]; }, more: i => { more[i] = true; },
    sign: i => { const p = i.split(':'), o = S.offers.find(x => x.id === +p[0]); if (!o) return; const k = S.cur, at = siteOf(o); if (net()) E.focus(S, at); if (ok(E.sign(S, +p[0], p[1]), 'good') && net()) toast(o.client + ' : signé à ' + nm(S.site)); if (net()) E.focus(S, k); }, decline: i => E.decline(S, +i), quit: i => { if (confirmArm('quit' + i)) E.quit(S, +i); },
    show: () => { hid = null; },
    hide: () => { if (S.inc) hid = { c: S.inc, hurt: E.incHurts(S, E.derive(S)), casc: S.inc.casc }; }, repair: () => ok(E.repair(S)), soften: () => ok(E.soften(S)), risk: () => { const r = E.risk(S); if (r === 'ok') { SND.play('good'); toast('Réparation réussie'); } else if (r) { SND.play('alert'); toast('Réparation ratée : la panne repart'); } },
    spec: i => { const p = i.split(':'); if (ok(E.chooseSpec(S, p[0], p[1]), 'good')) closeSheet(); }, site: i => { site = i; },
    move: () => { if (site && E.move(S, site)) { SND.play('good'); setTab('home'); sub = 'srv'; openSheet('ch2'); save(); } }, hire: i => { const c = S.cands.find(x => x.id === +i); if (!c || E.landing(S, c) < 0 && !confirmArm('hire' + i)) return; if (ok(E.hire(S, +i), 'good')) toast(c.name + (c.at != null ? ' rejoint ' + nm(camps()[c.at].site) : ' rejoint la réserve')); }, assign: i => { const p = i.split(':'); if (ok(E.assign(S, +p[0], p[1] === '' ? null : +p[1]), 'good')) closeSheet(); }, fire: i => { if (confirmArm('fire' + i) && E.fire(S, +i)) closeSheet(); },
    bmode: i => { const p = i.split(':'); ok(E.setBat(S, p[0], +p[1]), 'tick'); }, bat: i => ok(E.buyBat(S, i === '' ? null : +i)),
    final: () => { if (E.promote(S)) { SND.play('good'); setTab('home'); openSheet(S.ch > 4 ? 'ch5' : 'ch4'); save(); } else if (E.finish(S)) { SND.play('good'); openSheet('end'); save(); } },
    export: () => { const t = E.serialize(S), el = $('box'); el.value = t; el.select(); saveMsg = 'Copiez ce texte pour conserver votre partie.'; try { navigator.clipboard.writeText(t).then(() => { saveMsg = 'Sauvegarde copiée.'; render(); }, () => {}); } catch (e) { /* copie manuelle */ } },
    import: () => { try { const o = JSON.parse($('box').value.trim()); if (o.v === 2) { const l = E.legacyOf(o); if (l > S.legacy) { S.legacy = l; saveMsg = 'Trophée ' + LEG[l] + ' récupéré.'; } else saveMsg = l ? 'Vous avez déjà ce trophée.' : 'Cette partie est trop récente pour un trophée.'; } else { S = E.load(o); saveMsg = 'Sauvegarde importée.'; S._advT = 0; } save(); } catch (e) { saveMsg = 'Texte illisible. Vérifiez qu\u2019il est complet.'; } },
    hzgo: () => ok(E.hzGo(S), 'good'), share: i => { if (i === '') share(); else ok(E.hzShare(S, +i), 'tick'); }, slow: () => ok(E.slow(S), 'good'),
    fin: () => { if ((E.finCheck(S).every(x => x.ok) || confirmArm('fin')) && E.finGo(S)) SND.play('ping'); },
    again: () => { if (!confirmArm('again')) return; const n = E.again(S); if (n) { S = n; setTab('home'); sub = 'srv'; save(); SND.play('good'); openSheet('intro'); } },
    reset: () => { if (confirmArm('reset')) { const l = S.legacy; S = E.newState(); S.legacy = l; setTab('home'); sub = 'srv'; saveMsg = ''; save(); openSheet('intro'); } }
  };
  function openSheet(i) { if (i.startsWith('camp:')) E.focus(S, +i.slice(5)); sheet = i; back = document.activeElement; if (i === 'move' || i === 'open') site = null; if (i === 'end') shareMsg = ''; calc(); const m = $('modal'); morph(m, vSheet()); const b = m.querySelector('.sheet'); if (b) { b.scrollTop = 0; b.tabIndex = -1; b.focus({ preventScroll: true }); } }
  let back = null;
  function closeSheet() { sheet = null; morph($('modal'), ''); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  function share() {
    const u = 'https://salleblanche.neuschwander.com/', t = S.done && S.ch > 4 ? `Salle Blanche : Horizon achevé, médaille ${MEDAL[S.done.medal]}, en ${dur(S.done.play)} de jeu. ${S.done.won} phases sur 5 gagnées. Tu fais mieux ? ${u}` : `Salle Blanche 3 : réputation ${E.repLevel(S)} en ${dur(S.play)} de jeu, ${S.st.honored} contrats honorés. Tu fais mieux ? ${u}`;
    const copy = () => { const ko = () => { shareMsg = t; render(); }; try { navigator.clipboard.writeText(t).then(() => { shareMsg = 'Score copié : collez-le dans un message.'; render(); }, ko); } catch (e) { ko(); } };
    if (navigator.share) navigator.share({ text: t }).catch(e => { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    const a = el.dataset.a;
    if (a === 'back') { if (ev.target === el && sheet !== 'intro') closeSheet(); render(); return; }
    if (a === 'job') { const v = E.click(S); SND.play('tick'); const r = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'fl'; f.textContent = '+' + eur(v); f.style.left = Math.min(r.width - 80, Math.max(10, (ev.clientX || r.left + r.width / 2) - r.left - 20)) + 'px'; f.style.top = '14px'; el.appendChild(f); setTimeout(() => f.remove(), 800); render(); return; }
    if (ACT[a]) { ACT[a](el.dataset.i); S._advT = 0; render(); }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && sheet) { closeSheet(); render(); }
    if (ev.key === 'Tab' && sheet) { const f = Array.from($('modal').querySelectorAll('button:not(:disabled)')); if (!f.length) return; const i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { f[f.length - 1].focus(); ev.preventDefault(); } else if (!ev.shiftKey && i === f.length - 1) { f[0].focus(); ev.preventDefault(); } }
  });

  /* ---------- Rendu et boucle ---------- */
  function calc() {
    A = E.network(S); D = A[S.camps ? S.cur : 0]; NT = E.sum(A, 'net'); OTH = [];
    if (S.camps) { const k = S.cur; E.each(S, i => { if (i !== k && S.inc) OTH.push({ i, site: S.site, id: S.inc.id, t: S.inc.t, hurt: E.incHurts(S, A[i]), rel: A[i].helped, cut: S.con.filter(c => A[i].ratio[c.id] < 0.999).length }); }); }
  }
  function render() {
    calc(); tutoStep();
    if (!S._adv || !(S._advT > S.play)) { S._adv = E.advice(S, D); S._advT = S.play + 1.5; }
    const t = wide.matches && tab === 'home' ? 'salle' : tab;
    morph($('top'), vTop()); if (wide.matches || t === 'home') morph($('home'), vHome());
    if (t !== 'home') morph($('view'), { salle: vSalle, clients: vClients, rech: vRech, team: vTeam }[t]());
    morph($('alert'), vAlert()); morph($('tabs'), vTabs()); if (sheet) morph($('modal'), vSheet());
    // le bouton mis en évidence se cherche une fois l'écran à jour ; la bulle se met à jour s'il manque de l'argent
    const was = short; pointer(); if (was !== short) morph($('alert'), vAlert());
  }
  function save() { try { localStorage.setItem(KEY, E.serialize(S)); saveOk = true; } catch (e) { saveOk = false; } }
  let last = 0, saveT = 0, awayR = null;
  // heure du dernier instant joué, pour calculer l'absence au retour
  const STAMP = KEY + '-t';
  function stamp() { try { localStorage.setItem(STAMP, Date.now()); } catch (e) { /* stockage indisponible */ } }
  function welcome() {
    let t = 0; try { t = +localStorage.getItem(STAMP) || 0; } catch (e) { return; }
    const r = t ? E.away(S, (Date.now() - t) / 1000) : null; stamp(); if (!r) return;
    awayR = r; S._advT = 0; save(); if (!sheet || !['intro', 'ch2', 'ch3', 'ch4', 'ch5', 'move', 'open'].includes(sheet)) openSheet('away');
  }
  function loop() {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (document.hidden || sheet === 'intro' || sheet === 'ch2' || sheet === 'ch3' || sheet === 'ch4' || sheet === 'ch5' || sheet === 'move' || sheet === 'open') return;   // le jeu s'arrête en arrière-plan et pendant les grands choix
    E.tick(S, dt); messages(); render();
    saveT += dt; if (saveT > 10) { saveT = 0; save(); stamp(); }
  }
  // Safari garde un léger zoom involontaire et décale la page : on le remet à zéro. Un vrai zoom, voulu, reste possible.
  const vv = window.visualViewport, meta = document.querySelector('meta[name="viewport"]'); let vvT = 0;
  function unzoom() { if (!vv || vv.scale <= 1.001 || vv.scale > 1.15) return; const c = meta.content; meta.content = c + ', maximum-scale=1'; setTimeout(() => { meta.content = c; window.scrollTo(0, 0); }, 300); }
  if (vv && meta) { vv.addEventListener('resize', () => { clearTimeout(vvT); vvT = setTimeout(unzoom, 700); }); setTimeout(unzoom, 800); }
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { save(); stamp(); } else welcome(); }); window.addEventListener('pagehide', save); wide.addEventListener('change', () => { S && render(); });

  let raw = null, o2 = null, old = 0, broken = false; try { raw = localStorage.getItem(KEY); o2 = localStorage.getItem(OLD); has2 = !!o2; old = E.legacyOf(JSON.parse(o2 || 'null')); } catch (e) { /* stockage indisponible */ }
  if (raw) { try { S = E.load(raw); } catch (e) { broken = true; try { localStorage.setItem(KEY + '-illisible', raw); } catch (e2) { /* ignoré */ } } }
  const fresh = !S; if (fresh) S = E.newState(); if (old > S.legacy) S.legacy = old;
  setTab('home'); last = performance.now(); render(); if (fresh) openSheet('intro'); if (broken) toast('Sauvegarde illisible, mise de côté. Nouvelle partie.');
  if (fresh) stamp(); else welcome();
  setInterval(loop, 200);
})();
