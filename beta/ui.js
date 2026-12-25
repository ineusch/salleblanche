/* Salle Blanche 3 : interface. Chaque vue renvoie du HTML, morph() ne modifie que ce qui a changé. */
(function () {
  'use strict';
  const E = window.Engine3, SND = window.Sound, VERSION = '3.0.0-b17', KEY = 'salle-blanche-3-beta', OLD = 'salle-blanche-v1';
  const $ = id => document.getElementById(id), svg = (n, s) => window.Icons.svg(n, s || 18);
  const wide = window.matchMedia('(min-width: 860px)');
  let S = null, D = null, tab = 'home', sub = 'srv', qty = 1, sheet = null, site = null, arm = null, saveMsg = '', shareMsg = '', hid = null, saveOk = true, box = '';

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
  const slots = () => S.con.length < D.m.cslots;
  const specs = () => Object.keys(S.mast).filter(k => E.mastery(S, k).choice);
  const openRes = () => E.RES.filter(r => E.resState(S, r, D.L) === 'open');

  /* ---------- En-tête ---------- */
  function vTop() {
    const g = (id, name, need, has, m) => { const r = need / has; return btn('sheet', id, `<span class="r sp"><span>${name}</span><span class="n">${pctf(Math.min(9.99, r))}</span></span>${trk(r, r > 1 ? 'c' : r > 0.9 ? 'w' : '')}`, 'g', false, ` aria-label="${name} : ${kw(need)} sur ${kw(has)}, voir le détail"`); };
    return `<div class="r sp"><span class="r"><span class="brand">Salle Blanche</span>${btn('sheet', 'news', 'v' + VERSION, 'ver')}</span><span class="r"><span class="chip">${S.ch > 1 ? 'Réputation ' + D.L : 'Chapitre 1'}</span>${btn('sound', '', '♪', 'round', false, ` aria-pressed="${!SND.muted()}" aria-label="Son"`)}${btn('sheet', 'help', '?', 'round', false, ' aria-label="Aide"')}</span></div>
      <div class="r sp"><span class="n big">${eur(S.cash)}</span>${btn('sheet', 'net', `<span class="n ${D.net < 0 ? 'bad' : ''}">${D.net >= 0 ? '+' : ''}${eur(D.net)}/s</span>`, 'tapn', false, ' aria-label="Détail du revenu net"')}</div>
      ${S.ch === 1 ? vGoal() : ''}
      <div class="gs">${g('power', 'Énergie', D.kw, D.supply)}${g('cool', 'Froid', D.kw, D.cool)}${btn('sheet', 'racks', `<span class="r sp"><span>Baies</span><span class="n">${Math.min(D.m.slots, Math.ceil(D.racks - 1e-6))}/${D.m.slots}</span></span>${trk(D.racks / D.m.slots, 'w0')}`, 'g')}</div>`;
  }

  // cap du chapitre 1, visible dans tous les onglets
  function vGoal() {
    const r = Math.min(1, S.cash / E.MOVE_COST);
    return `<div class="goal"><div class="r sp sm"><span>Objectif : <b>${eur(E.MOVE_COST)}</b> pour le campus</span><span class="n">${r >= 1 ? 'atteint' : D.net > 0 ? 'dans ' + dur((E.MOVE_COST - S.cash) / D.net) : pct(r)}</span></div>${trk(r)}</div>`;
  }

  /* ---------- Pilotage ---------- */
  function vHome() {
    let h = ''; const adv = S._adv, o = E.current(S), gate = E.gateReady(S);
    if (gate === 'move') h += `<section class="card key"><h2>Fin du chapitre 1</h2><h3>Votre premier campus vous attend</h3><p class="mut sm">Vous avez de quoi quitter la salle d'origine. Vos équipements seront repris à moitié prix.</p>${btn('sheet', 'move', 'Choisir le site', 'b k c')}</section>`;
    if (gate === 'final') h += `<section class="card key"><h2>Dernière étape de la bêta</h2><h3>Le deuxième campus est à portée</h3>${btn('final', '', `<span>Financer le deuxième campus</span><span class="n">${eur(E.FINAL.cost)}</span>`, 'b k')}</section>`;
    if (adv && !(S.inc && adv.lvl === 'bad')) {
      const t = adv.tip, c = t && t.cost, cls = adv.lvl === 'bad' ? 'bad' : adv.lvl === 'warn' ? 'warn' : adv.lvl === 'good' ? 'goodk' : '';
      h += `<section class="card ${cls}"><h2>${adv.lvl === 'good' ? 'La suite' : adv.lvl === 'info' && adv.k === 'market' ? 'Conseil' : 'Ce qui vous freine'}</h2><div class="st"><h3>${esc(adv.title)}</h3></div><p class="sm mut">${esc(adv.text)}</p>${t ? btn(t.act === 'tab' ? 'go' : t.act, t.id, `<span>${esc(t.label)}</span>${c != null ? `<span class="n">${c > S.cash && D.net > 0 ? 'dans ' + dur((c - S.cash) / D.net) : eur(c)}</span>` : ''}`, 'b k', c != null && c > S.cash) : ''}</section>`;
    }
    if (o && !gate && o.id !== 'o8') {   // o8 est déjà affiché dans l'en-tête
      const p = o.p(S, D), r = Math.max(0, p[0] / p[1]), f = o.time ? dur : (o.gate ? eur : v => fmt(Math.floor(v * 10) / 10));
      h += `<section class="card"><h2>Prochain objectif</h2><div class="r sp"><h3>${o.name}</h3><span class="n sm">${o.id === 'c8' ? pctf(r) : f(Math.min(p[0], p[1])) + (o.gate ? '' : ' / ' + f(p[1]))}</span></div>${trk(r)}<p class="sm mut" style="margin-top:8px">${o.tip}</p></section>`;
    }
    const todo = [];
    if (showCli() && S.offers.length && slots()) todo.push(btn('tab', 'clients', `<span>${S.offers.length > 1 ? S.offers.length + ' clients attendent' : 'Un client attend'} une réponse</span><span aria-hidden="true">›</span>`, 'b o'));
    specs().forEach(k => todo.push(btn('sheet', 'spec:' + k, `<span>Choisir la spécialité : ${E.byId[k].name}</span><span aria-hidden="true">›</span>`, 'b o')));
    const doc = openRes().find(r => r.alt); if (doc) todo.push(btn('tab', 'rech', `<span>Doctrine à trancher : ${doc.doc.toLowerCase()}</span><span aria-hidden="true">›</span>`, 'b o'));
    if (todo.length) h += `<section class="card"><h2>Décisions en attente</h2>${todo.join('')}</section>`;
    h += btn('job', '', `<span>Lancer un job</span><span class="n">+${eur(E.clickValue(S, D))}</span>`, S.ch > 1 ? 'b job' : 'b k job');
    if (D.nsrv) {
      h += `<section class="card"><h2>Votre capacité</h2>${E.FAM.filter(f => D.cap[f] > 0 || E.famOpen(S, f)).map(f => {
        const x = D.spot[f], tot = Math.max(D.avail[f], 1e-9), up = S.surge && S.surge.f === f;
        return btn('sheet', 'fam:' + f, `<span class="r sp"><span class="r">${fi(f)}<b>${E.FAMILIES[f].name}</b>${up ? `<span class="chip k">Prix +50\u00a0% · ${dur(S.surge.t)}</span>` : S.ch > 1 ? `<span class="sm mut">prix ${pct(S.mkt[f])}</span>` : ''}</span><span class="n sm">${D.cap[f] ? cap(D.avail[f]) : 'aucun serveur'}</span></span>${D.cap[f] ? `<span class="trk"><i class="s1" style="width:${(D.res[f] / tot * 100).toFixed(1)}%"></i><i class="s2" style="width:${(x.sold / tot * 100).toFixed(1)}%"></i><i class="s3" style="width:${Math.max(0, (x.rest - x.sold) / tot * 100).toFixed(1)}%"></i></span><span class="lg">${[['s1', 'Contrats', D.res[f]], ['s2', 'Marché', x.sold], ['s3', 'Invendu', Math.max(0, x.rest - x.sold)]].map(v => `<span class="${v[0] === 's3' && v[2] / tot > 0.4 ? 'warnc' : ''}"><i class="${v[0]}"></i>${v[1]} <b class="n">${pct(v[2] / tot)}</b></span>`).join('')}</span>` : ''}`, 'fam f-' + f);
      }).join('')}</section>`;
      if (S.con.length) h += `<section class="card"><h2>Contrats en cours</h2>${S.con.map(c => conLine(c)).join('')}</section>`;
      h += `<section class="card"><h2>${E.SITES[S.site].name}</h2>${vWall()}</section>`;
    }
    return h;
  }
  function vWall() {
    let c = '', k = 0; const rk = Math.min(D.m.slots, Math.ceil(D.racks - 1e-6)), n = D.nsrv, ratio = n ? rk / n : 0;
    // une case par baie, regroupées par métier ; le chiffre est la génération
    const list = []; E.SERVERS.forEach(b => { for (let i = 0; i < (S.owned[b.id] || 0); i++) list.push(b); });
    list.sort((a, b) => E.FAM.indexOf(a.f) - E.FAM.indexOf(b.f) || b.gen - a.gen);
    for (k = 0; k < rk; k++) { const b = list[Math.min(n - 1, Math.floor(k / ratio))]; c += `<b class="f-${b.f}${S.inc && S.inc.id === 'srv' && S.inc.f === b.f ? ' hit' : ''}">${b.gen}</b>`; }
    for (; k < D.m.slots; k++) c += '<b></b>';
    return `<div class="wall ${S.inc && E.incHurts(S, D) ? S.inc.id : S.inc && S.inc.id === 'srv' ? 'srv' : ''}" role="img" aria-label="${rk} baies occupées sur ${D.m.slots}">${c}</div>`;
  }
  function conLine(c) {
    const r = D.ratio[c.id], left = c.max - c.down, bad = r < 0.999;
    return `<div style="padding:7px 0"><div class="r sp"><b class="sm">${esc(c.client)}</b><span class="sm ${bad ? 'bad' : 'mut'}">${c.grace > 0 ? 'démarre sous ' + dur(c.grace) : bad ? 'coupure : ' + dur(left) + ' de marge' : dur(c.dur - c.t)}</span></div>${trk(c.t / c.dur, bad ? 'c' : '')}</div>`;
  }

  /* ---------- Salle ---------- */
  function vSalle() {
    let h = '';
    if (showInfra()) h += `<div class="seg" role="group" aria-label="Équipements">${[['srv', 'Serveurs'], ['power', 'Énergie'], ['cool', 'Froid']].map(x => btn('sub', x[0], x[1], '', false, ` aria-pressed="${sub === x[0]}"`)).join('')}</div>`;
    const autos = [];
    if (sub === 'srv' && D.m.abSrv) autos.push(tog('srv', 'Autoscaling des serveurs courants'), `<p class="sm mut">${{ infra: 'Il renforce d\u2019abord l\u2019énergie ou le froid.', eff: 'En pause : énergie ou froid insuffisant.', cash: 'Il attend l\u2019argent du prochain achat utile.', done: 'Rien d\u2019utile à acheter : le marché ou les baies sont saturés.', margin: 'Bloqué par la marge de sécurité.' }[S._why] || 'Il achète ou remplace selon le meilleur gain.'}</p>`);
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

  /* ---------- Clients ---------- */
  function vClients() {
    let h = `<div class="r sp" style="margin-bottom:10px"><h3>${S.con.length} / ${D.m.cslots} contrat${D.m.cslots > 1 ? 's' : ''}</h3>${btn('sheet', 'rep', `Réputation ${D.L}`, 'tapn sm')}</div>`;
    h += '<div class="cols">';
    S.con.forEach(c => {
      const l = E.SLA[c.lvl], r = D.ratio[c.id], bad = r < 0.999, av = c.t > 0 ? 1 - c.down / Math.max(1, c.t) : 1;
      h += `<section class="card ${bad && c.grace <= 0 ? 'bad' : ''}"><div class="r sp"><h3>${esc(c.client)}</h3><span class="chip">${l.name}</span></div>${need(c, true)}${trk(c.t / c.dur, bad ? 'c' : '')}
        <div class="kv"><span>Reste</span><span class="n">${c.grace > 0 ? 'mise en service, ' + dur(c.grace) : dur(c.dur - c.t)}</span></div><div class="kv"><span>Paiement</span><span class="n">${eur(c.pay * r)}/s</span></div>
        <div class="kv"><span>Coupure encore tolérée</span><span class="n ${c.down > c.max * 0.5 ? 'bad' : ''}">${dur(c.max - c.down)} sur ${dur(c.max)}</span></div><div class="kv"><span>Si vous échouez</span><span class="n">\u2212${eur(c.pen)}, \u2212${fmtn(c.loss)} rép.</span></div>
        ${btn('quit', c.id, arm === 'quit' + c.id ? `Confirmer : \u2212${eur(c.pen / 2)} et \u2212${fmtn(c.loss / 2)} réputation` : 'Rompre le contrat', arm === 'quit' + c.id ? 'b d c' : 'lnk')}</section>`;
    });
    if (S.offers.length) h += S.offers.map(vOffer).join('');
    else h += `<section class="card"><h3>Aucune demande en ce moment</h3><p class="sm mut">Un nouveau client se présente toutes les 30 secondes environ.</p></section>`;
    return h + '</div>';
  }
  function need(o, act) {
    return `<div class="need">${Object.keys(o.need).map(f => { const free = act ? 1 : (D.avail[f] - D.res[f]) / o.need[f], ok = act ? D.ratio[o.id] >= 0.999 : free >= 1; return `<span>${fi(f)}<span class="n sm">${cap(o.need[f])}</span>${act ? '' : `<span class="sm ${ok ? 'good' : 'bad'}">${ok ? 'disponible' : 'il manque ' + fmt(o.need[f] - Math.max(0, D.avail[f] - D.res[f]))}</span>`}</span>`; }).join('')}${o.eco ? `<span class="sm ${D.green >= E.ECO_MIN ? 'good' : 'bad'}">Exige 70\u00a0% décarboné (vous : ${pctf(D.green)})</span>` : ''}</div>`;
  }
  // Que ferait une panne d'énergie ou de froid sur ce contrat ? Donne un avis lisible par niveau.
  function riskOf(o, lvl) {
    const cov = E.cover(S, o, D), mm = Math.min(D.mp, D.mc), sev = (S.ch > 1 ? 0.45 : 0.3) * D.m.sev, eff = Math.min(1, (1 + mm) * (1 - sev));
    let r = 9; for (const f in o.need) r = Math.min(r, (D.cap[f] * eff - D.res[f]) / o.need[f]);
    if (cov < 1) return ['bad', 'Capacité insuffisante aujourd\u2019hui'];
    if (r >= 1) return ['good', 'Une panne courante serait absorbée'];
    return lvl === 'std' ? ['warnc', 'Une panne serait rattrapable'] : lvl === 'pre' ? ['warnc', 'Une panne non absorbée serait serrée'] : ['bad', 'Une seule panne romprait le contrat'];
  }
  function vOffer(o) {
    const ls = S.ch > 1 ? ['std', 'pre', 'cri'] : ['std'], ok = slots();
    return `<section class="card"><div class="r sp"><h3>${esc(o.client)}</h3><span class="sm mut">expire dans ${dur(o.exp)}</span></div>${need(o)}<p class="sm mut">Pendant ${dur(o.dur)}. ${S.ch > 1 ? 'Quel niveau de service promettez-vous ?' : ''}</p>
      <div class="lv">${ls.map(l => { const t = E.terms(o, l, D.L), k = riskOf(o, l); return btn('sign', o.id + ':' + l, `<b>${S.ch > 1 ? E.SLA[l].name : 'Signer'}</b><span class="n">${eur(t.pay)}/s</span><span class="sm mut">${dur(t.down)} de coupure tolérées · échec : \u2212${eur(t.pen)}, \u2212${fmtn(t.loss)} rép.</span><span class="sm mut">Réussi : +${fmtn(t.rep * E.REP_X)} réputation</span><span class="sm ${k[0]}">${k[1]}</span>`, 'lvb', !ok); }).join('')}</div>
      ${ok ? '' : '<p class="sm mut" style="margin-top:8px">Tous vos créneaux sont pris.</p>'}${btn('decline', o.id, 'Refuser', 'lnk')}</section>`;
  }

  /* ---------- Recherche ---------- */
  function vRech() {
    const st = r => E.resState(S, r, D.L), open = E.RES.filter(r => st(r) === 'open').sort((a, b) => a.cost - b.cost), docs = open.filter(r => r.alt), rest = open.filter(r => !r.alt);
    const next = E.RES.filter(r => st(r) === 'locked').sort((a, b) => a.rep - b.rep).slice(0, 4), have = E.RES.filter(r => st(r) === 'have'); let h = '<div class="cols">';
    const seen = {};
    docs.forEach(r => { if (seen[r.doc]) return; seen[r.doc] = 1; const p = [r, E.resById[r.alt]]; h += `<section class="card key"><h2>Doctrine : ${r.doc.toLowerCase()}</h2><p class="sm">Un choix définitif sur ce campus. L\u2019autre option se ferme.</p>${p.map(x => btn('res', x.id, arm === 'res' + x.id ? `<span>Confirmer : ${x.name}</span><span class="n">${eur(x.cost)}</span>` : `<span>${x.name}<br><span class="sm" style="font-weight:400">${x.eff}</span></span><span class="n">${eur(x.cost)}</span>`, arm === 'res' + x.id ? 'b d' : 'b o', S.cash < x.cost)).join('')}</section>`; });
    rest.forEach(r => { h += `<section class="card"><h3>${r.name}</h3><p class="sm mut">${r.eff}</p>${btn('res', r.id, `<span>Lancer</span><span class="n">${S.cash < r.cost && D.net > 0 ? eur(r.cost) + ', dans ' + dur((r.cost - S.cash) / D.net) : eur(r.cost)}</span>`, S.cash >= r.cost ? 'b k' : 'b', S.cash < r.cost)}</section>`; });
    if (!open.length) h += '<section class="card"><h3>Tout est recherché pour l\u2019instant</h3></section>';
    if (next.length) h += `<section class="card"><h2>À venir</h2>${next.map(r => `<div class="kv"><span>${r.alt ? 'Doctrine : ' + r.name : r.name}</span><span class="mut">réputation ${r.rep}</span></div>`).join('')}</section>`;
    if (have.length) h += `<section class="card"><h2>Acquis (${have.length})</h2>${have.map(r => `<div class="kv"><span>${r.name}</span><span class="mut sm">${r.eff}</span></div>`).join('')}</section>`;
    return h + '</div>';
  }

  /* ---------- Parcours ---------- */
  function spark() {
    const a = S.hist; if (a.length < 3) return ''; const mx = Math.max(...a, 1), mn = Math.min(0, ...a), w = 300, y = v => 41 - (v - mn) / (mx - mn) * 38;
    return `<section class="card"><h2>Revenu net, ${a.length * 10 >= 120 ? Math.round(a.length / 6) + ' dernières minutes' : 'dernière minute'}</h2><svg class="sp" viewBox="0 0 ${w} 44" preserveAspectRatio="none" role="img" aria-label="Maximum ${eur(mx)} par seconde"><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" points="${a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/></svg><div class="r sp sm mut"><span>maximum <span class="n">${eur(mx)}/s</span></span><span>maintenant <span class="n">${eur(D.net)}/s</span></span></div></section>`;
  }
  const LEG = ['', 'Bronze', 'Argent', 'Or'];
  function vPath() {
    const cur = E.current(S); let h = `<div class="cols"><section class="card"><h2>Les cinq chapitres</h2><ul class="steps">${E.CHAPTERS.map(c => `<li class="${c.n < S.ch || S.done && c.n <= 2 ? 'dn' : c.n === S.ch ? 'cu' : ''}"><div><b>${c.n}. ${c.name}</b><br><span class="sm mut">${c.desc}${c.n > 2 ? ' En construction.' : ''}</span></div></li>`).join('')}</ul></section>
      <section class="card"><h2>Objectifs du chapitre ${S.ch}</h2><ul class="steps">${E.OBJ.filter(o => o.ch === S.ch).map(o => `<li class="${S.obj[o.id] ? 'dn' : cur && cur.id === o.id ? 'cu' : ''}">${o.name}</li>`).join('')}</ul></section>`;
    h += spark();
    const ms = E.SERVERS.filter(b => S.mast[b.id]); if (ms.length) h += `<section class="card"><h2>Maîtrise</h2>${ms.map(b => { const m = E.mastery(S, b.id); return btn('sheet', 'mast:' + b.id, `<span class="r sp"><span class="r">${fi(b.f)}<span>${b.name}</span></span><span class="n sm">${m.lvl} / ${E.MAX_MAST}</span></span>${trk(m.lvl / E.MAX_MAST)}`, 'fam'); }).join('')}</section>`;
    h += `<section class="card"><h2>Succès (${Object.keys(S.ach).length} / ${E.ACH.length}), +1\u00a0% de prix chacun</h2><div class="ach">${E.ACH.map(a => `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${a.name}</b>${a.desc}</div>`).join('')}</div></section>
      <section class="card"><h2>Défi familial</h2><p class="sm mut">${S.done ? 'Bêta terminée en ' + dur(S.done.play) + '.' : 'Terminez la bêta dans le moins de temps de jeu possible. Temps actuel : ' + dur(S.play) + '.'}</p>${btn('share', '', 'Partager mon score', 'b o c')}<p class="sm mut">${esc(shareMsg)}</p></section>
      <section class="card"><h2>Héritage de la 2.x</h2><p class="sm">${S.legacy ? `Trophée ${LEG[S.legacy]} : +${S.legacy * 2}\u00a0% sur tous vos prix.` : 'Aucune partie 2.x trouvée ici. Collez sa sauvegarde dans le cadre ci-dessous pour récupérer votre trophée.'}</p></section>
      <section class="card"><h2>Sauvegarde</h2><p class="sm mut">${saveOk ? 'Partie enregistrée sur cet appareil.' : '<b class="bad">Cet appareil refuse l\u2019enregistrement. Exportez votre partie avant de fermer.</b>'} L\u2019icône de l\u2019écran d\u2019accueil et Safari ont chacun leur sauvegarde.</p><textarea id="box" rows="3" spellcheck="false" aria-label="Texte de sauvegarde"></textarea><div class="bs">${btn('export', '', 'Exporter', 'b o c')}${btn('import', '', 'Importer', 'b o c')}</div><p class="sm" style="margin-top:8px">${esc(saveMsg)}</p>${btn('reset', '', arm === 'reset' ? 'Confirmer : tout effacer' : 'Recommencer à zéro', arm === 'reset' ? 'b d c' : 'lnk')}</section>`;
    return h + '</div>';
  }

  /* ---------- Alerte d'incident ---------- */
  function vAlert() {
    const c = S.inc; if (!c) { hid = null; return ''; } const def = E.INC[c.id], hurt = E.incHurts(S, D);
    // masquée : elle ne revient que si la panne s'aggrave
    // masquée : il reste une ligne discrète, et le message complet revient si la panne s\u2019aggrave
    if (hid && hid.c === c && !(hurt && !hid.hurt) && c.casc === hid.casc) return btn('show', '', `<span>${svg(def.icon, 16)}${def.name} en cours, ${hurt ? (c.mode === 'fix' ? 'réparation en cours' : 'effet limité') : 'sans impact'}</span><span class="n">${dur(c.t)}</span>`, 'incm' + (hurt ? '' : ' ok'), false, ' aria-label="Panne en cours, afficher le détail"');
    const rc = E.riskCost(S);
    const what = c.id === 'cyber' ? 'Les ventes au marché libre s\u2019effondrent.' : c.id === 'srv' ? `Les serveurs ${E.FAMILIES[c.f].long} perdent ${pct(c.sev)} de capacité.` : `Capacité ${c.id === 'power' ? 'électrique' : 'de froid'} : \u2212${pct(c.sev)}. Service rendu à ${pctf(D.eff)}.`;
    const danger = S.con.filter(x => D.ratio[x.id] < 0.999).length;
    const fixing = c.mode === 'fix';
    return `<div class="inc ${hurt ? '' : 'ok'}"><div class="r">${svg(def.icon, 24)}<div class="gr"><h3>${def.name}${c.casc ? ' en cascade' : ''}${!hurt ? ' : absorbée' : ''}</h3><p class="sm mut">${hurt ? what + (danger ? ` ${danger} contrat${danger > 1 ? 's' : ''} en coupure.` : '') : 'Votre réserve tient. Aucun client ne s\u2019en aperçoit.'}</p></div><span class="n sm">${dur(c.t)}</span>${!hurt || c.mode ? btn('hide', '', '×', 'round', false, ' aria-label="Masquer ce message"') : ''}</div>
      ${fixing ? '<p class="sm" style="margin-top:6px">Réparation en cours.</p>' : hurt ? `<div class="bs">${btn('repair', '', `<span>Réparer</span><span class="n">${eur(c.cost)}</span>`, 'b', S.cash < c.cost)}${c.mode ? '' : btn('soften', '', '<span>Limiter</span><small>moitié moins grave, plus long</small>', 'b o')}${c.mode || c.tried ? '' : btn('risk', '', `<span>Tenter</span><span class="n">${eur(rc)} · ${pct(E.RISK_ODDS)}</span>`, 'b o', S.cash < rc)}</div>` : ''}<i class="eb" style="transform:scaleX(${Math.max(0, Math.min(1, c.t / c.dur)).toFixed(3)})"></i></div>`;
  }

  /* ---------- Navigation ---------- */
  function vTabs() {
    const t = [['home', 'Pilotage', 'home'], ['salle', 'Salle', 'salle']]; if (showRech()) t.push(['rech', 'Recherche', 'rech']); if (showCli()) t.push(['clients', 'Clients', 'missions']); t.push(['path', 'Parcours', 'path']);
    const dot = { rech: openRes().some(r => r.cost <= S.cash), clients: S.offers.length > 0 && slots(), home: !!E.gateReady(S) || specs().length > 0 }, cur = wide.matches && tab === 'home' ? 'salle' : tab;
    return t.map(x => btn('tab', x[0], `${svg(x[2], 22)}<span>${x[1]}</span>${dot[x[0]] ? '<span class="dot" aria-label="à voir"></span>' : ''}`, '', false, cur === x[0] ? ' aria-current="page"' : '')).join('');
  }

  /* ---------- Fenêtres : explications et choix ---------- */
  const kv = (a, b, c) => `<div class="kv ${c || ''}"><span>${a}</span><span class="n">${b}</span></div>`;
  function vSheet() {
    if (!sheet) return ''; const [k, id] = sheet.split(':'); let t = '', b = '', close = 'Fermer';
    if (k === 'net') {
      t = 'D\u2019où vient votre revenu ?';
      b = S.con.map(c => kv('Contrat ' + esc(c.client), '+' + eur(c.pay * D.ratio[c.id]))).join('') + E.FAM.filter(f => D.spot[f].rev > 0).map(f => kv('Marché libre, ' + E.FAMILIES[f].long, '+' + eur(D.spot[f].rev))).join('') + kv('Électricité', '\u2212' + eur(D.bill)) + kv('Entretien énergie et froid', '\u2212' + eur(D.upkeep)) + kv('Net par seconde', eur(D.net), 'tot') + `<p class="sm mut">Bonus déjà compris dans les prix du marché : +${pct(D.bonus - 1)} (succès, héritage, label bas carbone).</p>`;
    } else if (k === 'power' || k === 'cool') {
      const p = k === 'power', L = E.INFRA.filter(x => x.g === k && S.owned[x.id]); t = p ? 'Énergie' : 'Froid';
      b = kv('Consommé par les serveurs', kw(D.kw)) + kv('Installation de base', kw(8 * (p ? 1 : D.m.cool))) + L.map(x => kv(S.owned[x.id] + ' × ' + x.name, kw(S.owned[x.id] * x.kw * (p ? (x.id === 'pw2' ? E.SITES[S.site].solar : 1) : D.m.cool)))).join('') + (S.inc && (S.inc.id === k || S.inc.casc) ? kv('Panne en cours', '\u2212' + kw((p ? D.rawSupply : D.rawCool) - (p ? D.supply : D.cool))) : '') + kv('Disponible', kw(p ? D.supply : D.cool), 'tot') + (p ? kv('Part décarbonée', pctf(D.green)) + `<p class="sm mut">${D.label ? 'Label bas carbone obtenu : prix du marché +8\u00a0%.' : 'Label bas carbone à partir de 80\u00a0% : prix du marché +8\u00a0%.'}</p>` : kv('PUE', D.pue.toFixed(2).replace('.', ',')) + '<p class="sm mut">Le PUE compare l\u2019énergie totale à celle des serveurs. 1,0 serait parfait : tout le reste est dépensé pour refroidir.</p>');
    } else if (k === 'racks') { t = 'Baies'; b = E.SERVERS.filter(x => S.owned[x.id]).map(x => kv(S.owned[x.id] + ' × ' + x.name, fmtn(S.owned[x.id] * E.mastFx(S, x.id).rack))).join('') + kv('Total', fmtn(D.racks) + ' / ' + D.m.slots, 'tot') + '<p class="sm mut">Salle pleine, un petit serveur se remplace par un plus gros avec 40\u00a0% de remise. Des recherches ajoutent des baies.</p>'; } else if (k === 'fam') {
      const x = D.spot[id], F = E.FAMILIES[id]; t = F.long;
      b = `<p class="sm mut">${F.desc} La capacité se compte en unités par seconde (u/s). Un contrat passe avant le marché : la part vendue au marché reste disponible pour un contrat.</p>` + kv('Capacité disponible', cap(D.avail[id])) + kv('Réservé aux contrats', cap(D.res[id])) + kv('Vendu au marché libre', cap(x.sold)) + kv('Invendu', cap(x.rest - x.sold)) + kv('Prix unitaire actuel', x.price.toFixed(2).replace('.', ',') + '\u00a0€') + kv('Revenu du marché libre', eur(x.rev) + '/s', 'tot') + `<p class="sm mut">Ce marché absorbe facilement jusqu\u2019à ${cap(x.D)}. Au-delà, chaque unité se vend de moins en moins bien. La réputation l\u2019agrandit.</p>`;
    } else if (k === 'rep') { const r = E.repProgress(S); t = 'Réputation ' + r.level; b = trk(r.cur / r.need) + kv('Vers le niveau ' + (r.level + 1), fmtn(r.cur) + ' / ' + fmtn(r.need)) + kv('Contrats honorés', S.st.honored) + kv('Contrats perdus', S.st.lost) + kv('Pannes absorbées', S.st.absorbed) + '<p class="sm mut">Chaque niveau agrandit tous les marchés de 45\u00a0% et débloque des équipements. Un contrat perdu la fait baisser, d\u2019autant plus que vous êtes connu.</p>'; } else if (k === 'mast' || k === 'spec') {
      const m = E.mastery(S, id), x = E.byId[id], n = [[10, 'Capacité +10\u00a0%'], [20, 'Choix d\u2019une spécialité'], [35, 'Prix d\u2019achat \u221215\u00a0%'], [50, 'Capacité +25\u00a0%']]; t = x.name;
      b = kv('Maîtrise', m.lvl + ' / ' + E.MAX_MAST) + trk(m.lvl >= E.MAX_MAST ? 1 : m.cur / m.need) + `<p class="sm mut" style="margin:8px 0">Chaque niveau ajoute 1\u00a0% de capacité à ce modèle. Il progresse tant que vos serveurs tournent.</p>` + n.map(v => `<div class="kv"><span class="${m.lvl >= v[0] ? 'good' : ''}">Niveau ${v[0]}</span><span>${v[1]}</span></div>`).join('');
      if (m.choice) b += `<h3 style="margin-top:12px">Quelle spécialité ? Le choix est définitif.</h3>` + btn('spec', id + ':dense', '<span>Dense<br><span class="sm" style="font-weight:400">Occupe 20\u00a0% de baies en moins</span></span>', 'b o') + btn('spec', id + ':eco', '<span>Sobre<br><span class="sm" style="font-weight:400">Consomme 20\u00a0% d\u2019énergie en moins</span></span>', 'b o');
      else if (m.spec) b += kv('Spécialité', m.spec === 'eco' ? 'Sobre' : 'Dense');
    } else if (k === 'move') {
      t = 'Où construire ?'; close = 'Pas encore';
      b = '<p class="sm mut">Ce choix vaut pour tout le chapitre 2. Vos recherches et votre réputation vous suivent.</p>' + ['paris', 'norway', 'andalusia'].map(x => btn('site', x, `<b>${E.SITES[x].name}</b><p class="sm good">${E.SITES[x].plus}</p><p class="sm bad">${E.SITES[x].minus}</p>`, 'site', false, ` aria-pressed="${site === x}"`)).join('') + btn('move', '', site ? 'Construire : ' + E.SITES[site].name : 'Choisissez un site', 'b k c', !site);
    } else if (k === 'intro') {
      t = 'Salle Blanche 3'; close = 'Commencer';
      b = `<p>Vous reprenez une salle de serveurs presque vide. À vous d\u2019en faire un opérateur reconnu.</p><ul><li><b>Premier cap : réunir 15\u00a0000\u00a0€</b> pour ouvrir un campus. Sans limite de temps, mais chaque achat se paie sur cette somme.</li><li><b>Suivez le pilotage.</b> Il dit ce qui vous freine et propose un geste.</li><li><b>Touchez un chiffre</b> de l\u2019en-tête pour savoir d\u2019où il vient.</li><li><b>Quand vous fermez le jeu,</b> contrats et ventes avancent encore une heure au maximum (argent à 50\u00a0%), sans panne ni perte.</li></ul>${S.legacy ? `<p class="good">Trophée ${LEG[S.legacy]} pour votre partie 2.x : +${S.legacy * 2}\u00a0% sur tous vos prix.</p>` : ''}<p class="sm mut">Bêta : chapitres 1 et 2. Sur iPhone et iPad, ajoutez la page à l\u2019écran d\u2019accueil avant de commencer : cette icône a sa propre sauvegarde.</p>`;
    } else if (k === 'ch2') {
      t = 'Chapitre 2 : les clients';
      b = `<ul><li><b>Quatre types de charge.</b> Web, stockage, IA et calcul scientifique ont chacun leurs serveurs et leur marché.</li><li><b>Un niveau de service à promettre.</b> Critique paie bien plus, mais une seule panne non absorbée suffit à tout perdre.</li><li><b>La redondance.</b> Une réserve d\u2019énergie et de froid absorbe les pannes. Réparer prend 12 secondes : trop long pour un contrat critique.</li><li><b>La réputation</b> agrandit vos marchés et débloque la suite.</li></ul>`;
    } else if (k === 'help') {
      t = 'Comment jouer'; b = `<ul><li><b>Vendre :</b> les contrats d\u2019abord, le reste part au marché libre.</li><li><b>Alimenter et refroidir :</b> si l\u2019une des deux jauges dépasse 100\u00a0%, tout ralentit.</li><li><b>Prévoir une réserve :</b> elle absorbe les pannes et protège les contrats exigeants.</li><li><b>Diversifier :</b> un marché saturé achète de moins en moins cher.</li><li><b>Progresser :</b> contrats honorés et pannes absorbées font monter la réputation.</li></ul>`;
    } else if (k === 'away' && awayR) {
      t = 'Pendant votre absence'; close = 'Reprendre';
      b = kv('Temps compté', dur(awayR.secs) + (awayR.max ? ' (maximum)' : '')) + kv('Argent gagné', '+' + eur(awayR.cash)) + kv('Contrats réussis', awayR.done) + kv('Réputation', '+' + fmtn(awayR.rep) + ' point' + (awayR.rep >= 2 ? 's' : '')) + '<p class="sm mut">Une heure au maximum, argent compté à 50\u00a0%. Aucune panne ni perte pendant ce temps.</p>';
    } else if (k === 'news') {
      t = 'Version 3.0, bêta 17'; b = `<h3>Bêta 17</h3><ul><li>Le bouton orange porte la mention « conseillé ».</li><li>Quand les baies sont presque pleines, le conseil ne propose plus de petits serveurs.</li></ul><h3>Bêta 16</h3><ul><li>Le choix de la spécialité d\u2019un serveur est un vrai bouton.</li></ul><h3>Bêta 15</h3><ul><li>Le jeu continue pendant votre absence : une heure au maximum, argent à 50\u00a0%, sans panne ni perte.</li></ul><h3>Bêta 14</h3><ul><li>Chapitre 2 raccourci : réputation 11 au lieu de 14, 15 pannes absorbées au lieu de 25, deuxième campus à réputation 14 et 300\u00a0M\u00a0€.</li></ul><h3>Bêta 13</h3><ul><li>Une panne masquée reste signalée par une ligne discrète : touchez-la pour revoir le détail.</li><li>La salle ne clignote plus quand la panne est sans impact.</li></ul><h3>Bêta 12</h3><ul><li>Le renouvellement automatique est retiré. Si vous l\u2019aviez acheté, les 60\u00a0000\u00a0€ sont remboursés.</li></ul><h3>Bêta 11</h3><ul><li>Nouvelle recherche « Force de vente » : deux fois plus de demandes clients, et des contrats à la taille de votre capacité libre (réputation 4, 100\u00a0000\u00a0€).</li></ul><h3>Bêta 10</h3><ul><li>La recherche « Gestion de portefeuille » devient « Renouvellement automatique », avec une description plus claire.</li></ul><h3>Bêta 9</h3><ul><li>La réputation monte deux fois plus vite (contrats réussis et pannes absorbées).</li><li>L\u2019objectif « Réputation 8 » devient « Réputation 6 ».</li></ul><h3>Bêta 8</h3><ul><li>« Pic » devient « Prix +50\u00a0% », avec le temps restant.</li></ul><h3>Bêta 7</h3><ul><li>Quand le marché est saturé, le conseil dit quoi faire selon vos créneaux de contrats.</li></ul><h3>Bêta 6</h3><ul><li>Les icônes des contrats sont de nouveau centrées.</li></ul><h3>Bêta 5</h3><ul><li>Le campus du chapitre 2 coûte désormais 15\u00a0000\u00a0€ au lieu de 20\u00a0000.</li></ul><h3>Bêta 4</h3><ul><li>Chapitre 1 : l\u2019objectif des 20\u00a0000\u00a0€ reste affiché en haut de l\u2019écran.</li><li>Quand un achat vous éloignerait du campus, le pilotage conseille d\u2019économiser.</li></ul><h3>Bêta 3</h3><ul><li>Le message d\u2019une panne absorbée ou déjà traitée peut être masqué. Il revient si la panne s\u2019aggrave.</li></ul><h3>Bêta 2</h3><ul><li>La répartition de votre capacité est chiffrée sous chaque barre.</li></ul><h3>Bêta 1</h3><ul><li>Chapitres 1 et 2, écran de pilotage, quatre types de charge.</li><li>Contrats à niveau de service, redondance, réputation, maîtrise, doctrines.</li><li>Mise en page iPad et Mac.</li></ul><p class="sm mut">La version 2.4 reste disponible à l\u2019adresse habituelle, avec sa propre sauvegarde.</p>`;
    } else if (k === 'end') {
      const e = S.done; t = 'Le deuxième campus est financé'; close = 'Continuer à jouer';
      b = `<p class="mut">Vous avez terminé la bêta. Le réseau de campus arrive au chapitre 3.</p>` + kv('Temps de jeu', dur(e.play)) + kv('Contrats honorés', e.honored) + kv('Contrats perdus', e.lost) + kv('Pannes absorbées', e.absorbed) + kv('Contrats critiques', e.crit) + kv('Total gagné', eur(e.earned)) + btn('share', '', 'Partager mon score', 'b o c') + `<p class="sm mut">${esc(shareMsg)}</p>`;
    }
    return `<div class="ov" data-a="back"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t)}"><h2>${t}</h2>${b}${btn('close', '', close, 'b c')}</div></div>`;
  }

  /* ---------- Messages ---------- */
  const tq = []; let tOn = false;
  function toast(m) { if (tq.length < 4) tq.push(m); if (!tOn) pump(); }
  function pump() { const m = tq.shift(), el = $('toast'); if (!m) { el.hidden = true; tOn = false; return; } tOn = true; el.textContent = m; el.style.top = wide.matches ? '' : Math.round($('top').getBoundingClientRect().bottom + 6) + 'px'; el.hidden = false; setTimeout(pump, tq.length ? 1700 : 2600); }
  function messages() {
    E.drain(S).forEach(m => {
      if (m.t === 'inc') SND.play('alert'); else if (['honored', 'obj', 'absorbed', 'rep', 'ach'].includes(m.t)) SND.play('good'); else if (m.t === 'lost' || m.t === 'cascade') SND.play('alert'); else if (m.t === 'surge') SND.play('ping');
      const tx = { honored: () => 'Contrat honoré : ' + m.c.client + ', +' + fmtn(m.c.rep * E.REP_X) + ' réputation', lost: () => 'Contrat perdu : ' + m.c.client + ', \u2212' + eur(m.c.pen), absorbed: () => 'Panne absorbée sans coupure : la réputation monte', cascade: () => 'Panne en cascade : ' + (m.id === 'power' ? 'le froid lâche aussi' : 'l\u2019énergie lâche aussi'), surge: () => 'Prix +50\u00a0% : ' + E.FAMILIES[m.f].long + ' pendant 75 s', rep: () => 'Réputation ' + m.l + ' : vos marchés grandissent', obj: () => 'Objectif atteint : ' + m.o.name + (m.o.cash ? ', +' + eur(m.o.cash) : ''), ach: () => 'Succès : ' + m.a.name, spec: () => E.byId[m.id].name + ' : choisissez une spécialité', mast: () => 'Maîtrise ' + m.l + ' : ' + E.byId[m.id].name }[m.t];
      if (tx) toast(tx());
    });
  }

  /* ---------- Actions ---------- */
  function setTab(t) { tab = t; document.body.dataset.tab = t; $('view').scrollTop = 0; $('home').scrollTop = 0; }
  function confirmArm(k) { if (arm === k) { arm = null; return true; } arm = k; setTimeout(() => { if (arm === k) { arm = null; render(); } }, 4000); return false; }
  function ok(r, snd) { if (r) SND.play(snd || 'buy'); return r; }
  const ACT = {
    tab: i => setTab(i), sub: i => { sub = i; }, qty: i => { qty = +i; }, margin: i => { S.auto.margin = +i; }, auto: i => { S.auto[i] = !S.auto[i]; },
    go: i => { if (i === 'infra') { sub = 'power'; setTab('salle'); } else setTab(i); },
    sheet: i => openSheet(i), close: () => closeSheet(), sound: () => { SND.toggle(); SND.play('good'); },
    buy: i => { const b = E.byId[i], d = E.derive(S), n = tab === 'home' && !wide.matches ? 1 : qty === 0 ? Math.max(1, E.maxBuy(S, b, d)) : Math.min(qty, Math.max(1, E.room(S, b, d))); ok(E.buy(S, i, n)); },
    swap: i => ok(E.swap(S, i)), sell: i => { if (confirmArm('sell' + i)) E.sell(S, i); },
    res: i => { if (E.resById[i].alt && !confirmArm('res' + i)) return; ok(E.research(S, i), 'good'); },
    sign: i => { const p = i.split(':'); ok(E.sign(S, +p[0], p[1]), 'good'); }, decline: i => E.decline(S, +i), quit: i => { if (confirmArm('quit' + i)) E.quit(S, +i); },
    show: () => { hid = null; },
    hide: () => { if (S.inc) hid = { c: S.inc, hurt: E.incHurts(S, E.derive(S)), casc: S.inc.casc }; }, repair: () => ok(E.repair(S)), soften: () => ok(E.soften(S)), risk: () => { const r = E.risk(S); if (r === 'ok') { SND.play('good'); toast('Réparation réussie'); } else if (r) { SND.play('alert'); toast('Réparation ratée : la panne repart'); } },
    spec: i => { const p = i.split(':'); if (ok(E.chooseSpec(S, p[0], p[1]), 'good')) closeSheet(); }, site: i => { site = i; },
    move: () => { if (site && E.move(S, site)) { SND.play('good'); setTab('home'); sub = 'srv'; openSheet('ch2'); save(); } }, final: () => { if (E.finish(S)) { SND.play('good'); openSheet('end'); save(); } },
    share: () => share(), export: () => { const t = E.serialize(S), el = $('box'); el.value = t; el.select(); saveMsg = 'Copiez ce texte pour conserver votre partie.'; try { navigator.clipboard.writeText(t).then(() => { saveMsg = 'Sauvegarde copiée.'; render(); }, () => {}); } catch (e) { /* copie manuelle */ } },
    import: () => { try { const o = JSON.parse($('box').value.trim()); if (o.v === 2) { const l = E.legacyOf(o); if (l > S.legacy) { S.legacy = l; saveMsg = 'Trophée ' + LEG[l] + ' récupéré.'; } else saveMsg = l ? 'Vous avez déjà ce trophée.' : 'Cette partie est trop récente pour un trophée.'; } else { S = E.load(o); saveMsg = 'Sauvegarde importée.'; S._advT = 0; } save(); } catch (e) { saveMsg = 'Texte illisible. Vérifiez qu\u2019il est complet.'; } },
    reset: () => { if (confirmArm('reset')) { const l = S.legacy; S = E.newState(); S.legacy = l; setTab('home'); sub = 'srv'; saveMsg = ''; save(); openSheet('intro'); } }
  };
  function openSheet(i) { sheet = i; back = document.activeElement; if (i === 'move') site = null; if (i === 'end') shareMsg = ''; const m = $('modal'); morph(m, vSheet()); const b = m.querySelector('.sheet'); if (b) { b.scrollTop = 0; b.tabIndex = -1; b.focus({ preventScroll: true }); } }
  let back = null;
  function closeSheet() { sheet = null; morph($('modal'), ''); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  function share() {
    const u = 'https://salleblanche.neuschwander.com/beta/', t = S.done ? `Salle Blanche 3 : bêta terminée en ${dur(S.done.play)}, ${S.done.honored} contrats honorés, ${S.done.absorbed} pannes absorbées. Tu fais mieux ? ${u}` : `Salle Blanche 3 : réputation ${E.repLevel(S)} en ${dur(S.play)} de jeu, ${S.st.honored} contrats honorés. Tu fais mieux ? ${u}`;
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
  function render() {
    D = E.derive(S);
    if (!S._adv || !(S._advT > S.play)) { S._adv = E.advice(S, D); S._advT = S.play + 1.5; }
    const t = wide.matches && tab === 'home' ? 'salle' : tab;
    morph($('top'), vTop()); if (wide.matches || t === 'home') morph($('home'), vHome());
    if (t !== 'home') morph($('view'), { salle: vSalle, clients: vClients, rech: vRech, path: vPath }[t]());
    morph($('alert'), vAlert()); morph($('tabs'), vTabs()); if (sheet) morph($('modal'), vSheet());
  }
  function save() { try { localStorage.setItem(KEY, E.serialize(S)); saveOk = true; } catch (e) { saveOk = false; } }
  let last = 0, saveT = 0, awayR = null;
  // heure du dernier instant joué, pour calculer l'absence au retour
  const STAMP = KEY + '-t';
  function stamp() { try { localStorage.setItem(STAMP, Date.now()); } catch (e) { /* stockage indisponible */ } }
  function welcome() {
    let t = 0; try { t = +localStorage.getItem(STAMP) || 0; } catch (e) { return; }
    const r = t ? E.away(S, (Date.now() - t) / 1000) : null; stamp(); if (!r) return;
    awayR = r; S._advT = 0; save(); if (!sheet || sheet !== 'intro' && sheet !== 'ch2' && sheet !== 'move') openSheet('away');
  }
  function loop() {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (document.hidden || sheet === 'intro' || sheet === 'ch2' || sheet === 'move') return;   // le jeu s'arrête en arrière-plan et pendant les grands choix
    E.tick(S, dt); messages(); render();
    saveT += dt; if (saveT > 10) { saveT = 0; save(); stamp(); }
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { save(); stamp(); } else welcome(); }); window.addEventListener('pagehide', save); wide.addEventListener('change', () => { S && render(); });

  let raw = null, old = 0, broken = false; try { raw = localStorage.getItem(KEY); old = E.legacyOf(JSON.parse(localStorage.getItem(OLD) || 'null')); } catch (e) { /* stockage indisponible */ }
  if (raw) { try { S = E.load(raw); } catch (e) { broken = true; try { localStorage.setItem(KEY + '-illisible', raw); } catch (e2) { /* ignoré */ } } }
  const fresh = !S; if (fresh) S = E.newState(); if (old > S.legacy) S.legacy = old;
  setTab('home'); last = performance.now(); render(); if (fresh) openSheet('intro'); if (broken) toast('Sauvegarde illisible, mise de côté. Nouvelle partie.');
  if (fresh) stamp(); else welcome();
  setInterval(loop, 200);
})();
