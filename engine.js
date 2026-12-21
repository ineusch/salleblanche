/* Salle Blanche : moteur de jeu pur (aucune dépendance au DOM). */
(function (root) {
  'use strict';

  var BASE_SUPPLY = 8;   // kW fournis par le local technique de départ
  var BASE_COOL = 8;     // kW de refroidissement de départ
  var ENERGY_PRICE = 0.006; // € par kW·s consommé
  var PRICE_BASE = 0.3;    // € par unité de calcul vendue
  var TIER_BONUS = 0.05;   // +5 % de revenus par Tier
  var BOOST_MULT = 3;
  var ACH_BONUS = 0.02;   // +2 % de revenus par succès
  var START_CASH = 15;
  var BASE_SLOTS = 96;   // baies disponibles pour les serveurs
  var BASE_INFRA_SLOTS = 64; // emplacements pour l'énergie, et autant pour le froid

  var BUILDINGS = [
    // Calcul
    { id: 'srv1', g: 'compute', name: 'Serveur 1U', desc: 'Un lame de plus dans la baie.', base: 15, grow: 1.15, calc: 1, kw: 1 },
    { id: 'srv2', g: 'compute', name: 'Nœud GPU', desc: 'Accélérateurs pour l\u2019inférence.', base: 300, grow: 1.15, calc: 14, kw: 10 },
    { id: 'srv3', g: 'compute', name: 'Cluster IA', desc: 'Entraînement de modèles de fondation.', base: 6000, grow: 1.15, calc: 200, kw: 100 },
    { id: 'srv4', g: 'compute', name: 'Baie exascale', desc: 'Interconnexion dense, un rack, une petite ville.', base: 120000, grow: 1.15, calc: 3000, kw: 1000 },
    { id: 'srv5', g: 'compute', name: 'Processeur quantique', desc: 'Cryogénie incluse, rendement spéculatif.', base: 3000000, grow: 1.15, calc: 50000, kw: 10000 },
    // Énergie
    { id: 'pw1', g: 'power', name: 'Raccordement basse tension', desc: 'Une ligne de plus sur le tableau.', base: 40, grow: 1.13, kw: 6 },
    { id: 'pw2', g: 'power', name: 'Panneaux solaires', desc: 'Toiture et ombrières de parking.', base: 800, grow: 1.13, kw: 100 },
    { id: 'pw3', g: 'power', name: 'Poste haute tension', desc: 'Raccordement direct au réseau 20 kV.', base: 15000, grow: 1.13, kw: 1500 },
    { id: 'pw4', g: 'power', name: 'Turbine à gaz', desc: 'Production sur site, bruyante.', base: 300000, grow: 1.13, kw: 25000 },
    { id: 'pw5', g: 'power', name: 'Mini-réacteur SMR', desc: 'Puissance stable, dossier réglementaire épais.', base: 6000000, grow: 1.13, kw: 400000 },
    // Refroidissement
    { id: 'cl1', g: 'cool', name: 'Ventilateurs', desc: 'Brasser l\u2019air, tout simplement.', base: 30, grow: 1.13, kw: 5 },
    { id: 'cl2', g: 'cool', name: 'Climatisation de salle', desc: 'Groupes froids et faux plancher.', base: 700, grow: 1.13, kw: 80 },
    { id: 'cl3', g: 'cool', name: 'Free cooling', desc: 'Utiliser l\u2019air extérieur quand il est froid.', base: 12000, grow: 1.13, kw: 1200 },
    { id: 'cl4', g: 'cool', name: 'Refroidissement liquide', desc: 'Plaques froides directement sur les puces.', base: 250000, grow: 1.13, kw: 20000 },
    { id: 'cl5', g: 'cool', name: 'Immersion diphasique', desc: 'Les serveurs baignent dans un fluide qui bout.', base: 5000000, grow: 1.13, kw: 300000 }
  ];

  var UPGRADES = [
    { id: 'u_srv1', name: 'Firmware optimisé', eff: 'Serveurs 1U ×2', cost: 300, req: [{ b: 'srv1', n: 10 }], fx: { bld: { srv1: 2 } } },
    { id: 'u_auto', name: 'Planificateur de jobs', eff: '1 job automatique par seconde', cost: 1500, req: [{ clicks: 20 }], fx: { auto: 1 } },
    { id: 'u_oc', name: 'Overclocking', eff: 'Calcul total ×1,25', cost: 2000, req: [{ b: 'srv1', n: 15 }], fx: { compute: 1.25 } },
    { id: 'u_psu', name: 'Alimentations Titanium', eff: 'Consommation des serveurs −15 %', cost: 4000, req: [{ earned: 2500 }], fx: { demand: 0.85 } },
    { id: 'u_aisle', name: 'Allées froides et chaudes', eff: 'Refroidissement +30 %', cost: 3000, req: [{ b: 'cl1', n: 5 }], fx: { cool: 1.3 } },
    { id: 'u_sla', name: 'Contrats SLA', eff: 'Prix du calcul +30 %', cost: 5000, req: [{ earned: 3000 }], fx: { price: 1.3 } },
    { id: 'u_srv2', name: 'Pilotes optimisés', eff: 'Nœuds GPU ×2', cost: 6000, req: [{ b: 'srv2', n: 5 }], fx: { bld: { srv2: 2 } } },
    { id: 'u_bulk', name: 'Achats groupés', eff: 'Coût des équipements −10 %', cost: 10000, req: [{ earned: 6000 }], fx: { build: 0.9 } },
    { id: 'u_mon', name: 'Supervision temps réel', eff: 'Calcul total ×1,25', cost: 20000, req: [{ earned: 15000 }], fx: { compute: 1.25 } },
    { id: 'u_ppa', name: 'Contrat énergie verte', eff: 'Facture d\u2019électricité −50 %', cost: 80000, req: [{ earned: 60000 }], fx: { energy: 0.5 } },
    { id: 'u_orch', name: 'Orchestrateur de conteneurs', eff: '+2 jobs automatiques par seconde', cost: 100000, req: [{ up: 'u_auto' }, { earned: 50000 }], fx: { auto: 2 } },
    { id: 'u_srv3', name: 'Modèles distillés', eff: 'Clusters IA ×2', cost: 120000, req: [{ b: 'srv3', n: 5 }], fx: { bld: { srv3: 2 } } },
    { id: 'u_aisle2', name: 'Confinement d\u2019allée', eff: 'Refroidissement +40 %', cost: 200000, req: [{ b: 'cl3', n: 3 }], fx: { cool: 1.4 } },
    { id: 'u_dc', name: 'Distribution en courant continu', eff: 'Consommation des serveurs −20 %', cost: 400000, req: [{ earned: 250000 }], fx: { demand: 0.8 } },
    { id: 'u_sla2', name: 'Contrats grands comptes', eff: 'Prix du calcul +50 %', cost: 500000, req: [{ earned: 300000 }], fx: { price: 1.5 } },
    { id: 'u_bulk2', name: 'Négociation fournisseurs', eff: 'Coût des équipements −10 %', cost: 1000000, req: [{ earned: 500000 }], fx: { build: 0.9 } },
    { id: 'u_srv4', name: 'Interconnexion optique', eff: 'Baies exascale ×2', cost: 2400000, req: [{ b: 'srv4', n: 5 }], fx: { bld: { srv4: 2 } } },
    { id: 'u_oc2', name: 'Calcul distribué', eff: 'Calcul total ×1,5', cost: 20000000, req: [{ earned: 10000000 }], fx: { compute: 1.5 } },
    { id: 'u_sla3', name: 'Marché de l\u2019IA générative', eff: 'Prix du calcul ×2', cost: 50000000, req: [{ earned: 20000000 }], fx: { price: 2 } },
    { id: 'u_srv5', name: 'Correction d\u2019erreurs quantique', eff: 'Processeurs quantiques ×2', cost: 60000000, req: [{ b: 'srv5', n: 3 }], fx: { bld: { srv5: 2 } } },
    { id: 'u_slots1', name: 'Extension de la salle', eff: '+48 baies disponibles', cost: 1000000, req: [{ earned: 300000 }], fx: { slots: 48 } },
    { id: 'u_slots2', name: 'Nouvelle aile du bâtiment', eff: '+96 baies disponibles', cost: 40000000, req: [{ earned: 10000000 }], fx: { slots: 96 } },
    { id: 'u_islots1', name: 'Locaux techniques agrandis', eff: '+32 emplacements pour l\u2019énergie et pour le froid', cost: 600000, req: [{ earned: 250000 }], fx: { infraSlots: 32 } },
    { id: 'u_islots2', name: 'Galerie technique', eff: '+64 emplacements pour l\u2019énergie et pour le froid', cost: 25000000, req: [{ earned: 8000000 }], fx: { infraSlots: 64 } },
    { id: 'u_ab_infra', name: 'Provisionnement automatique', eff: 'Achète seul l\u2019énergie ou le froid qui manque', cost: 150000, req: [{ earned: 100000 }], fx: { abInfra: 1 } },
    { id: 'u_ab_comp', name: 'Autoscaling des serveurs', eff: 'Achète seul les serveurs les plus rentables, infra comprise', cost: 600000, req: [{ earned: 400000 }], fx: { abComp: 1 } },
    { id: 'u_ab_con', name: 'Gestionnaire de contrats', eff: 'Accepte seul les contrats réalisables', cost: 1500000, req: [{ contracts: 3 }], fx: { abCon: 1 } },
    { id: 'u_ab_inc', name: 'Plan de continuité d\u2019activité', eff: 'Règle seul les incidents dès que possible', cost: 2000000, req: [{ events: 3 }], fx: { abInc: 1 } }
  ];

  var byId = {};
  BUILDINGS.forEach(function (b) { byId[b.id] = b; });
  var upById = {};
  UPGRADES.forEach(function (u) { upById[u.id] = u; });

  function newState() {
    return {
      v: 2, cash: START_CASH, earnedRun: 0, earnedAll: 0, owned: {}, ups: {}, tier: 0, prestiges: 0, clicks: 0, boostT: 0, playTime: 0, last: Date.now(),
      ach: {}, stats: { events: 0, contracts: 0, failed: 0 }, end: null,
      inc: null, evIn: 90, auto: { infra: true, comp: true, con: true, inc: true, margin: 0.3 }, autoT: 0,
      con: { active: null, offers: [], offerIn: 30, seq: 0 }
    };
  }

  function mults(s) {
    var m = { compute: 1, price: 1, demand: 1, cool: 1, energy: 1, build: 1, auto: 0, bld: {}, abInfra: 0, abComp: 0, abCon: 0, abInc: 0, slots: BASE_SLOTS, infraSlots: BASE_INFRA_SLOTS };
    for (var id in s.ups) {
      if (!s.ups[id] || !upById[id]) continue;
      var fx = upById[id].fx;
      if (fx.compute) m.compute *= fx.compute;
      if (fx.price) m.price *= fx.price;
      if (fx.demand) m.demand *= fx.demand;
      if (fx.cool) m.cool *= fx.cool;
      if (fx.energy) m.energy *= fx.energy;
      if (fx.build) m.build *= fx.build;
      if (fx.auto) m.auto += fx.auto;
      if (fx.slots) m.slots += fx.slots;
      if (fx.infraSlots) m.infraSlots += fx.infraSlots;
      if (fx.abInfra) m.abInfra = 1;
      if (fx.abComp) m.abComp = 1;
      if (fx.abCon) m.abCon = 1;
      if (fx.abInc) m.abInc = 1;
      if (fx.bld) for (var k in fx.bld) m.bld[k] = (m.bld[k] || 1) * fx.bld[k];
    }
    return m;
  }

  function derive(s) {
    var m = mults(s);
    var compute = 0, demand = 0, supply = BASE_SUPPLY, cool = BASE_COOL * m.cool;
    for (var i = 0; i < BUILDINGS.length; i++) {
      var b = BUILDINGS[i], n = s.owned[b.id] || 0;
      if (!n) continue;
      if (b.g === 'compute') {
        compute += n * b.calc * (m.bld[b.id] || 1);
        demand += n * b.kw * m.demand;
      } else if (b.g === 'power') supply += n * b.kw;
      else cool += n * b.kw * m.cool;
    }
    compute *= m.compute;
    var inc = s.inc && s.inc.t > 0 ? s.inc.id : null;
    var rawSupply = supply, rawCool = cool;   // capacités hors incident (pour l'automatisation)
    // Un incident doit toujours se faire sentir, même avec beaucoup de marge :
    // la capacité tombe sous la demande (rendement plafonné), ou au pire à 60 % / 70 % de la capacité.
    if (inc === 'heat') cool = demand > 0 ? Math.min(cool * 0.6, demand * 0.8) : cool * 0.6;
    if (inc === 'grid') supply = demand > 0 ? Math.min(supply * 0.7, demand * 0.85) : supply * 0.7;
    var pf = demand > 0 ? supply / demand : Infinity;
    var cf = demand > 0 ? cool / demand : Infinity;
    var eff = Math.min(1, pf, cf);
    var bottleneck = null;
    if (eff < 0.9995) bottleneck = pf < cf ? 'power' : (cf < pf ? 'cool' : 'both');
    var achN = Object.keys(s.ach || {}).length;
    var priceMult = m.price * (1 + TIER_BONUS * s.tier) * (1 + ACH_BONUS * achN) * (s.boostT > 0 ? BOOST_MULT : 1) * (inc === 'cyber' ? 0.5 : 1);
    var revenue = compute * eff * priceMult * PRICE_BASE;
    var energyCost = demand * eff * ENERGY_PRICE * m.energy;
    return {
      m: m, compute: compute, demand: demand, supply: supply, cool: cool, rawSupply: rawSupply, rawCool: rawCool, eff: eff, bottleneck: bottleneck,
      priceMult: priceMult, priceBase: m.price * (1 + TIER_BONUS * s.tier) * (1 + ACH_BONUS * achN), incident: inc, achN: achN, revenue: revenue, energyCost: energyCost, net: revenue - energyCost,
      clickValue: priceMult + 0.08 * revenue
    };
  }

  function cost(s, b, n, m) {
    m = m || mults(s);
    var owned = s.owned[b.id] || 0;
    return b.base * Math.pow(b.grow, owned) * (Math.pow(b.grow, n) - 1) / (b.grow - 1) * m.build;
  }

  function maxAfford(s, b, m) {
    m = m || mults(s);
    var owned = s.owned[b.id] || 0;
    var first = b.base * Math.pow(b.grow, owned) * m.build;
    if (s.cash < first) return 0;
    return Math.max(0, Math.floor(Math.log(s.cash * (b.grow - 1) / first + 1) / Math.log(b.grow) + 1e-9));
  }

  function buy(s, id, n) {
    var b = byId[id];
    if (!b || n < 1) return false;
    var c = cost(s, b, n);
    if (c > s.cash + 1e-9) return false;
    var mm = mults(s);
    if (totalOwned(s, b.g) + n > (b.g === 'compute' ? mm.slots : mm.infraSlots)) return false;
    s.cash -= c;
    s.owned[id] = (s.owned[id] || 0) + n;
    return true;
  }

  function reqMet(s, req) {
    for (var i = 0; i < req.length; i++) {
      var r = req[i];
      if (r.b && (s.owned[r.b] || 0) < r.n) return false;
      if (r.earned && s.earnedRun < r.earned) return false;
      if (r.clicks && s.clicks < r.clicks) return false;
      if (r.up && !s.ups[r.up]) return false;
      if (r.contracts && s.stats.contracts < r.contracts) return false;
      if (r.events && s.stats.events < r.events) return false;
    }
    return true;
  }

  function buyUpgrade(s, id) {
    var u = upById[id];
    if (!u || s.ups[id] || !reqMet(s, u.req) || s.cash < u.cost) return false;
    s.cash -= u.cost;
    s.ups[id] = true;
    return true;
  }

  function click(s) {
    var d = derive(s);
    s.cash += d.clickValue;
    s.earnedRun += d.clickValue;
    s.earnedAll += d.clickValue;
    s.clicks++;
    return d.clickValue;
  }

  /* ---------- Succès ---------- */
  function totalOwned(s, group) {
    var n = 0;
    BUILDINGS.forEach(function (b) { if (!group || b.g === group) n += s.owned[b.id] || 0; });
    return n;
  }
  var ACHIEVEMENTS = [
    { id: 'a_click', name: 'Doigts de fée', desc: 'Lancer 50 jobs à la main', icon: 'job', test: function (s) { return s.clicks >= 50; } },
    { id: 'a_rack', name: 'Première baie', desc: 'Posséder 10 serveurs', icon: 'srv1', test: function (s) { return totalOwned(s, 'compute') >= 10; } },
    { id: 'a_full', name: 'Salle comble', desc: 'Posséder 100 serveurs', icon: 'srv4', test: function (s) { return totalOwned(s, 'compute') >= 100; } },
    { id: 'a_gpu', name: 'Passage au GPU', desc: 'Acheter un nœud GPU', icon: 'srv2', test: function (s) { return (s.owned.srv2 || 0) >= 1; } },
    { id: 'a_ai', name: 'L\u2019IA, ça chauffe', desc: 'Acheter un cluster IA', icon: 'srv3', test: function (s) { return (s.owned.srv3 || 0) >= 1; } },
    { id: 'a_quant', name: 'Superposition', desc: 'Acheter un processeur quantique', icon: 'srv5', test: function (s) { return (s.owned.srv5 || 0) >= 1; } },
    { id: 'a_sun', name: 'Énergie solaire', desc: 'Installer des panneaux solaires', icon: 'pw2', test: function (s) { return (s.owned.pw2 || 0) >= 1; } },
    { id: 'a_smr', name: 'Atome et bits', desc: 'Raccorder un mini-réacteur', icon: 'pw5', test: function (s) { return (s.owned.pw5 || 0) >= 1; } },
    { id: 'a_dip', name: 'Bain de jouvence', desc: 'Installer l\u2019immersion diphasique', icon: 'cl5', test: function (s) { return (s.owned.cl5 || 0) >= 1; } },
    { id: 'a_k', name: 'Premier millier', desc: 'Gagner 1 000 € au total', icon: 'coin', test: function (s) { return s.earnedAll >= 1e3; } },
    { id: 'a_m', name: 'Millionnaire', desc: 'Gagner 1 M € au total', icon: 'coin', test: function (s) { return s.earnedAll >= 1e6; } },
    { id: 'a_b', name: 'Milliardaire', desc: 'Gagner 1 Md € au total', icon: 'coin', test: function (s) { return s.earnedAll >= 1e9; } },
    { id: 'a_cool', name: 'Sang-froid', desc: 'Tenir 100 % de rendement avec 1 MW de charge', icon: 'cl1', test: function (s, d) { return d.demand >= 1000 && d.eff >= 0.9995; } },
    { id: 'a_rd', name: 'R&D', desc: 'Terminer 10 recherches', icon: 'rech', test: function (s) { return Object.keys(s.ups).length >= 10; } },
    { id: 'a_crisis', name: 'Gestionnaire de crise', desc: 'Régler 5 incidents', icon: 'warn', test: function (s) { return s.stats.events >= 5; } },
    { id: 'a_con', name: 'Fournisseur de confiance', desc: 'Remplir 5 contrats', icon: 'doc', test: function (s) { return s.stats.contracts >= 5; } },
    { id: 'a_con2', name: 'Grand compte', desc: 'Remplir 25 contrats', icon: 'doc', test: function (s) { return s.stats.contracts >= 25; } },
    { id: 'a_t1', name: 'Certifié Tier I', desc: 'Migrer vers un nouveau campus', icon: 'campus', test: function (s) { return s.tier >= 1; } },
    { id: 'a_t5', name: 'Certifié Tier V', desc: 'Cumuler 5 Tiers', icon: 'campus', test: function (s) { return s.tier >= 5; } },
    { id: 'a_auto', name: 'Salle pilotée', desc: 'Débloquer une automatisation', icon: 'auto', test: function (s, d) { return d.m.abInfra + d.m.abComp + d.m.abCon + d.m.abInc >= 1; } }
  ];
  var achById = {};
  ACHIEVEMENTS.forEach(function (a) { achById[a.id] = a; });

  function checkAch(s, d) {
    var got = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      if (!s.ach[a.id] && a.test(s, d)) { s.ach[a.id] = true; got.push(a); push(s, { t: 'ach', id: a.id }); }
    }
    return got;
  }

  /* ---------- Messages vers l'interface (non sauvegardés) ---------- */
  function push(s, msg) { (s._q = s._q || []).push(msg); }
  function drain(s) { var q = s._q || []; s._q = []; return q; }

  /* ---------- Incidents et pic de demande ---------- */
  var INCIDENTS = {
    heat: { name: 'Canicule', text: 'Refroidissement réduit : rendement limité à 80 %', fix: 'Refroidissement d\u2019urgence' },
    grid: { name: 'Coupure réseau', text: 'Énergie réduite : rendement limité à 85 %', fix: 'Groupes électrogènes' },
    cyber: { name: 'Cyberattaque', text: 'Revenus −50 %', fix: 'Isolement et restauration' }
  };
  var INC_DURATION = 45;

  function spawnEvent(s) {
    var d = derive(s);
    if (Math.random() < 0.4) { s._offer = 15; push(s, { t: 'offer' }); return; }
    if (!(d.demand > 0) || !(d.net > 0)) { s.evIn = 15; return; }   // rien à perturber
    var ids = ['heat', 'grid', 'cyber'];
    var id = ids[Math.floor(Math.random() * ids.length)];
    var base = Math.max(0, d.net);
    s.inc = { id: id, t: INC_DURATION, cost: Math.max(25, Math.round(base * 30)) };
    push(s, { t: 'incident', id: id });
  }

  function resolveIncident(s) {
    if (!s.inc || s.inc.t <= 0 || s.cash < s.inc.cost) return false;
    s.cash -= s.inc.cost;
    s.inc = null;
    s.stats.events++;
    return true;
  }

  function takeBoost(s) {
    if (!(s._offer > 0)) return false;
    s._offer = 0;
    s.boostT = Math.max(s.boostT, 30);
    return true;
  }

  /* ---------- Contrats clients ---------- */
  var CLIENTS = ['Banque Lumière', 'Mairie de Pont-sur-Cloud', 'Studio Pixelor', 'Cabinet Juriscale', 'Laboratoire Genomix', 'Chaîne Streamline', 'Assurances Ombrelle', 'Logistique Transvolt', 'Observatoire Astrolab', 'Marketplace Bazarium'];

  function makeOffer(s, d) {
    var rate = d.compute * d.eff;
    if (rate < 5) return null;
    var dur = [60, 120, 180][Math.floor(Math.random() * 3)];
    var minRate = rate * (1.25 + Math.random() * 0.5);
    var reward = minRate * PRICE_BASE * d.priceBase * dur * 0.8;
    s.con.seq++;
    return { id: s.con.seq, client: CLIENTS[Math.floor(Math.random() * CLIENTS.length)], minRate: minRate, dur: dur, reward: reward, exp: 150 };
  }

  function acceptContract(s, id) {
    if (s.con.active) return false;
    var i = -1;
    for (var k = 0; k < s.con.offers.length; k++) if (s.con.offers[k].id === id) i = k;
    if (i < 0) return false;
    var o = s.con.offers.splice(i, 1)[0];
    s.con.active = { client: o.client, minRate: o.minRate, dur: o.dur, reward: o.reward, ok: 0, left: o.dur * 2.2 };
    return true;
  }

  function stepContracts(s, d, dt) {
    var c = s.con;
    c.offers.forEach(function (o) { o.exp -= dt; });
    c.offers = c.offers.filter(function (o) { return o.exp > 0; });
    if (c.offers.length < 3) {
      c.offerIn -= dt;
      if (c.offerIn <= 0) {
        var o = makeOffer(s, d);
        if (o) { c.offers.push(o); push(s, { t: 'contract-offer' }); }
        c.offerIn = 25 + Math.random() * 25;
      }
    }
    var a = c.active;
    if (a) {
      a.left -= dt;
      if (d.compute * d.eff >= a.minRate) a.ok += dt;
      if (a.ok >= a.dur) {
        s.cash += a.reward; s.earnedRun += a.reward; s.earnedAll += a.reward;
        s.stats.contracts++;
        push(s, { t: 'contract-done', client: a.client, reward: a.reward });
        c.active = null;
      } else if (a.left <= 0) {
        s.stats.failed++;
        push(s, { t: 'contract-fail', client: a.client });
        c.active = null;
      }
    }
    if (!c.active && d.m.abCon && s.auto.con) {
      for (var i = 0; i < c.offers.length; i++) {
        if (c.offers[i].minRate <= d.compute * d.eff * 0.98) { acceptContract(s, c.offers[i].id); break; }
      }
    }
  }

  /* ---------- Remplacement d'équipements (serveurs, énergie, froid) ---------- */
  var COMPUTE = BUILDINGS.filter(function (x) { return x.g === 'compute'; });
  var BY_GROUP = { compute: COMPUTE, power: BUILDINGS.filter(function (x) { return x.g === 'power'; }), cool: BUILDINGS.filter(function (x) { return x.g === 'cool'; }) };
  function upgradeInfo(s, toId, m) {
    m = m || mults(s);
    var to = byId[toId]; if (!to) return null;
    var list = BY_GROUP[to.g], j = list.indexOf(to), i;
    if (j < 1) return null;
    var from = null;
    for (i = 0; i < j; i++) if ((s.owned[list[i].id] || 0) > 0) { from = list[i]; break; }
    if (!from) return null;
    var pNew = cost(s, to, 1, m);
    var full = totalOwned(s, to.g) >= (to.g === 'compute' ? m.slots : m.infraSlots);
    var c;
    if (full) {
      // Local plein : acheter est impossible, la mise à niveau se fait sur place (baie, câblage et
      // refroidissement existent déjà) : 60 % du prix neuf, reprise de l'ancien matériel comprise.
      c = 0.6 * pNew;
    } else {
      // Il reste de la place : reprise à 50 % du dernier prix payé pour l'ancien, jamais sous 50 % du neuf.
      var lastPaid = from.base * Math.pow(from.grow, (s.owned[from.id] || 1) - 1) * m.build;
      c = Math.max(0.5 * pNew, pNew - 0.5 * lastPaid);
    }
    return { from: from, to: to, cost: Math.max(1, c), full: full };
  }
  function upgrade(s, toId) {
    var u = upgradeInfo(s, toId);
    if (!u || s.cash < u.cost) return false;
    s.cash -= u.cost;
    s.owned[u.from.id]--;
    if (!s.owned[u.from.id]) delete s.owned[u.from.id];
    s.owned[toId] = (s.owned[toId] || 0) + 1;
    return true;
  }

  /* ---------- Automatisation ---------- */
  function autoStep(s, d) {
    var m = d.m, did = false, i, b, c;
    var mg = typeof s.auto.margin === 'number' ? s.auto.margin : 0.3;
    var infraAuto = !!(m.abInfra && s.auto.infra);
    if (m.abInc && s.auto.inc && s.inc && s.inc.t > 0 && s.cash >= s.inc.cost) { resolveIncident(s); did = true; }

    // Groupe d'infra qui manque pour absorber `extra` kW de plus en gardant la marge demandée
    function lacking(extra) {
      var dem = d.demand + extra;
      var pOK = dem <= d.rawSupply * (1 - mg) + 1e-9, cOK = dem <= d.rawCool * (1 - mg) + 1e-9;
      if (pOK && cOK) return null;
      return dem / d.rawSupply >= dem / d.rawCool ? 'power' : 'cool';
    }
    // Renvoie une action d'infra pour le groupe : achat s'il reste de la place, remplacement sinon
    function infraAct(group) {
      var list = BY_GROUP[group], k, x, kwMul = group === 'cool' ? m.cool : 1;
      if (totalOwned(s, group) < m.infraSlots) {
        var best = null, bestR = Infinity;
        for (k = 0; k < list.length; k++) {
          x = list[k];
          var cx = cost(s, x, 1, m), r = cx / (x.kw * kwMul);
          if (cx <= s.cash * 0.3 && r < bestR) { bestR = r; best = x; }
        }
        return best ? function () { buy(s, best.id, 1); } : null;
      }
      var up = null, bestS = 0;
      for (k = 1; k < list.length; k++) {
        var info = upgradeInfo(s, list[k].id, m);
        if (!info || info.cost > s.cash * 0.3) continue;
        var gain = (list[k].kw - info.from.kw) * kwMul;
        if (gain <= 0) continue;
        if (gain / info.cost > bestS) { bestS = gain / info.cost; up = list[k]; }
      }
      return up ? function () { upgrade(s, up.id); } : null;
    }

    // 1) Infrastructure : rétablit la marge (ou lève un goulot)
    if (infraAuto) {
      var g = lacking(0);
      if (g) { var act = infraAct(g); if (act) { act(); return true; } }
    }

    // 2) Serveurs : achat tant qu'il reste des baies, remplacement quand la salle est pleine
    if (m.abComp && s.auto.comp && d.eff >= 0.995) {
      var cp = Infinity, cc = Infinity;
      for (i = 0; i < BUILDINGS.length; i++) {
        b = BUILDINGS[i];
        if (b.g === 'power') cp = Math.min(cp, cost(s, b, 1, m) / b.kw);
        else if (b.g === 'cool') cc = Math.min(cc, cost(s, b, 1, m) / (b.kw * m.cool));
      }
      var full = totalOwned(s, 'compute') >= m.slots;
      var horizon = Math.max(s.cash, d.net * 180), target = null, tCost = 0, tExtra = 0, bestScore = 0, u;
      // Les baies sont rares : une fois la salle à moitié pleine, on n'y met plus de petit serveur
      // quand un modèle plus puissant est à portée (moins de ~3 min de revenus).
      var minTier = 0;
      if (!full && totalOwned(s, 'compute') >= 0.4 * m.slots) {
        for (i = COMPUTE.length - 1; i > 0; i--) {
          b = COMPUTE[i];
          if ((s.owned[b.id] > 0 || s.earnedRun >= b.base * 0.35) && cost(s, b, 1, m) <= horizon) { minTier = i; break; }
        }
      }
      for (i = minTier; i < COMPUTE.length; i++) {
        b = COMPUTE[i];
        var gain, extra, price;
        if (full) {
          u = upgradeInfo(s, b.id, m); if (!u) continue;
          price = u.cost;
          gain = (b.calc * (m.bld[b.id] || 1) - u.from.calc * (m.bld[u.from.id] || 1)) * m.compute;
          extra = (b.kw - u.from.kw) * m.demand;
        } else {
          if (!(s.owned[b.id] > 0 || s.earnedRun >= b.base * 0.35)) continue;
          price = cost(s, b, 1, m);
          gain = b.calc * (m.bld[b.id] || 1) * m.compute;
          extra = b.kw * m.demand;
        }
        if (price > horizon || gain <= 0) continue;
        if (!infraAuto && lacking(extra)) continue;
        var score = gain / (price + Math.max(0, extra) * (cp + cc));
        if (score > bestScore) { bestScore = score; target = b; tCost = price; tExtra = extra; }
      }
      if (target) {
        var need = lacking(tExtra);
        if (need) {
          if (infraAuto) { var act2 = infraAct(need); if (act2) { act2(); did = true; } }
        } else if (s.cash >= tCost * 1.5) {
          if (full) upgrade(s, target.id); else buy(s, target.id, 1);
          did = true;
        }
      }
    }
    return did;
  }

  /* ---------- Boucle ---------- */
  function step(s, dt, d) {
    var gain = (d.net + d.m.auto * d.clickValue) * dt;
    s.cash += gain;
    s.earnedRun += Math.max(0, gain);
    s.earnedAll += Math.max(0, gain);
    s.boostT = Math.max(0, s.boostT - dt);
    s.playTime += dt;
    if (s._offer > 0) s._offer = Math.max(0, s._offer - dt);
    if (s.inc) { s.inc.t -= dt; if (s.inc.t <= 0) s.inc = null; }
  }

  function tick(s, dt) {
    var d = derive(s);
    step(s, dt, d);
    // Événements
    s.evIn -= dt;
    if (s.evIn <= 0) {
      if (s.earnedRun >= 400 && !s.inc && !(s._offer > 0)) { spawnEvent(s); s.evIn = 80 + Math.random() * 90; }
      else s.evIn = 15;
    }
    stepContracts(s, d, dt);
    s.autoT += dt;
    if (s.autoT >= 1) { s.autoT = 0; autoStep(s, d); }
    checkAch(s, d);
    return d;
  }

  function click(s) {
    var d = derive(s);
    s.cash += d.clickValue;
    s.earnedRun += d.clickValue;
    s.earnedAll += d.clickValue;
    s.clicks++;
    return d.clickValue;
  }

  function offline(s, secs) {
    secs = Math.min(secs, 6 * 3600);
    var d = derive(s);
    var gain = (d.net + d.m.auto * d.clickValue) * secs * 0.5;
    s.cash += gain;
    s.earnedRun += Math.max(0, gain);
    s.earnedAll += Math.max(0, gain);
    s.boostT = 0; s.inc = null; s._offer = 0;
    s.con.active = null; s.con.offers = [];
    return gain;
  }

  function prestigeGain(s) {
    return Math.floor(Math.cbrt(s.earnedRun / 2e6));
  }

  function prestige(s) {
    var g = prestigeGain(s);
    if (g < 1) return 0;
    s.tier += g;
    s.prestiges++;
    s.cash = START_CASH;
    s.earnedRun = 0;
    s.owned = {};
    s.ups = {};
    s.boostT = 0;
    s.inc = null; s._offer = 0;
    s.con = { active: null, offers: [], offerIn: 30, seq: s.con.seq };
    s.evIn = 90;
    return g;
  }

  /* ---------- Projet final ---------- */
  var HORIZON = { cost: 1e11, req: 2e10 };
  function horizonInfo(s) {
    return { cost: HORIZON.cost, req: HORIZON.req, unlocked: s.earnedAll >= HORIZON.req, done: !!s.end, affordable: s.earnedAll >= HORIZON.req && s.cash >= HORIZON.cost };
  }
  function buyHorizon(s) {
    if (s.end || s.earnedAll < HORIZON.req || s.cash < HORIZON.cost) return false;
    s.cash -= HORIZON.cost;
    s.end = { at: Date.now(), playTime: s.playTime, prestiges: s.prestiges, earnedAll: s.earnedAll, ach: Object.keys(s.ach).length, contracts: s.stats.contracts, events: s.stats.events, clicks: s.clicks };
    return true;
  }

  /* Ordre de progression, pour la synchronisation entre appareils. */
  function progress(s) { return [s.prestiges || 0, s.earnedAll || 0]; }
  function isAhead(a, b) { var pa = progress(a), pb = progress(b); return pa[0] !== pb[0] ? pa[0] > pb[0] : pa[1] > pb[1]; }

  function serialize(s) {
    s.last = Date.now();
    return JSON.stringify(s, function (k, v) { return k.charAt(0) === '_' ? undefined : v; });
  }

  function load(raw) {
    var ns = newState();
    if (!raw) return ns;
    var o;
    try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return ns; }
    if (!o || typeof o !== 'object') return ns;
    ['cash', 'earnedRun', 'earnedAll', 'tier', 'prestiges', 'clicks', 'boostT', 'playTime', 'last', 'evIn', 'autoT'].forEach(function (k) {
      if (typeof o[k] === 'number' && isFinite(o[k]) && o[k] >= 0) ns[k] = o[k];
    });
    if (o.owned) for (var id in o.owned) if (byId[id] && o.owned[id] > 0 && isFinite(o.owned[id])) ns.owned[id] = Math.floor(o.owned[id]);
    if (o.ups) for (var u in o.ups) if (upById[u] && o.ups[u]) ns.ups[u] = true;
    if (o.end && typeof o.end === 'object' && isFinite(o.end.at)) {
      ns.end = { at: +o.end.at, playTime: +o.end.playTime || 0, prestiges: +o.end.prestiges || 0, earnedAll: +o.end.earnedAll || 0, ach: +o.end.ach || 0, contracts: +o.end.contracts || 0, events: +o.end.events || 0, clicks: +o.end.clicks || 0 };
    }
    if (o.ach) for (var a in o.ach) if (achById[a] && o.ach[a]) ns.ach[a] = true;
    if (o.stats) ['events', 'contracts', 'failed'].forEach(function (k) { if (typeof o.stats[k] === 'number' && o.stats[k] >= 0) ns.stats[k] = Math.floor(o.stats[k]); });
    if (o.auto) { ['infra', 'comp', 'con', 'inc'].forEach(function (k) { if (typeof o.auto[k] === 'boolean') ns.auto[k] = o.auto[k]; }); if (typeof o.auto.margin === 'number' && o.auto.margin >= 0 && o.auto.margin <= 0.6) ns.auto.margin = o.auto.margin; }
    if (o.inc && INCIDENTS[o.inc.id] && o.inc.t > 0) ns.inc = { id: o.inc.id, t: +o.inc.t, cost: +o.inc.cost || 25 };
    if (o.con) {
      if (typeof o.con.seq === 'number') ns.con.seq = o.con.seq;
      if (typeof o.con.offerIn === 'number') ns.con.offerIn = o.con.offerIn;
      var okc = function (c) { return c && isFinite(c.minRate) && isFinite(c.dur) && isFinite(c.reward); };
      if (o.con.active && okc(o.con.active)) ns.con.active = { client: String(o.con.active.client), minRate: +o.con.active.minRate, dur: +o.con.active.dur, reward: +o.con.active.reward, ok: +o.con.active.ok || 0, left: +o.con.active.left || 0 };
      if (Array.isArray(o.con.offers)) o.con.offers.forEach(function (c) { if (okc(c) && ns.con.offers.length < 3) ns.con.offers.push({ id: +c.id || 0, client: String(c.client), minRate: +c.minRate, dur: +c.dur, reward: +c.reward, exp: +c.exp || 60 }); });
    }
    return ns;
  }

  root.Engine = {
    BUILDINGS: BUILDINGS, UPGRADES: UPGRADES, ACHIEVEMENTS: ACHIEVEMENTS, INCIDENTS: INCIDENTS, byId: byId, upById: upById, achById: achById,
    TIER_BONUS: TIER_BONUS, BOOST_MULT: BOOST_MULT, ACH_BONUS: ACH_BONUS, INC_DURATION: INC_DURATION,
    newState: newState, mults: mults, derive: derive, cost: cost, maxAfford: maxAfford, buy: buy,
    reqMet: reqMet, buyUpgrade: buyUpgrade, click: click, tick: tick, offline: offline,
    prestigeGain: prestigeGain, prestige: prestige, serialize: serialize, load: load, HORIZON: HORIZON, horizonInfo: horizonInfo, buyHorizon: buyHorizon,
    resolveIncident: resolveIncident, upgradeInfo: upgradeInfo, upgrade: upgrade, takeBoost: takeBoost, acceptContract: acceptContract, drain: drain, isAhead: isAhead, totalOwned: totalOwned
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
