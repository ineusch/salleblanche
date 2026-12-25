/* Salle Blanche 3 : moteur pur (aucune dépendance au DOM). */
(function (root) {
  'use strict';
  const FAM = ['web', 'sto', 'ia', 'sci'];
  const FAMILIES = {
    web: { name: 'Web', long: 'Web', price: 0.30, desc: 'Sites et applis. Polyvalent.' },
    sto: { name: 'Stockage', long: 'Stockage', price: 0.22, desc: 'Peu gourmand en énergie, payé moins cher.' },
    ia: { name: 'IA', long: 'IA', price: 0.55, desc: 'Très bien payé, consomme et chauffe beaucoup.' },
    sci: { name: 'Science', long: 'Calcul scientifique', price: 0.42, desc: 'Bien payé, consommation moyenne.' }
  };
  // rep : niveau de réputation qui débloque le modèle
  const SERVERS = [
    { id: 'web1', f: 'web', gen: 1, name: 'Serveur 1U', cost: 15, cap: 1, kw: 1, ch: 1, rep: 0 },
    { id: 'web2', f: 'web', gen: 2, name: 'Lame haute densité', cost: 260, cap: 9, kw: 7, ch: 1, rep: 0, earned: 250 },
    { id: 'web3', f: 'web', gen: 3, name: 'Châssis microservices', cost: 26000, cap: 260, kw: 150, ch: 2, rep: 6 },
    { id: 'web4', f: 'web', gen: 4, name: 'Baie hyperconvergée', cost: 1500000, cap: 6500, kw: 2800, ch: 2, rep: 14 },
    { id: 'sto1', f: 'sto', gen: 1, name: 'Baie de disques', cost: 420, cap: 20, kw: 4, ch: 2, rep: 0 },
    { id: 'sto2', f: 'sto', gen: 2, name: 'Baie NVMe', cost: 24000, cap: 520, kw: 80, ch: 2, rep: 7 },
    { id: 'sto3', f: 'sto', gen: 3, name: 'Stockage objet', cost: 1400000, cap: 13000, kw: 1500, ch: 2, rep: 15 },
    { id: 'ia1', f: 'ia', gen: 1, name: 'Nœud GPU', cost: 900, cap: 14, kw: 22, ch: 2, rep: 0 },
    { id: 'ia2', f: 'ia', gen: 2, name: 'Cluster IA', cost: 45000, cap: 330, kw: 380, ch: 2, rep: 8 },
    { id: 'ia3', f: 'ia', gen: 3, name: 'Usine à modèles', cost: 2600000, cap: 8000, kw: 7000, ch: 2, rep: 16 },
    { id: 'sci1', f: 'sci', gen: 1, name: 'Nœud HPC', cost: 700, cap: 12, kw: 12, ch: 2, rep: 0 },
    { id: 'sci2', f: 'sci', gen: 2, name: 'Supercalculateur', cost: 36000, cap: 290, kw: 220, ch: 2, rep: 9 },
    { id: 'sci3', f: 'sci', gen: 3, name: 'Baie exascale', cost: 2000000, cap: 7000, kw: 4200, ch: 2, rep: 17 }
  ];
  // carbon : part carbonée (null = dépend du réseau local) ; price : prix relatif de l'électricité produite
  const INFRA = [
    { id: 'pw1', g: 'power', name: 'Raccordement basse tension', cost: 40, kw: 6, carbon: null, price: 1, rep: 0 },
    { id: 'pw2', g: 'power', name: 'Panneaux solaires', cost: 900, kw: 60, carbon: 0, price: 0.1, rep: 0, earned: 400 },
    { id: 'pw3', g: 'power', name: 'Poste haute tension', cost: 24000, kw: 900, carbon: null, price: 0.9, rep: 4 },
    { id: 'pw4', g: 'power', name: 'Turbine à gaz', cost: 230000, kw: 10000, carbon: 1, price: 0.5, rep: 9 },
    { id: 'pw5', g: 'power', name: 'Mini-réacteur SMR', cost: 5000000, kw: 90000, carbon: 0.03, price: 0.6, rep: 14 },
    { id: 'cl1', g: 'cool', name: 'Ventilateurs', cost: 30, kw: 5, ovh: 0.6, rep: 0 },
    { id: 'cl2', g: 'cool', name: 'Climatisation de salle', cost: 800, kw: 60, ovh: 0.5, rep: 0, earned: 400 },
    { id: 'cl3', g: 'cool', name: 'Free cooling', cost: 21000, kw: 900, ovh: 0.2, rep: 4 },
    { id: 'cl4', g: 'cool', name: 'Refroidissement liquide', cost: 260000, kw: 10000, ovh: 0.12, rep: 9 },
    { id: 'cl5', g: 'cool', name: 'Immersion diphasique', cost: 4500000, kw: 80000, ovh: 0.05, rep: 14 }
  ];
  const GROW = 1.10, GROW_I = 1.10;
  const byId = {};
  SERVERS.forEach(b => { b.g = 'srv'; byId[b.id] = b; });
  INFRA.forEach(b => { byId[b.id] = b; });

  const SITES = {
    home: { name: 'Salle d\u2019origine', desc: '', grid: 0.4, bill: 1, slots: 1, cool: 1, solar: 1, con: 1, heat: 1, pue: 1 },
    paris: { name: 'Paris', plus: 'Énergie nucléaire peu chère et décarbonée. Contrats +15 %.', minus: 'Foncier cher : 15 % de baies en moins.', grid: 0.05, bill: 0.7, slots: 0.85, cool: 1, solar: 1, con: 1.15, heat: 1, pue: 1 },
    norway: { name: 'Norvège', plus: 'Hydroélectricité propre, froid naturel +40 %, canicules rares.', minus: 'Loin des clients : contrats \u221212 %.', grid: 0.03, bill: 0.8, slots: 1, cool: 1.4, solar: 0.5, con: 0.88, heat: 0.3, pue: 0.6 },
    andalusia: { name: 'Andalousie', plus: 'Solaire ×3 et grands terrains : +20 % de baies.', minus: 'Pannes de froid trois fois plus fréquentes.', grid: 0.35, bill: 1, slots: 1.2, cool: 1, solar: 3, con: 1, heat: 3, pue: 1.2 }
  };

  // alt : recherche concurrente. Choisir l'une ferme l'autre.
  const RES = [
    { id: 'firm', ch: 1, name: 'Firmware optimisé', eff: 'Capacité Web +50 %', cost: 180, fx: { fam: { web: 1.5 } } },
    { id: 'job', ch: 1, name: 'Planificateur de jobs', eff: 'Lance un job par seconde', cost: 350, fx: { job: 1 } },
    { id: 'aisle', ch: 1, name: 'Allées froides et chaudes', eff: 'Refroidissement +30 %', cost: 900, fx: { cool: 1.3 } },
    { id: 'psu', ch: 1, name: 'Alimentations Titanium', eff: 'Consommation des serveurs \u221212 %', cost: 1800, fx: { kw: 0.88 } },
    { id: 'rack1', ch: 1, name: 'Agrandir la salle', eff: '+12 baies', cost: 3500, fx: { slots: 12 } },
    { id: 'abinf', ch: 1, name: 'Provisionnement automatique', eff: 'Maintient seul la marge d\u2019énergie et de froid', cost: 5000, fx: { abInf: 1 } },
    { id: 'vol', ch: 2, rep: 4, alt: 'lux', doc: 'Politique commerciale', name: 'Vendre du volume', eff: 'Marché libre 30 % plus profond', cost: 15000, fx: { depth: 1.3 } },
    { id: 'lux', ch: 2, rep: 4, alt: 'vol', doc: 'Politique commerciale', name: 'Haut de gamme', eff: 'Contrats payés 20 % de plus', cost: 15000, fx: { con: 1.2 } },
    { id: 'con4', ch: 2, rep: 3, name: 'Service client', eff: '1 contrat simultané de plus', cost: 12000, fx: { cslots: 1 } },
    { id: 'rack2', ch: 2, rep: 3, name: 'Deuxième salle', eff: '+20 baies', cost: 30000, fx: { slots: 20 } },
    { id: 'isl1', ch: 2, rep: 4, name: 'Locaux techniques agrandis', eff: '+15 emplacements d\u2019énergie et de froid', cost: 40000, fx: { islots: 15 } },
    { id: 'virt', ch: 2, rep: 5, name: 'Virtualisation', eff: 'Capacité de tous les serveurs +25 %', cost: 80000, fx: { cap: 1.25 } },
    { id: 'sales', ch: 2, rep: 4, name: 'Force de vente', eff: 'Deux fois plus de demandes clients, et des contrats à la taille de votre capacité libre', cost: 100000, fx: { sales: 1 } },
    { id: 'ppa', ch: 2, rep: 6, name: 'Contrat énergie verte', eff: 'Facture \u221225 %, réseau 70 % moins carboné', cost: 150000, fx: { bill: 0.75, green: 0.3 } },
    { id: 'bulk', ch: 2, rep: 7, name: 'Achats groupés', eff: 'Équipements \u221212 %', cost: 220000, fx: { build: 0.88 } },
    { id: 'absrv', ch: 2, rep: 7, name: 'Autoscaling', eff: 'Achète et remplace les serveurs courants. La dernière génération reste à la main', cost: 250000, fx: { abSrv: 1 } },
    { id: 'eco', ch: 2, rep: 9, alt: 'solid', doc: 'Culture technique', name: 'Sobriété', eff: 'Consommation des serveurs \u221218 %', cost: 700000, fx: { kw: 0.82 } },
    { id: 'solid', ch: 2, rep: 9, alt: 'eco', doc: 'Culture technique', name: 'Résilience', eff: 'Pannes 40 % moins graves', cost: 700000, fx: { sev: 0.6 } },
    { id: 'rack3', ch: 2, rep: 9, name: 'Nouvelle aile', eff: '+30 baies', cost: 900000, fx: { slots: 30 } },
    { id: 'con5', ch: 2, rep: 10, name: 'Direction commerciale', eff: '1 contrat simultané de plus', cost: 1200000, fx: { cslots: 1 } },
    { id: 'aisle2', ch: 2, rep: 10, name: 'Confinement d\u2019allée', eff: 'Refroidissement +35 %', cost: 1500000, fx: { cool: 1.35 } },
    { id: 'orch', ch: 2, rep: 12, name: 'Orchestrateur', eff: 'Capacité de tous les serveurs +30 %', cost: 4000000, fx: { cap: 1.3 } },
    { id: 'isl2', ch: 2, rep: 12, name: 'Galerie technique', eff: '+20 emplacements d\u2019énergie et de froid', cost: 3000000, fx: { islots: 20 } },
    { id: 'expert', ch: 2, rep: 13, alt: 'indus', doc: 'Modèle d\u2019équipe', name: 'Équipes expertes', eff: 'Maîtrise acquise 75 % plus vite', cost: 8000000, fx: { xp: 1.75 } },
    { id: 'indus', ch: 2, rep: 13, alt: 'expert', doc: 'Modèle d\u2019équipe', name: 'Industrialisation', eff: 'Équipements \u221220 %', cost: 8000000, fx: { build: 0.8 } },
    { id: 'rack4', ch: 2, rep: 15, name: 'Bâtiment B', eff: '+40 baies', cost: 25000000, fx: { slots: 40 } },
    { id: 'opt', ch: 2, rep: 16, name: 'Interconnexion optique', eff: 'Capacité de tous les serveurs +40 %', cost: 50000000, fx: { cap: 1.4 } }
  ];
  const resById = {};
  RES.forEach(r => { resById[r.id] = r; });

  /* Niveaux de service : plus c'est exigeant, mieux c'est payé, et plus une panne coûte cher. */
  const SLA = {
    std: { name: 'Standard', target: 0.88, pay: 1, pen: 60, rep: 1, loss: 1 },
    pre: { name: 'Premium', target: 0.95, pay: 1.3, pen: 180, rep: 1.5, loss: 3 },
    cri: { name: 'Critique', target: 0.985, pay: 1.7, pen: 400, rep: 2.2, loss: 7 }
  };
  const CLIENTS = {
    web: ['Billetterie Entracte', 'Boutique Mirabelle', 'Presse du Matin', 'Voyages Azimut', 'Radio Tangente'],
    sto: ['Archives Départementales', 'Studio Longue Focale', 'Cinémathèque du Port', 'Cabinet Notarial Aubry', 'Photothèque Lumen'],
    ia: ['Atelier Synapse', 'Traduction Babel', 'Robotique Pivoine', 'Assistant Ficelle', 'Vision Agricole'],
    sci: ['Institut du Climat', 'Labo Protéines', 'Observatoire du Causse', 'Aéro Simulation', 'Sismologie Alpine']
  };
  const INC = {
    power: { name: 'Panne d\u2019énergie', icon: 'grid', fix: 'Groupes électrogènes' },
    cool: { name: 'Panne de froid', icon: 'heat', fix: 'Refroidissement d\u2019urgence' },
    srv: { name: 'Panne de serveurs', icon: 'warn', fix: 'Intervention sur site' },
    cyber: { name: 'Cyberattaque', icon: 'cyber', fix: 'Isolement et restauration' }
  };
  const REPAIR_T = 12, RISK_PRICE = 0.35, RISK_ODDS = 0.6, GREEN_MIN = 0.8, ECO_MIN = 0.7;
  const KWP = 0.05, UPKEEP = 0.012, BASE_KW = 8, MAX_MAST = 50;
  const FINAL = { cost: 3e8, rep: 14 };
  const MOVE_COST = 15000;

  function newState() {
    return {
      v: 3, ch: 1, site: 'home', cash: 15, earned: 0, chEarned: 0, owned: {}, ups: {}, clicks: 0, play: 0, chPlay: 0, rep: 0,
      mast: {}, obj: {}, con: [], offers: [], offerIn: 20, seq: 0, inc: null, evIn: 100, surge: null,
      mkt: { web: 1, sto: 1, ia: 1, sci: 1 }, tr: { web: 0, sto: 0, ia: 0, sci: 0 }, mktIn: 20,
      auto: { inf: true, srv: true, con: true, green: false, margin: 0.2 }, autoT: 0, legacy: 0, ach: {},
      st: { honored: 0, lost: 0, absorbed: 0, handled: 0, crit: 0, cascades: 0, green: 0 }, done: null, hist: [], histIn: 0
    };
  }

  /* ---------- Réputation, maîtrise ---------- */
  const repNeed = l => 4 + 1.6 * l;          // points pour passer du niveau l au suivant
  const REP_X = 2;                           // multiplicateur des gains (contrats et pannes absorbées), pas des pertes
  function repLevel(s) { let l = 0, p = s.rep; while (p >= repNeed(l) - 1e-9 && l < 60) { p -= repNeed(l); l++; } return l; }
  function repProgress(s) { let l = 0, p = s.rep; while (p >= repNeed(l) - 1e-9 && l < 60) { p -= repNeed(l); l++; } return { level: l, cur: p, need: repNeed(l) }; }
  const xpNeed = l => 40 * Math.pow(1.12, l);
  function mastery(s, id) {
    const o = s.mast[id]; if (!o) return { lvl: 0, cur: 0, need: xpNeed(0), spec: null };
    return { lvl: o.l, cur: o.x, need: xpNeed(o.l), spec: o.s || null, choice: o.l >= 20 && !o.s };
  }
  function mastFx(s, id) {
    const o = s.mast[id], l = o ? o.l : 0;
    return { cap: (1 + 0.01 * l) * (l >= 10 ? 1.1 : 1) * (l >= 50 ? 1.25 : 1), kw: o && o.s === 'eco' ? 0.8 : 1, rack: o && o.s === 'dense' ? 0.8 : 1, cost: l >= 35 ? 0.85 : 1 };
  }
  function chooseSpec(s, id, spec) {
    const o = s.mast[id]; if (!o || o.l < 20 || o.s || (spec !== 'eco' && spec !== 'dense')) return false;
    o.s = spec; return true;
  }

  function mults(s) {
    const m = { cap: 1, fam: { web: 1, sto: 1, ia: 1, sci: 1 }, kw: 1, cool: 1, bill: 1, build: 1, depth: 1, con: 1, sev: 1, xp: 1, green: 1, job: 0, cslots: s.ch > 1 ? 3 : 1, slots: s.ch > 1 ? 40 : 20, islots: s.ch > 1 ? 30 : 20, abInf: 0, abSrv: 0, sales: 0 };
    for (const id in s.ups) {
      const r = resById[id]; if (!r || !s.ups[id]) continue;
      for (const k in r.fx) {
        const v = r.fx[k];
        if (k === 'fam') for (const f in v) m.fam[f] *= v[f];
        else if (k === 'job' || k === 'sales' || k === 'cslots' || k === 'slots' || k === 'islots' || k[0] === 'a') m[k] += v;
        else m[k] *= v;
      }
    }
    const st = SITES[s.site];
    if (s.ch > 1 && s.ups.rack1) m.slots -= 12;       // l'agrandissement de l'ancienne salle ne suit pas
    m.slots = Math.round(m.slots * st.slots); m.cool *= st.cool; m.con *= st.con; m.bill *= st.bill;
    m.grid = st.grid * m.green;
    return m;
  }

  function depthOf(s, f, m) { return 60 * Math.pow(1.45, repLevel(s)) * (m || mults(s)).depth * (s.surge && s.surge.f === f ? 2 : 1); }
  const famOpen = (s, f) => s.ch > 1 || f === 'web';
  function unlocked(s, b, L) {
    if (b.g === 'srv' && b.ch > s.ch) return false;
    return (L == null ? repLevel(s) : L) >= b.rep && (!b.earned || s.earned >= b.earned);
  }

  function derive(s, m) {
    m = m || mults(s);
    const st = SITES[s.site], raw = { web: 0, sto: 0, ia: 0, sci: 0 };
    let kw = 0, racks = 0, nsrv = 0;
    for (const b of SERVERS) {
      const n = s.owned[b.id]; if (!n) continue;
      const x = mastFx(s, b.id);
      raw[b.f] += n * b.cap * x.cap * m.cap * m.fam[b.f]; kw += n * b.kw * x.kw * m.kw; racks += n * x.rack; nsrv += n;
    }
    let supply = BASE_KW, cool = BASE_KW * m.cool, cs = BASE_KW * m.grid, ps = BASE_KW, os = BASE_KW * 0.6, oc = BASE_KW, np = 0, nc = 0;
    for (const b of INFRA) {
      const n = s.owned[b.id]; if (!n) continue;
      if (b.g === 'power') { const k = n * b.kw * (b.id === 'pw2' ? st.solar : 1); supply += k; np += n; cs += k * (b.carbon === null ? m.grid : b.carbon); ps += k * b.price; }
      else { const k = n * b.kw; cool += k * m.cool; nc += n; os += k * b.ovh; oc += k; }
    }
    const green = 1 - cs / supply, priceMix = ps / supply, pue = 1 + os / oc * st.pue;
    const rawSupply = supply, rawCool = cool, inc = s.inc;
    const soft = inc && inc.mode === 'deg' ? 0.5 : 1;
    if (inc) {
      if (inc.id === 'power' || inc.casc) supply *= 1 - inc.sev * soft * (inc.id === 'power' ? 1 : 0.5);
      if (inc.id === 'cool' || inc.casc) cool *= 1 - inc.sev * soft * (inc.id === 'cool' ? 1 : 0.5);
    }
    const eff = kw > 0 ? Math.min(1, supply / kw, cool / kw) : 1;
    const cap = {}, avail = {};
    for (const f of FAM) { cap[f] = raw[f]; avail[f] = raw[f] * eff * (inc && inc.id === 'srv' && inc.f === f ? 1 - inc.sev * soft : 1); }
    // Contrats servis en premier, les plus exigeants d'abord
    const order = { cri: 0, pre: 1, std: 2 }, res = { web: 0, sto: 0, ia: 0, sci: 0 }, ratio = {};
    let conRev = 0;
    s.con.slice().sort((a, b) => order[a.lvl] - order[b.lvl] || a.id - b.id).forEach(c => {
      let r = 1;
      for (const f in c.need) r = Math.min(r, (avail[f] - res[f]) / c.need[f]);
      if (c.eco && green < ECO_MIN) r = Math.min(r, 0.5);
      r = Math.max(0, Math.min(1, r)); ratio[c.id] = r;
      for (const f in c.need) res[f] += c.need[f] * r;
      conRev += c.pay * r;
    });
    const label = kw > 0 && green >= GREEN_MIN - 1e-9;
    const bonus = (1 + 0.01 * Object.keys(s.ach).length) * (1 + 0.02 * s.legacy) * (label ? 1.08 : 1);
    const cyber = inc && inc.id === 'cyber' ? 1 - 0.6 * soft : 1;
    const spot = {}; let spotRev = 0;
    for (const f of FAM) {
      const rest = Math.max(0, avail[f] - res[f]), D = depthOf(s, f, m);
      const sold = rest > 0 ? D * (1 - Math.exp(-rest / D)) : 0;
      const price = FAMILIES[f].price * s.mkt[f] * bonus * cyber * (s.surge && s.surge.f === f ? 1.5 : 1);
      spot[f] = { rest, sold, D, price, rev: sold * price, use: rest > 0 ? sold / rest : 1 };
      spotRev += sold * price;
    }
    const bill = kw * eff * KWP * priceMix * pue / 1.5 * m.bill;
    const upkeep = (supply + cool > 2 * BASE_KW * m.cool ? (rawSupply + rawCool) * UPKEEP * 0.5 : 0);
    const revenue = conRev + spotRev;
    return { m, L: repLevel(s), kw, racks, nsrv, np, nc, supply, cool, rawSupply, rawCool, eff, cap, avail, res, ratio, spot, conRev, spotRev, revenue, bill, upkeep, net: revenue - bill - upkeep, green, label, pue, bonus,
      mp: kw > 0 ? rawSupply / kw - 1 : 9, mc: kw > 0 ? rawCool / kw - 1 : 9 };
  }

  /* ---------- Achats ---------- */
  function cost(s, b, n, m) {
    m = m || mults(s); const g = b.g === 'srv' ? GROW : GROW_I, o = s.owned[b.id] || 0;
    return b.cost * Math.pow(g, o) * (Math.pow(g, n) - 1) / (g - 1) * m.build * (b.g === 'srv' ? mastFx(s, b.id).cost : 1);
  }
  function room(s, b, d) {
    if (b.g === 'srv') return Math.max(0, Math.floor((d.m.slots - d.racks) / mastFx(s, b.id).rack + 1e-6));
    return Math.max(0, d.m.islots - (b.g === 'power' ? d.np : d.nc));
  }
  function maxBuy(s, b, d) { let n = 0; const r = room(s, b, d); while (n < r && n < 200 && cost(s, b, n + 1, d.m) <= s.cash) n++; return n; }
  function buy(s, id, n) {
    const b = byId[id]; if (!b || !(n >= 1) || !unlocked(s, b)) return false;
    const d = derive(s), c = cost(s, b, n, d.m);
    if (c > s.cash + 1e-9 || room(s, b, d) < n) return false;
    s.cash -= c; s.owned[id] = (s.owned[id] || 0) + n; return true;
  }
  // Reprise du plus petit modèle de la même famille
  function swapInfo(s, id, d) {
    const b = byId[id]; if (!unlocked(s, b, d && d.L)) return null;
    d = d || derive(s);
    const from = (b.g === 'srv' ? SERVERS.filter(x => x.f === b.f) : INFRA.filter(x => x.g === b.g)).find(x => x.cost < b.cost && s.owned[x.id] > 0);
    if (!from) return null;
    const full = b.g === 'srv' ? d.m.slots - d.racks < 1 : room(s, b, d) < 1, off = full ? 0.4 : 0.25;
    return { from, to: b, full, off, cost: cost(s, b, 1, d.m) * (1 - off) };
  }
  function swap(s, id) {
    const i = swapInfo(s, id); if (!i || s.cash < i.cost) return false;
    s.cash -= i.cost; s.owned[i.from.id]--; s.owned[id] = (s.owned[id] || 0) + 1; return true;
  }
  function sell(s, id) {
    const b = byId[id]; if (!b || !(s.owned[id] > 0)) return 0;
    const v = b.cost * 0.25; s.owned[id]--; s.cash += v; return v;
  }
  function resState(s, r, L) {
    if (s.ups[r.id]) return 'have';
    if (r.alt && s.ups[r.alt]) return 'closed';
    if (r.ch > s.ch) return 'hidden';
    return (L == null ? repLevel(s) : L) >= (r.rep || 0) ? 'open' : 'locked';
  }
  function research(s, id) {
    const r = resById[id]; if (!r || resState(s, r) !== 'open' || s.cash < r.cost) return false;
    s.cash -= r.cost; s.ups[id] = true; return true;
  }

  /* Meilleur investissement : gain net par euro, infrastructure comprise. */
  function infraPrice(s, g, m) {
    let p = Infinity;
    for (const b of INFRA) if (b.g === g && unlocked(s, b)) p = Math.min(p, cost(s, b, 1, m) / (b.kw * (g === 'cool' ? m.cool : (b.id === 'pw2' ? SITES[s.site].solar : 1))));
    return p;
  }
  function options(s, d) {
    const out = [], ip = infraPrice(s, 'power', d.m) + infraPrice(s, 'cool', d.m), sv = s.inc; s.inc = null;
    const base = derive(s, d.m), shadow = Object.assign({}, s, { owned: Object.assign({}, s.owned, { pw5: 1e6, cl5: 1e6 }) });
    const ref = derive(shadow, d.m), val = x => x.conRev + x.spotRev - x.kw * KWP * 0.7;
    for (const b of SERVERS) {
      if (!unlocked(s, b, d.L)) continue;
      const add = (kind, c, from) => {
        shadow.owned[b.id] = (shadow.owned[b.id] || 0) + 1; if (from) shadow.owned[from.id]--;
        const x = derive(shadow, d.m), gain = val(x) - val(ref), dk = Math.max(0, x.kw - ref.kw);
        shadow.owned[b.id]--; if (from) shadow.owned[from.id]++;
        const all = c + dk * ip;
        out.push({ b, kind, cost: c, all, gain, kw: x.kw - ref.kw, from, score: gain / all });
      };
      if (room(s, b, base) > 0) add('buy', cost(s, b, 1, d.m));
      const w = swapInfo(s, b.id, base); if (w) add('swap', w.cost, w.from);
    }
    s.inc = sv;
    return out.sort((a, b) => b.score - a.score);
  }

  // baies rares : un petit serveur les gaspille, on ne garde que les gains qui comptent
  function worthRack(list, s, d) {
    if (d.m.slots - d.racks >= 5) return list;
    const top = Math.max(0, ...list.filter(x => x.gain > 0 && x.all / x.gain < 900).map(x => x.gain));
    const big = list.filter(x => x.gain >= top * 0.25);
    return big.filter(x => x.all <= s.cash).concat(big.filter(x => x.all > s.cash));
  }

  /* ---------- Contrats ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  function makeOffer(s) {
    const m = mults(s), L = repLevel(s), fams = FAM.filter(f => famOpen(s, f)), f = pick(fams), need = {};
    const D = x => 60 * Math.pow(1.45, L) * (s.ch === 1 ? 0.8 : 1);
    const round = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.max(5, Math.round(v / p) * p); };
    // force de vente : le contrat se cale sur la capacité libre (sans jamais être plus petit qu'un contrat ordinaire)
    const d = m.sales ? derive(s, m) : null, size = (g, a, b) => round(Math.max(D(g) * rnd(a, b), d ? Math.max(0, d.avail[g] - d.res[g]) * rnd(a, b) : 0));
    need[f] = size(f, 0.25, 0.7);
    if (s.ch > 1 && Math.random() < 0.45) { const g = pick(fams.filter(x => x !== f)); need[g] = size(g, 0.15, 0.4); }
    const eco = s.ch > 1 && L >= 5 && Math.random() < 0.25;
    let pay = 0; for (const k in need) pay += need[k] * FAMILIES[k].price;
    const dur = s.ch === 1 ? 120 : Math.round(rnd(240, 540) / 30) * 30;
    return { id: ++s.seq, client: pick(CLIENTS[f]), f, need, pay: pay * 1.15 * rnd(0.9, 1.15) * m.con * (eco ? 1.3 : 1), dur, exp: 150, eco };
  }
  function terms(o, lvl, L) { const l = SLA[lvl]; return { pay: o.pay * l.pay, total: o.pay * l.pay * o.dur, pen: o.pay * l.pay * l.pen, down: o.dur * (1 - l.target), rep: l.rep * (o.dur / 360 * 0.5 + 0.5), loss: l.loss * (1 + (L || 0) / 8) }; }
  function sign(s, id, lvl) {
    const i = s.offers.findIndex(o => o.id === id); if (i < 0 || !SLA[lvl] || (s.ch === 1 && lvl !== 'std')) return false;
    if (s.con.length >= mults(s).cslots) return false;
    const o = s.offers.splice(i, 1)[0], t = terms(o, lvl, repLevel(s));
    s.con.push({ id: o.id, client: o.client, f: o.f, need: o.need, base: o.pay, pay: t.pay, lvl, dur: o.dur, t: 0, down: 0, max: t.down, pen: t.pen, rep: t.rep, loss: t.loss, eco: o.eco, grace: 45 });
    return true;
  }
  function decline(s, id) { const i = s.offers.findIndex(o => o.id === id); if (i < 0) return false; s.offers.splice(i, 1); s.offerIn = Math.min(s.offerIn, 15); return true; }
  // Rompre de soi-même coûte la moitié de la pénalité
  function quit(s, id) {
    const i = s.con.findIndex(c => c.id === id); if (i < 0) return false;
    const c = s.con.splice(i, 1)[0]; s.cash = Math.max(0, s.cash - c.pen / 2); s.rep = Math.max(0, s.rep - c.loss / 2); s.st.lost++; return true;
  }
  // Capacité libre pour un contrat : 1 = tout le besoin est couvert dès maintenant
  function cover(s, o, d) { let r = Infinity; for (const f in o.need) r = Math.min(r, (d.avail[f] - d.res[f]) / o.need[f]); return r; }

  function stepContracts(s, dt, d) {
    for (let i = s.con.length - 1; i >= 0; i--) {
      const c = s.con[i], r = d.ratio[c.id];
      if (c.grace > 0) { c.grace -= dt; if (r >= 0.999) c.grace = 0; else continue; }   // délai de mise en service, non payé en temps
      c.t += dt;
      if (r < 0.999) c.down += dt * Math.min(1, 0.25 + 2 * (1 - r));
      if (c.down > c.max) {
        s.con.splice(i, 1); s.cash = Math.max(0, s.cash - c.pen); s.rep = Math.max(0, s.rep - c.loss); s.st.lost++;
        push(s, { t: 'lost', c });
      } else if (c.t >= c.dur) {
        s.con.splice(i, 1); s.rep += c.rep * REP_X; s.st.honored++; if (c.lvl === 'cri') s.st.crit++;
        push(s, { t: 'honored', c });
      }
    }
    for (let i = s.offers.length - 1; i >= 0; i--) { s.offers[i].exp -= dt; if (s.offers[i].exp <= 0) s.offers.splice(i, 1); }
    if (s.ch > 1 || s.obj.o5) {
      s.offerIn -= dt;
      if (s.offerIn <= 0) { const fast = mults(s).sales; if (s.offers.length < (s.ch > 1 ? (fast ? 6 : 4) : 2)) { s.offers.push(makeOffer(s)); push(s, { t: 'offer' }); } s.offerIn = (s.ch > 1 ? rnd(25, 50) : 30) / (fast ? 2 : 1); }
    }
  }

  /* ---------- Marché et incidents ---------- */
  function push(s, m) { (s._q = s._q || []).push(m); }
  function drain(s) { const q = s._q || []; s._q = []; return q; }
  function stepMarket(s, dt) {
    if (s.ch < 2) return;
    s.mktIn -= dt;
    if (s.mktIn <= 0) { s.mktIn = rnd(40, 80); const f = pick(FAM); s.tr[f] = rnd(0.6, 1.5); }
    for (const f of FAM) { const g = s.tr[f] || 1; s.mkt[f] += (g - s.mkt[f]) * dt / 60; }
    if (s.surge) { s.surge.t -= dt; if (s.surge.t <= 0) s.surge = null; }
  }
  function spawn(s, d) {
    s.evIn = s.ch === 1 ? rnd(150, 210) : rnd(140, 230);
    if (s.ch > 1 && Math.random() < 0.35) { const f = pick(FAM); s.surge = { f, t: 75 }; push(s, { t: 'surge', f }); return; }
    if (d.kw < 10 || d.net <= 0) { s.evIn = 30; return; }
    const w = { power: 1, cool: SITES[s.site].heat, srv: s.ch > 1 ? 0.8 : 0, cyber: s.ch > 1 ? 0.6 : 0 };
    let r = Math.random() * (w.power + w.cool + w.srv + w.cyber), id = 'power';
    for (const k in w) { if (r < w[k]) { id = k; break; } r -= w[k]; }
    const sev = (s.ch === 1 ? rnd(0.2, 0.35) : rnd(0.25, 0.55)) * d.m.sev, f = pick(FAM.filter(x => d.cap[x] > 0));
    s.inc = { id, sev, f, t: 45, dur: 45, cost: Math.max(20, Math.round(d.net * 20)), mode: null, tried: false, casc: false, hurt: 0 };
    push(s, { t: 'inc', id });
  }
  function closeInc(s, how) {
    const c = s.inc; s.inc = null; s.st.handled++;
    if (c.hurt < 1 && c.mode !== 'fix' && (c.id === 'power' || c.id === 'cool' || c.id === 'srv')) { s.st.absorbed++; s.rep += (s.ch > 1 ? 0.5 : 0.3) * REP_X; push(s, { t: 'absorbed', id: c.id }); }
  }
  function repair(s) { const c = s.inc; if (!c || c.mode === 'fix' || s.cash < c.cost) return false; s.cash -= c.cost; c.mode = 'fix'; c.t = Math.min(c.t, REPAIR_T); c.dur = REPAIR_T; return true; }
  function soften(s) { const c = s.inc; if (!c || c.mode) return false; c.mode = 'deg'; c.t *= 1.5; c.dur *= 1.5; return true; }
  const riskCost = s => s.inc ? Math.round(s.inc.cost * RISK_PRICE) : 0;
  function risk(s) {
    const c = s.inc; if (!c || c.tried || c.mode || s.cash < riskCost(s)) return false;
    s.cash -= riskCost(s);
    if (Math.random() < RISK_ODDS) { closeInc(s, 'fix'); return 'ok'; }
    c.tried = true; c.t = c.dur; return 'fail';
  }
  // L'incident touche-t-il vraiment le service ?
  function incHurts(s, d) { const c = s.inc; if (!c) return false; if (c.id === 'cyber') return true; if (c.id === 'srv') return Object.keys(d.ratio).some(k => d.ratio[k] < 0.999); return d.eff < 0.999; }
  function stepInc(s, dt, d) {
    if (s.inc) {
      const c = s.inc; c.t -= dt;
      if (incHurts(s, d)) c.hurt += dt;
      // Cascade : une panne d'énergie ou de froid ignorée finit par entraîner l'autre
      if (!c.casc && !c.mode && s.ch > 1 && (c.id === 'power' || c.id === 'cool') && c.hurt > 20 && d.eff < 0.85) { c.casc = true; c.t += 20; c.dur = Math.max(c.dur, c.t); s.st.cascades++; push(s, { t: 'cascade', id: c.id }); }
      if (c.t <= 0) closeInc(s, 'end');
    } else if (s.ch > 1 || s.obj.o6) { s.evIn -= dt; if (s.evIn <= 0) spawn(s, d); }
  }

  /* ---------- Automatisation : la routine seulement ---------- */
  function topGen(s, f, L) { let g = 0; for (const b of SERVERS) if (b.f === f && unlocked(s, b, L)) g = b.gen; return g; }
  function infraAct(s, g, d) {
    let best = null, bs = Infinity;
    for (const b of INFRA) {
      if (b.g !== g || !unlocked(s, b, d.L) || (s.auto.green && b.id === 'pw4')) continue;
      const k = b.kw * (b.id === 'pw2' ? SITES[s.site].solar : 1);
      if (room(s, b, d) > 0) { const c = cost(s, b, 1, d.m); if (c <= s.cash && c / k < bs) { bs = c / k; best = () => buy(s, b.id, 1); } }
      else { const w = swapInfo(s, b.id, d); if (w && w.cost <= s.cash) { const q = w.cost / (k - w.from.kw * (w.from.id === 'pw2' ? SITES[s.site].solar : 1)); if (q > 0 && q < bs) { bs = q; best = () => swap(s, b.id); } } }
    }
    return best;
  }
  function autoStep(s, d) {
    s._why = null;
    const need = 1 + s.auto.margin;
    if (d.m.abInf && s.auto.inf && d.kw > 0) {
      const g = d.rawSupply < d.kw * need ? 'power' : d.rawCool < d.kw * need ? 'cool' : null;
      if (g) { const a = infraAct(s, g, d); if (a) { a(); s._why = 'infra'; return; } }
    }
    if (d.m.abSrv && s.auto.srv && !s.inc) {
      if (d.eff < 0.999) { s._why = 'eff'; return; }
      const list = worthRack(options(s, d), s, d).filter(o => o.b.gen < topGen(s, o.b.f, d.L) && o.gain > d.revenue * 0.002);
      if (!list.length) { s._why = 'done'; return; }
      const o = list.find(x => x.all * 1.5 <= s.cash); if (!o) { s._why = 'cash'; return; }
      if ((d.kw + o.kw) * need > Math.min(d.rawSupply, d.rawCool) && !(d.m.abInf && s.auto.inf)) { s._why = 'margin'; return; }
      if (o.kind === 'buy') buy(s, o.b.id, 1); else swap(s, o.b.id);
    }
  }

  /* ---------- Objectifs : ils servent aussi de tutoriel et de fil rouge ---------- */
  const fams = d => FAM.filter(f => d.cap[f] > 0).length;
  const bestMast = s => Math.max(0, ...Object.keys(s.mast).map(k => s.mast[k].l));
  const OBJ = [
    { id: 'o1', ch: 1, name: 'Lancer 10 jobs', tip: 'Touchez « Lancer un job » : c\u2019est votre premier revenu.', p: s => [s.clicks, 10], cash: 10 },
    { id: 'o2', ch: 1, name: 'Installer 5 serveurs', tip: 'Onglet Salle : un serveur vend sa capacité en continu.', p: (s, d) => [d.nsrv, 5], cash: 40 },
    { id: 'o3', ch: 1, name: 'Alimenter 15 kW à plein rendement', tip: 'Un serveur sans courant ou sans froid ne vend rien. Suivez les deux jauges.', p: (s, d) => [d.eff > 0.999 ? d.kw : 0, 15], cash: 80 },
    { id: 'o4', ch: 1, name: 'Terminer une recherche', tip: 'Onglet Recherche : des améliorations permanentes.', p: s => [Object.keys(s.ups).length, 1], cash: 150 },
    { id: 'o5', ch: 1, name: 'Atteindre 60 de capacité Web', tip: 'Au-delà, le marché libre se sature : chaque serveur de plus rapporte moins.', p: (s, d) => [d.cap.web, 60], cash: 300 },
    { id: 'o6', ch: 1, name: 'Honorer 2 contrats', tip: 'Onglet Clients : un contrat paie mieux que le marché, tant que vous tenez la capacité.', p: s => [s.st.honored, 2], cash: 800 },
    { id: 'o7', ch: 1, name: 'Traverser 2 pannes', tip: 'Une réserve d\u2019énergie et de froid absorbe les pannes. Sinon, à vous de décider.', p: s => [s.st.handled, 2], cash: 2000 },
    { id: 'o8', ch: 1, name: 'Réunir 15 k € pour un vrai campus', tip: 'Vous choisirez le site : Paris, Norvège ou Andalousie.', p: s => [s.cash, MOVE_COST], cash: 0, gate: true },
    { id: 'c1', ch: 2, name: 'Servir 2 types de charge', tip: 'Chaque serveur a sa spécialité. Diversifier évite de saturer un seul marché.', p: (s, d) => [fams(d), 2], cash: 3000 },
    { id: 'c2', ch: 2, name: 'Honorer 5 contrats sur le campus', tip: 'Chaque contrat honoré augmente la réputation, qui agrandit le marché.', p: s => [s.st.honored - (s.h0 || 0), 5], cash: 15000 },
    { id: 'c6', ch: 2, name: 'Atteindre le niveau de maîtrise 20', tip: 'Un modèle utilisé progresse. Au niveau 20, vous choisissez sa spécialité.', p: s => [bestMast(s), 20], cash: 20000 },
    { id: 'c3', ch: 2, name: 'Absorber 2 pannes sans coupure', tip: 'Gardez une réserve d\u2019énergie et de froid : c\u2019est la redondance.', p: s => [s.st.absorbed - (s.a0 || 0), 2], cash: 40000 },
    { id: 'c4', ch: 2, name: 'Réputation 6', tip: 'Les nouvelles générations de serveurs se débloquent avec la réputation.', p: s => [repLevel(s), 6], cash: 100000 },
    { id: 'c5', ch: 2, name: 'Honorer un contrat critique', tip: 'Presque aucune interruption tolérée. Prévoyez la redondance d\u2019abord.', p: s => [s.st.crit, 1], cash: 250000 },
    { id: 'c7', ch: 2, name: 'Tenir 5 minutes à 80 % décarboné', tip: 'Le label améliore les prix et attire des clients exigeants.', p: s => [s.st.green, 300], cash: 1e6, time: true },
    { id: 'c8', ch: 2, name: 'Servir les 4 types de charge, réputation 11', tip: 'Un portefeuille complet pour devenir incontournable.', p: (s, d) => [Math.min(fams(d) / 4, repLevel(s) / 11) * 11, 11], cash: 1e7 },
    { id: 'c9', ch: 2, name: 'Absorber 15 pannes sans coupure', tip: 'La marque des grands opérateurs : personne ne remarque vos pannes.', p: s => [s.st.absorbed, 15], cash: 4e7 },
    { id: 'c10', ch: 2, name: 'Financer un deuxième campus', tip: 'Réputation ' + FINAL.rep + ' et 300 M €. Fin de la bêta, porte du chapitre 3.', p: s => [repLevel(s) >= FINAL.rep ? s.cash : Math.min(s.cash, FINAL.cost * 0.99 * repLevel(s) / FINAL.rep), FINAL.cost], cash: 0, gate: true }
  ];
  const CHAPTERS = [
    { n: 1, name: 'La salle', desc: 'Apprendre le métier.' }, { n: 2, name: 'Les clients', desc: 'Quatre métiers, des contrats, une réputation.' },
    { n: 3, name: 'Le réseau', desc: 'Plusieurs campus actifs en même temps.' }, { n: 4, name: 'L\u2019opérateur', desc: 'Énergie jour/nuit, usure, équipes.' }, { n: 5, name: 'Horizon', desc: 'Le grand chantier final.' }
  ];
  function current(s) { return OBJ.find(o => o.ch === s.ch && !s.obj[o.id]) || null; }
  function gateReady(s) {
    const o = current(s); if (!o || !o.gate) return null;
    if (s.ch === 1) return s.cash >= MOVE_COST ? 'move' : null;
    return !s.done && s.cash >= FINAL.cost && repLevel(s) >= FINAL.rep ? 'final' : null;
  }
  function move(s, site) {
    if (gateReady(s) !== 'move' || !SITES[site] || site === 'home') return false;
    s.obj.o8 = true;
    let v = 0; for (const id in s.owned) v += (s.owned[id] || 0) * byId[id].cost * 0.5;
    s.cash = s.cash - MOVE_COST + 12000 + v; s.owned = { web2: 4, pw2: 1, cl2: 1 }; s.site = site; s.ch = 2; s.chPlay = 0; s.con = []; s.offers = []; s.offerIn = 5; s.inc = null; s.evIn = 200; s.h0 = s.st.honored; s.a0 = s.st.absorbed;
    return true;
  }
  function finish(s) {
    if (gateReady(s) !== 'final') return false;
    s.cash -= FINAL.cost; s.obj.c10 = true;
    s.done = { play: s.play, honored: s.st.honored, lost: s.st.lost, absorbed: s.st.absorbed, crit: s.st.crit, earned: s.earned, rep: repLevel(s) }; return true;
  }

  const ACH = [
    ['a1', 'Doigts de fée', 'Lancer 50 jobs', s => s.clicks >= 50], ['a2', 'Sans une coupure', 'Absorber une panne', s => s.st.absorbed >= 1],
    ['a3', 'Double alimentation', 'Absorber 10 pannes', s => s.st.absorbed >= 10], ['a4', 'Parole tenue', 'Honorer 10 contrats', s => s.st.honored >= 10],
    ['a5', 'Partenaire de confiance', 'Honorer 50 contrats', s => s.st.honored >= 50], ['a6', 'Zéro défaut', 'Honorer 5 contrats critiques', s => s.st.crit >= 5],
    ['a7', 'Quadrathlon', 'Servir les 4 types de charge', (s, d) => fams(d) === 4], ['a8', 'Électron vert', 'Obtenir le label bas carbone', (s, d) => s.ch > 1 && d.label],
    ['a9', 'Ceinture de réserve', 'Marge de 80 % en énergie et en froid, avec 1 MW', (s, d) => d.kw >= 1000 && d.mp >= 0.8 && d.mc >= 0.8], ['a10', 'Artisan', 'Maîtrise 20', s => bestMast(s) >= 20],
    ['a11', 'Maître d\u2019œuvre', 'Maîtrise 50', s => bestMast(s) >= 50], ['a12', 'Millionnaire', 'Gagner 1 M €', s => s.earned >= 1e6],
    ['a13', 'Milliardaire', 'Gagner 1 Md €', s => s.earned >= 1e9], ['a14', 'Dixième étage', 'Réputation 10', s => repLevel(s) >= 10],
    ['a15', 'Doctrine complète', 'Trancher les trois choix de doctrine', s => ['vol', 'lux'].some(x => s.ups[x]) && ['eco', 'solid'].some(x => s.ups[x]) && ['expert', 'indus'].some(x => s.ups[x])], ['a16', 'Effet domino', 'Subir une panne en cascade', s => s.st.cascades >= 1]
  ].map(a => ({ id: a[0], name: a[1], desc: a[2], test: a[3] }));

  /* ---------- Boucle ---------- */
  function clickValue(s, d) { return 1 + 0.03 * Math.max(0, d.net); }
  function gain(s, v) { s.cash = Math.max(0, s.cash + v); if (v > 0) { s.earned += v; s.chEarned += v; } }
  function click(s) { const v = clickValue(s, derive(s)); gain(s, v); s.clicks++; return v; }
  function tick(s, dt) {
    const m = mults(s), d = derive(s, m);
    s.play += dt; s.chPlay += dt;
    gain(s, d.net * dt + (m.job ? m.job * clickValue(s, d) * dt : 0));
    for (const b of SERVERS) {
      const n = s.owned[b.id]; if (!n) continue;
      const o = s.mast[b.id] = s.mast[b.id] || { l: 0, x: 0, s: null }; if (o.l >= MAX_MAST) continue;
      o.x += Math.sqrt(n) * d.eff * m.xp * dt;
      while (o.x >= xpNeed(o.l) && o.l < MAX_MAST) { o.x -= xpNeed(o.l); o.l++; if (o.l === 20) push(s, { t: 'spec', id: b.id }); else if (o.l % 10 === 0) push(s, { t: 'mast', id: b.id, l: o.l }); }
    }
    if (s.ch > 1 && d.label) s.st.green += dt;
    const L0 = repLevel(s);
    stepMarket(s, dt); stepInc(s, dt, d); stepContracts(s, dt, d);
    s.autoT += dt; if (s.autoT >= 1) { s.autoT = 0; autoStep(s, derive(s, m)); }
    const L1 = repLevel(s); if (L1 > L0) push(s, { t: 'rep', l: L1 });
    let o = current(s);
    while (o && !o.gate) { const p = o.p(s, d); if (p[0] < p[1]) break; s.obj[o.id] = true; s.cash += o.cash; push(s, { t: 'obj', o }); o = current(s); }
    for (const a of ACH) if (!s.ach[a.id] && a.test(s, d)) { s.ach[a.id] = true; push(s, { t: 'ach', a }); }
    s.histIn -= dt; if (s.histIn <= 0) { s.histIn = 10; s.hist.push(Math.round(d.net * 100) / 100); if (s.hist.length > 120) s.hist.shift(); }
    return d;
  }

  /* ---------- Absence : contrats et ventes avancent, sans panne ni perte ---------- */
  const AWAY_MAX = 3600, AWAY_CASH = 0.5;
  function away(s, secs) {
    const t = Math.min(AWAY_MAX, secs); if (!(t >= 60)) return null;
    const inc = s.inc, surge = s.surge, r0 = s.rep; s.inc = null; s.surge = null;   // panne et pic restent en attente
    let cash = 0, done = 0;
    for (let left = t; left > 0; left -= 1) {
      const dt = Math.min(1, left), d = derive(s), v = Math.max(0, d.net) * dt * AWAY_CASH; gain(s, v); cash += v;
      for (let i = s.con.length - 1; i >= 0; i--) {
        const c = s.con[i]; if (d.ratio[c.id] < 0.999) continue;                   // capacité insuffisante : le contrat attend
        if (c.grace > 0) { c.grace = 0; continue; }
        c.t += dt;
        if (c.t >= c.dur) { s.con.splice(i, 1); s.rep += c.rep * REP_X; s.st.honored++; if (c.lvl === 'cri') s.st.crit++; done++; }
      }
    }
    s.inc = inc; s.surge = surge;
    return { secs: t, max: secs > AWAY_MAX, cash, done, rep: s.rep - r0 };
  }

  /* ---------- Conseil : ce qui freine, et quoi faire ---------- */
  function advice(s, d) {
    const inc = s.inc; d = d || derive(s);
    const infraTip = g => {
      const av = INFRA.filter(b => b.g === g && unlocked(s, b, d.L));
      let b = null, bs = Infinity, sw = false;
      for (const x of av) { const r = room(s, x, d) > 0, w = r ? null : swapInfo(s, x.id, d), c = r ? cost(s, x, 1, d.m) : w ? w.cost : Infinity, q = c / x.kw; if (c < Infinity && (c <= s.cash ? q : q * 50) < bs) { bs = c <= s.cash ? q : q * 50; b = x; sw = !r; } }
      return b ? { act: sw ? 'swap' : 'buy', id: b.id, label: (sw ? 'Remplacer par ' : 'Acheter ') + b.name, cost: sw ? swapInfo(s, b.id, d).cost : cost(s, b, 1, d.m) } : { act: 'tab', id: 'rech', label: 'Agrandir les locaux techniques' };
    };
    if (!d.nsrv) return { k: 'start', lvl: 'info', title: 'Aucun serveur', text: 'Lancez des jobs, puis achetez votre premier serveur.', tip: { act: 'buy', id: 'web1', label: 'Acheter Serveur 1U', cost: cost(s, byId.web1, 1, d.m) } };
    if (!inc && d.eff < 0.999) {
      const g = d.supply <= d.cool ? 'power' : 'cool';
      return { k: g, lvl: 'bad', title: g === 'power' ? 'Pas assez d\u2019énergie' : 'Pas assez de froid', text: 'Vos serveurs tournent à ' + Math.floor(d.eff * 100) + ' %.', tip: infraTip(g) };
    }
    const bad = s.con.find(c => d.ratio[c.id] < 0.999);
    if (bad && !inc) {
      if (bad.eco && d.green < ECO_MIN) return { k: 'eco', lvl: 'bad', title: bad.client + ' exige 70 % décarboné', text: 'Votre électricité est à ' + Math.floor(d.green * 100) + ' %.', tip: { act: 'tab', id: 'infra', label: 'Voir l\u2019énergie' } };
      let lack = Object.keys(bad.need).sort((a, b) => d.avail[a] / bad.need[a] - d.avail[b] / bad.need[b])[0];
      let worst = null, ws = 0; for (const f of FAM) { const tot = s.con.reduce((a, c) => a + (c.need[f] || 0), 0); if (tot > d.avail[f] && tot - d.avail[f] > ws) { ws = tot - d.avail[f]; worst = f; } }
      lack = worst || lack;
      const av = SERVERS.filter(b => b.f === lack && unlocked(s, b, d.L)); let b = av[0], sw = false;
      for (const x of av) { const c = room(s, x, d) > 0 ? cost(s, x, 1, d.m) : Infinity; if (c <= s.cash) b = x; }
      if (room(s, b, d) < 1) { const w = av.slice().reverse().map(x => swapInfo(s, x.id, d)).find(w => w && w.cost <= s.cash); if (w) { b = w.to; sw = w; } }
      const tip = sw ? { act: 'swap', id: b.id, label: 'Remplacer par ' + b.name, cost: sw.cost } : room(s, b, d) > 0 ? { act: 'buy', id: b.id, label: 'Acheter ' + b.name, cost: cost(s, b, 1, d.m) } : { act: 'tab', id: 'salle', label: 'Libérer une baie' };
      return { k: 'lack', lvl: 'bad', title: 'Contrat en danger : ' + FAMILIES[lack].long, text: 'Il manque ' + FAMILIES[lack].long.toLowerCase() + ' pour ' + bad.client + '.', f: lack, tip };
    }
    const opts = worthRack(options(s, d), s, d), o = opts[0];
    const useful = o && o.gain > 0 && o.all / o.gain < 900;
    // chapitre 1, dernière ligne droite : un achat n'aide que s'il se rembourse avant d'avoir réuni la somme
    const cur = current(s);
    if (cur && cur.id === 'o8' && s.cash < MOVE_COST && d.net > 0) {
      const left = (MOVE_COST - s.cash) / d.net;
      if (!(o && o.gain > 0 && o.all / o.gain < left)) {
        const sign = s.offers.length && s.con.length < d.m.cslots;
        return { k: 'save', lvl: 'good', title: 'Économisez pour le campus', text: 'Un serveur de plus retarderait le campus au lieu de l\u2019avancer.' + (sign ? ' Un contrat, en revanche, vous rapporterait davantage.' : ''), wait: left, tip: sign ? { act: 'tab', id: 'clients', label: 'Voir les clients' } : null };
      }
    }
    if (!useful && d.nsrv > 4) {
      const why = 'Un serveur de plus ne se rembourserait pas : le marché libre n\u2019achète presque plus. ';
      // créneau libre : le contrat est la réponse (au chapitre 1, seulement une fois l'objectif « contrats » ouvert)
      if (s.con.length < d.m.cslots && (s.ch > 1 || s.obj.o5)) {
        return s.offers.length ? { k: 'market', lvl: 'warn', title: 'Signez un contrat', text: why + 'Un client attend et paiera votre capacité invendue.', tip: { act: 'tab', id: 'clients', label: 'Voir la demande' } }
          : { k: 'market', lvl: 'info', title: 'Attendez un client', text: why + 'La prochaine demande de contrat arrive d\u2019ici 30 secondes.', tip: null };
      }
      const left = s.con.length ? Math.min(...s.con.map(c => c.dur - c.t + Math.max(0, c.grace || 0))) : 0;
      const slot = RES.find(r => r.fx && r.fx.cslots && resState(s, r, d.L) === 'open');
      const full = s.con.length >= d.m.cslots;
      return { k: 'market', lvl: 'info', title: 'Rien à acheter pour l\u2019instant',
        text: why + (full ? 'Vos ' + (s.con.length > 1 ? s.con.length + ' contrats occupent tous les créneaux' : 'contrat occupe le seul créneau') + '. Le prochain se termine dans ' + (left < 60 ? 'moins d\u2019une minute' : 'environ ' + Math.round(left / 60) + ' min') + ' : la réputation montera et le marché grandira.' : 'Terminez vos recherches et attendez que la réputation agrandisse le marché.'),
        tip: slot ? { act: 'tab', id: 'rech', label: 'Ajouter un créneau : ' + slot.name } : null };
    }
    if (!o) return { k: 'racks', lvl: 'warn', title: 'Salle pleine', text: 'Cherchez une extension ou de nouvelles générations.', tip: { act: 'tab', id: 'rech', label: 'Voir la recherche' } };
    const need = o.kw > 0 && (d.kw + o.kw) > Math.min(d.rawSupply, d.rawCool);
    if (need) { const g = d.rawSupply <= d.rawCool ? 'power' : 'cool'; return { k: g, lvl: 'warn', title: g === 'power' ? 'Énergie à la limite' : 'Froid à la limite', text: 'Plus de réserve pour un nouveau serveur, ni pour une panne.', tip: infraTip(g) }; }
    const wait = o.cost > s.cash;
    return { k: 'grow', lvl: wait ? 'info' : 'good', title: wait ? 'Rien ne bloque, il faut du cash' : 'Vous pouvez grandir', text: 'Meilleur investissement : ' + o.b.name + ', remboursé en ' + Math.max(1, Math.round(o.all / Math.max(1e-9, o.gain) / 60)) + ' min.', wait: wait && d.net > 0 ? (o.cost - s.cash) / d.net : 0,
      tip: { act: o.kind, id: o.b.id, label: (o.kind === 'buy' ? 'Acheter ' : 'Remplacer par ') + o.b.name, cost: o.cost } };
  }

  /* ---------- Sauvegarde ---------- */
  function serialize(s) { const o = {}; for (const k in s) if (k[0] !== '_') o[k] = s[k]; return JSON.stringify(o); }
  const N = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  function load(txt) {
    const o = typeof txt === 'string' ? JSON.parse(txt) : txt; if (!o || o.v !== 3) throw new Error('format');
    const s = newState();
    ['cash', 'earned', 'chEarned', 'clicks', 'play', 'chPlay', 'rep', 'seq', 'offerIn', 'evIn', 'mktIn', 'h0', 'a0'].forEach(k => { if (k in o) s[k] = Math.max(0, N(o[k], s[k] || 0)); });
    s.ch = o.ch === 2 ? 2 : 1; s.site = SITES[o.site] ? o.site : 'home'; s.legacy = Math.min(3, Math.max(0, Math.floor(N(o.legacy, 0))));
    for (const k in o.owned || {}) if (byId[k] && o.owned[k] > 0) s.owned[k] = Math.floor(o.owned[k]);
    for (const k in o.ups || {}) if (resById[k] && o.ups[k]) s.ups[k] = true;
    if (o.ups && o.ups.abren) s.cash += 60000;   // recherche retirée en bêta 12 : remboursée (elle n'est plus dans s.ups ensuite)
    for (const k in o.mast || {}) if (byId[k] && o.mast[k]) s.mast[k] = { l: Math.min(MAX_MAST, Math.max(0, Math.floor(N(o.mast[k].l, 0)))), x: Math.max(0, N(o.mast[k].x, 0)), s: ['eco', 'dense'].includes(o.mast[k].s) ? o.mast[k].s : null };
    OBJ.forEach(b => { if (o.obj && o.obj[b.id]) s.obj[b.id] = true; }); ACH.forEach(a => { if (o.ach && o.ach[a.id]) s.ach[a.id] = true; });
    for (const k in s.st) s.st[k] = N((o.st || {})[k], 0);
    FAM.forEach(f => { s.mkt[f] = Math.min(3, Math.max(0.3, N((o.mkt || {})[f], 1))); s.tr[f] = N((o.tr || {})[f], 1); });
    const needOk = n => n && Object.keys(n).length && Object.keys(n).every(f => FAMILIES[f] && n[f] > 0);
    const txtOk = v => String(v || '').replace(/[<>&"]/g, '').slice(0, 60);
    const num = (c, ks) => ks.every(k => typeof c[k] === 'number' && isFinite(c[k]));
    s.con = (o.con || []).filter(c => needOk(c.need) && SLA[c.lvl] && num(c, ['id', 'pay', 'dur', 't', 'down', 'max', 'pen', 'rep', 'loss'])).slice(0, 8).map(c => ({ id: c.id, client: txtOk(c.client), f: FAMILIES[c.f] ? c.f : 'web', need: c.need, base: N(c.base, c.pay), pay: c.pay, lvl: c.lvl, dur: c.dur, t: c.t, down: c.down, max: c.max, pen: c.pen, rep: c.rep, loss: c.loss, eco: !!c.eco, grace: N(c.grace, 0), n: N(c.n, 0) }));
    s.offers = (o.offers || []).filter(c => needOk(c.need) && num(c, ['id', 'pay', 'dur', 'exp'])).slice(0, 6).map(c => ({ id: c.id, client: txtOk(c.client), f: FAMILIES[c.f] ? c.f : 'web', need: c.need, pay: c.pay, dur: c.dur, exp: c.exp, eco: !!c.eco }));
    if (o.inc && INC[o.inc.id] && o.inc.t > 0) s.inc = { id: o.inc.id, sev: N(o.inc.sev, 0.3), f: FAMILIES[o.inc.f] ? o.inc.f : 'web', t: o.inc.t, dur: N(o.inc.dur, 45), cost: N(o.inc.cost, 20), mode: ['deg', 'fix'].includes(o.inc.mode) ? o.inc.mode : null, tried: !!o.inc.tried, casc: !!o.inc.casc, hurt: N(o.inc.hurt, 0) };
    if (o.surge && FAMILIES[o.surge.f] && o.surge.t > 0) s.surge = { f: o.surge.f, t: Math.min(75, o.surge.t) };
    if (o.auto) { ['inf', 'srv', 'con', 'green'].forEach(k => { if (typeof o.auto[k] === 'boolean') s.auto[k] = o.auto[k]; }); if ([0, 0.2, 0.5, 0.8].includes(o.auto.margin)) s.auto.margin = o.auto.margin; }
    if (o.done) { s.done = {}; ['play', 'honored', 'lost', 'absorbed', 'crit', 'earned', 'rep'].forEach(k => { s.done[k] = N(o.done[k], 0); }); }
    s.hist = (o.hist || []).filter(x => typeof x === 'number' && isFinite(x)).slice(-120);
    return s;
  }
  // Héritage d'une partie 2.x : 1 bronze, 2 argent (5 Tiers), 3 or (Projet Horizon réalisé)
  function legacyOf(old) { if (!old || old.v !== 2 || !(old.earnedAll > 1000 || old.tier > 0)) return 0; return old.end ? 3 : old.tier >= 5 ? 2 : 1; }

  root.Engine3 = { FAM, FAMILIES, SERVERS, INFRA, SITES, RES, SLA, INC, OBJ, CHAPTERS, ACH, FINAL, MOVE_COST, REP_X, RISK_ODDS, GREEN_MIN, ECO_MIN, MAX_MAST, byId, resById, newState, repLevel, repProgress, mastery, mastFx, chooseSpec, mults, depthOf, famOpen, unlocked, derive, cost, room, maxBuy, buy, swapInfo, swap, sell, resState, research, options, terms, sign, decline, quit, cover, repair, soften, risk, riskCost, incHurts, topGen, infraAct, current, gateReady, move, finish, click, clickValue, tick, drain, away, AWAY_MAX, advice, serialize, load, legacyOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Engine3;
})(typeof window !== 'undefined' ? window : globalThis);
