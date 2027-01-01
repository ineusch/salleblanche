/* Uptimopolis : moteur pur (aucune dépendance au DOM). */
(function (root) {
  'use strict';
  const T = root.T || (typeof require === 'function' ? require('./lang.js') : null);   // traduction, voir lang.js
  const FAM = ['web', 'sto', 'ia', 'sci'];
  const FAMILIES = {
    web: { name: T('Web'), long: T('Web'), price: 0.30, desc: T('Sites et applis. Polyvalent.') },
    sto: { name: T('Stockage'), long: T('Stockage'), price: 0.22, desc: T('Peu gourmand en énergie, payé moins cher.') },
    ia: { name: T('IA'), long: T('IA'), price: 0.55, desc: T('Très bien payé, consomme et chauffe beaucoup.') },
    sci: { name: T('Science'), long: T('Calcul scientifique'), price: 0.42, desc: T('Bien payé, consommation moyenne.') }
  };
  // rep : niveau de réputation qui débloque le modèle
  const SERVERS = [
    { id: 'web1', f: 'web', gen: 1, name: T('Serveur 1U'), cost: 15, cap: 1, kw: 1, ch: 1, rep: 0 },
    { id: 'web2', f: 'web', gen: 2, name: T('Lame haute densité'), cost: 260, cap: 9, kw: 7, ch: 1, rep: 0, earned: 250 },
    { id: 'web3', f: 'web', gen: 3, name: T('Châssis microservices'), cost: 26000, cap: 260, kw: 150, ch: 2, rep: 6 },
    { id: 'web4', f: 'web', gen: 4, name: T('Baie hyperconvergée'), cost: 1500000, cap: 6500, kw: 2800, ch: 2, rep: 14 },
    { id: 'sto1', f: 'sto', gen: 1, name: T('Baie de disques'), cost: 420, cap: 20, kw: 4, ch: 2, rep: 0 },
    { id: 'sto2', f: 'sto', gen: 2, name: T('Baie NVMe'), cost: 24000, cap: 520, kw: 80, ch: 2, rep: 7 },
    { id: 'sto3', f: 'sto', gen: 3, name: T('Stockage objet'), cost: 1400000, cap: 13000, kw: 1500, ch: 2, rep: 15 },
    { id: 'ia1', f: 'ia', gen: 1, name: T('Nœud GPU'), cost: 900, cap: 14, kw: 22, ch: 2, rep: 0 },
    { id: 'ia2', f: 'ia', gen: 2, name: T('Cluster IA'), cost: 45000, cap: 330, kw: 380, ch: 2, rep: 8 },
    { id: 'ia3', f: 'ia', gen: 3, name: T('Usine à modèles'), cost: 2600000, cap: 8000, kw: 7000, ch: 2, rep: 16 },
    { id: 'sci1', f: 'sci', gen: 1, name: T('Nœud HPC'), cost: 700, cap: 12, kw: 12, ch: 2, rep: 0 },
    { id: 'sci2', f: 'sci', gen: 2, name: T('Supercalculateur'), cost: 36000, cap: 290, kw: 220, ch: 2, rep: 9 },
    { id: 'sci3', f: 'sci', gen: 3, name: T('Baie exascale'), cost: 2000000, cap: 7000, kw: 4200, ch: 2, rep: 17 },
    { id: 'web5', f: 'web', gen: 5, name: T('Maillage périphérique'), cost: 90000000, cap: 80000, kw: 26000, ch: 3, rep: 18 },
    { id: 'sto4', f: 'sto', gen: 4, name: T('Coffre holographique'), cost: 100000000, cap: 160000, kw: 14000, ch: 3, rep: 20 },
    { id: 'ia4', f: 'ia', gen: 4, name: T('Grappe neuromorphique'), cost: 170000000, cap: 100000, kw: 62000, ch: 3, rep: 22 },
    { id: 'sci4', f: 'sci', gen: 4, name: T('Module quantique'), cost: 150000000, cap: 88000, kw: 38000, ch: 3, rep: 24 },
    { id: 'web6', f: 'web', gen: 6, name: T('Essaim de microcentres'), cost: 6000000000, cap: 800000, kw: 210000, ch: 4, rep: 29 },
    { id: 'sto5', f: 'sto', gen: 5, name: T('Archive ADN'), cost: 6500000000, cap: 1600000, kw: 110000, ch: 4, rep: 31 },
    { id: 'ia5', f: 'ia', gen: 5, name: T('Cortex photonique'), cost: 11000000000, cap: 1000000, kw: 480000, ch: 4, rep: 33 },
    { id: 'sci5', f: 'sci', gen: 5, name: T('Réseau quantique'), cost: 9500000000, cap: 880000, kw: 300000, ch: 4, rep: 35 },
    { id: 'web7', f: 'web', gen: 7, name: T('Maille orbitale'), cost: 420000000000, cap: 8000000, kw: 1700000, ch: 5, rep: 45 },
    { id: 'sto6', f: 'sto', gen: 6, name: T('Cristal temporel'), cost: 440000000000, cap: 16000000, kw: 900000, ch: 5, rep: 44 },
    { id: 'ia6', f: 'ia', gen: 6, name: T('Esprit de ruche'), cost: 740000000000, cap: 10000000, kw: 3900000, ch: 5, rep: 47 },
    { id: 'sci6', f: 'sci', gen: 6, name: T('Oracle quantique'), cost: 650000000000, cap: 8800000, kw: 2400000, ch: 5, rep: 49 }
  ];
  // carbon : part carbonée (null = dépend du réseau local) ; price : prix relatif de l'électricité produite
  const INFRA = [
    { id: 'pw1', g: 'power', name: T('Raccordement basse tension'), cost: 40, kw: 6, carbon: null, price: 1, rep: 0 },
    { id: 'pw2', g: 'power', name: T('Panneaux solaires'), cost: 900, kw: 60, carbon: 0, price: 0.1, rep: 0, earned: 400 },
    { id: 'pw3', g: 'power', name: T('Poste haute tension'), cost: 24000, kw: 900, carbon: null, price: 0.9, rep: 4 },
    { id: 'pw4', g: 'power', name: T('Turbine à gaz'), cost: 230000, kw: 10000, carbon: 1, price: 0.5, rep: 9 },
    { id: 'pw5', g: 'power', name: T('Mini-réacteur SMR'), cost: 5000000, kw: 90000, carbon: 0.03, price: 0.6, rep: 14 },
    { id: 'pw6', g: 'power', name: T('Parc éolien en mer'), cost: 60000000, kw: 1100000, carbon: 0, price: 0.45, rep: 18 },
    { id: 'pw7', g: 'power', name: T('Réacteur à fusion'), cost: 4000000000, kw: 14000000, carbon: 0, price: 0.4, rep: 30 },
    { id: 'pw8', g: 'power', name: T('Étoile captive'), cost: 270000000000, kw: 180000000, carbon: 0, price: 0.35, rep: 44 },
    { id: 'cl1', g: 'cool', name: T('Ventilateurs'), cost: 30, kw: 5, ovh: 0.6, rep: 0 },
    { id: 'cl2', g: 'cool', name: T('Climatisation de salle'), cost: 800, kw: 60, ovh: 0.5, rep: 0, earned: 400 },
    { id: 'cl3', g: 'cool', name: T('Free cooling'), cost: 21000, kw: 900, ovh: 0.2, rep: 4 },
    { id: 'cl4', g: 'cool', name: T('Refroidissement liquide'), cost: 260000, kw: 10000, ovh: 0.12, rep: 9 },
    { id: 'cl5', g: 'cool', name: T('Immersion diphasique'), cost: 4500000, kw: 80000, ovh: 0.05, rep: 14 },
    { id: 'cl6', g: 'cool', name: T('Boucle géothermique'), cost: 55000000, kw: 1000000, ovh: 0.04, rep: 18 },
    { id: 'cl7', g: 'cool', name: T('Refroidissement radiatif'), cost: 3800000000, kw: 13000000, ovh: 0.03, rep: 30 },
    { id: 'cl8', g: 'cool', name: T('Puits cryogénique'), cost: 255000000000, kw: 170000000, ovh: 0.02, rep: 44 }
  ];
  const GROW = 1.085, GROW_I = 1.10;
  const byId = {};
  SERVERS.sort((a, b) => FAM.indexOf(a.f) - FAM.indexOf(b.f) || a.gen - b.gen);   // rangés par métier, puis par génération
  SERVERS.forEach(b => { b.g = 'srv'; byId[b.id] = b; });
  INFRA.forEach(b => { byId[b.id] = b; });

  const SITES = {
    home: { name: T('Salle d\u2019origine'), tz: 1, desc: '', grid: 0.4, bill: 1, slots: 1, cool: 1, solar: 1, con: 1, heat: 1, pue: 1 },
    paris: { name: T('Paris'), tz: 1, plus: T('Énergie nucléaire peu chère et décarbonée. Contrats +15 %.'), minus: T('Foncier cher : 15 % de baies en moins.'), grid: 0.05, bill: 0.7, slots: 0.85, cool: 1, solar: 1, con: 1.15, heat: 1, pue: 1, dem: { web: 1.4, sto: 1, ia: 1, sci: 1.2 } },
    norway: { name: T('Norvège'), tz: 1, plus: T('Hydroélectricité propre, froid naturel +40 %, canicules rares.'), minus: T('Loin des clients : contrats \u221212 %.'), grid: 0.03, bill: 0.8, slots: 1, cool: 1.4, solar: 0.5, con: 0.88, heat: 0.3, pue: 0.6, dem: { web: 0.8, sto: 1, ia: 1.6, sci: 1.4 } },
    andalusia: { name: T('Andalousie'), tz: 1, plus: T('Solaire ×3 et grands terrains : +20 % de baies.'), minus: T('Pannes de froid trois fois plus fréquentes.'), grid: 0.35, bill: 1, slots: 1.2, cool: 1, solar: 3, con: 1, heat: 3, pue: 1.2, dem: { web: 1.2, sto: 1.7, ia: 1, sci: 0.8 } },
    singapore: { name: T('Singapour'), tz: 8, ch: 3, plus: T('Marché géant : demande +50 % en Web et en IA. Contrats +10 %.'), minus: T('Un quart de baies en moins, électricité chère et carbonée, canicules fréquentes.'), grid: 0.6, bill: 1.5, slots: 0.75, cool: 0.85, solar: 1.2, con: 1.1, heat: 2, pue: 1.4, dem: { web: 1.9, sto: 1.2, ia: 1.9, sci: 1 } },
    quebec: { name: T('Québec'), tz: -5, ch: 3, plus: T('Hydroélectricité abondante, grands terrains : +15 % de baies. Science et stockage recherchés.'), minus: T('Peu de demande Web et IA sur place.'), grid: 0.02, bill: 0.6, slots: 1.15, cool: 1.25, solar: 0.7, con: 1, heat: 0.4, pue: 0.7, dem: { web: 0.7, sto: 1.6, ia: 0.8, sci: 1.9 } }
  };

  // alt : recherche concurrente. Choisir l'une ferme l'autre.
  const RES = [
    { id: 'firm', ch: 1, name: T('Firmware optimisé'), eff: T('Capacité Web +50 %'), cost: 180, fx: { fam: { web: 1.5 } } },
    { id: 'job', ch: 1, name: T('Planificateur de jobs'), eff: T('Lance un job par seconde'), cost: 350, fx: { job: 1 } },
    { id: 'aisle', ch: 1, name: T('Allées froides et chaudes'), eff: T('Refroidissement +30 %'), cost: 900, fx: { cool: 1.3 } },
    { id: 'psu', ch: 1, name: T('Alimentations Titanium'), eff: T('Consommation des serveurs \u221212 %'), cost: 1800, fx: { kw: 0.88 } },
    { id: 'rack1', ch: 1, name: T('Agrandir la salle'), eff: T('+12 baies'), cost: 3500, fx: { slots: 12 } },
    { id: 'abinf', ch: 1, name: T('Provisionnement automatique'), eff: T('Maintient seul la marge d\u2019énergie et de froid'), cost: 5000, fx: { abInf: 1 } },
    { id: 'vol', ch: 2, rep: 4, alt: 'lux', doc: T('Politique commerciale'), name: T('Vendre du volume'), eff: T('Marché libre 30 % plus profond'), cost: 15000, fx: { depth: 1.3 } },
    { id: 'lux', ch: 2, rep: 4, alt: 'vol', doc: T('Politique commerciale'), name: T('Haut de gamme'), eff: T('Contrats payés 20 % de plus'), cost: 15000, fx: { con: 1.2 } },
    { id: 'con4', ch: 2, rep: 3, name: T('Service client'), eff: T('1 contrat simultané de plus'), cost: 12000, fx: { cslots: 1 } },
    { id: 'con4b', ch: 2, rep: 5, only: 2, name: T('Équipe avant-vente'), eff: T('1 contrat simultané de plus'), cost: 60000, fx: { cslots: 1 } },
    { id: 'rack2', ch: 2, rep: 3, name: T('Deuxième salle'), eff: T('+20 baies'), cost: 30000, fx: { slots: 20 } },
    { id: 'isl1', ch: 2, rep: 4, name: T('Locaux techniques agrandis'), eff: T('+15 emplacements d\u2019énergie et de froid'), cost: 40000, fx: { islots: 15 } },
    { id: 'virt', ch: 2, rep: 5, name: T('Virtualisation'), eff: T('Capacité de tous les serveurs +25 %'), cost: 80000, fx: { cap: 1.25 } },
    { id: 'sales', ch: 2, rep: 4, name: T('Force de vente'), eff: T('Deux fois plus de demandes clients, et des contrats à la taille de votre capacité libre'), cost: 100000, fx: { sales: 1 } },
    { id: 'ppa', ch: 2, rep: 6, name: T('Contrat énergie verte'), eff: T('Facture \u221225 %, réseau 70 % moins carboné'), cost: 150000, fx: { bill: 0.75, green: 0.3 } },
    { id: 'bulk', ch: 2, rep: 7, name: T('Achats groupés'), eff: T('Équipements \u221212 %'), cost: 220000, fx: { build: 0.88 } },
    { id: 'absrv', ch: 2, rep: 7, name: T('Autoscaling'), eff: T('Rachète et remplace seul vos modèles les plus récents. Les nouveaux restent à votre choix'), cost: 250000, fx: { abSrv: 1 } },
    { id: 'eco', ch: 2, rep: 9, alt: 'solid', doc: T('Culture technique'), name: T('Sobriété'), eff: T('Consommation des serveurs \u221218 %'), cost: 700000, fx: { kw: 0.82 } },
    { id: 'solid', ch: 2, rep: 9, alt: 'eco', doc: T('Culture technique'), name: T('Résilience'), eff: T('Pannes 40 % moins graves'), cost: 700000, fx: { sev: 0.6 } },
    { id: 'rack3', ch: 2, rep: 9, name: T('Nouvelle aile'), eff: T('+30 baies'), cost: 900000, fx: { slots: 30 } },
    { id: 'con5', ch: 2, rep: 7, name: T('Direction commerciale'), eff: T('1 contrat simultané de plus'), cost: 350000, fx: { cslots: 1 } },
    { id: 'aisle2', ch: 2, rep: 10, name: T('Confinement d\u2019allée'), eff: T('Refroidissement +35 %'), cost: 1500000, fx: { cool: 1.35 } },
    { id: 'orch', ch: 2, rep: 12, name: T('Orchestrateur'), eff: T('Capacité de tous les serveurs +30 %'), cost: 4000000, fx: { cap: 1.3 } },
    { id: 'isl2', ch: 2, rep: 12, name: T('Galerie technique'), eff: T('+20 emplacements d\u2019énergie et de froid'), cost: 3000000, fx: { islots: 20 } },
    { id: 'expert', ch: 2, rep: 13, alt: 'indus', doc: T('Modèle d\u2019équipe'), name: T('Équipes expertes'), eff: T('Maîtrise acquise 75 % plus vite'), cost: 8000000, fx: { xp: 1.75 } },
    { id: 'indus', ch: 2, rep: 13, alt: 'expert', doc: T('Modèle d\u2019équipe'), name: T('Industrialisation'), eff: T('Équipements \u221220 %'), cost: 8000000, fx: { build: 0.8 } },
    { id: 'rack4', ch: 2, rep: 15, name: T('Bâtiment B'), eff: T('+40 baies'), cost: 25000000, fx: { slots: 40 } },
    { id: 'opt', ch: 2, rep: 16, name: T('Interconnexion optique'), eff: T('Capacité de tous les serveurs +40 %'), cost: 50000000, fx: { cap: 1.4 } },
    { id: 'relay', ch: 3, rep: 14, name: T('Interconnexion des campus'), eff: T('Un contrat à court de capacité est secouru par la capacité libre des autres campus. Débloque le niveau Continuité et les exercices de bascule'), cost: 20000000, fx: { relay: 1 } },
    { id: 'abgen', ch: 3, rep: 14, name: T('Autoscaling complet'), eff: T('L\u2019autoscaling installe aussi les nouveaux modèles de lui-même, sur tous les campus'), cost: 60000000, fx: { abGen: 1 } },
    { id: 'isl3', ch: 3, rep: 15, name: T('Énergie mutualisée'), eff: T('+20 emplacements d\u2019énergie et de froid par campus'), cost: 90000000, fx: { islots: 20 } },
    { id: 'deep', ch: 3, rep: 16, alt: 'wide', doc: T('Stratégie de réseau'), name: T('Campus spécialisés'), eff: T('Le bonus de vocation passe de 35 à 70 %'), cost: 200000000, fx: { voc: 0.35 } },
    { id: 'wide', ch: 3, rep: 16, alt: 'deep', doc: T('Stratégie de réseau'), name: T('Présence mondiale'), eff: T('Clients placés sur leur site préféré : +50 % au lieu de +25 %'), cost: 200000000, fx: { pref: 0.25 } },
    { id: 'con6', ch: 3, rep: 19, name: T('Bureau international'), eff: T('1 contrat simultané de plus'), cost: 1500000000, fx: { cslots: 1 } },
    { id: 'cool3', ch: 3, rep: 20, name: T('Chaleur revendue en ville'), eff: T('Refroidissement +30 %, facture \u221220 %'), cost: 3000000000, fx: { cool: 1.3, bill: 0.8 } },
    { id: 'cap3', ch: 3, rep: 21, name: T('Ordonnanceur global'), eff: T('Capacité de tous les serveurs +35 %'), cost: 9000000000, fx: { cap: 1.35 } },
    { id: 'depth3', ch: 3, rep: 23, name: T('Réseau de partenaires'), eff: T('Marché libre 30 % plus profond partout'), cost: 30000000000, fx: { depth: 1.3 } },
    { id: 'bat2', ch: 4, rep: 28, name: T('Batteries à l\u2019état solide'), eff: T('Batteries : énergie stockée +60 %'), cost: 20000000000, fx: { store: 1.6 } },
    { id: 'school', ch: 4, rep: 29, name: T('École interne'), eff: T('Vos responsables progressent deux fois plus vite'), cost: 30000000000, fx: { learn: 2 } },
    { id: 'pilot', ch: 4, rep: 30, alt: 'flex', doc: T('Métier d\u2019opérateur'), name: T('Culture d\u2019équipe'), eff: T('Effet des responsables +50 %'), cost: 50000000000, fx: { mgr: 1.5 } },
    { id: 'flex', ch: 4, rep: 30, alt: 'pilot', doc: T('Métier d\u2019opérateur'), name: T('Acteur du réseau électrique'), eff: T('Récompenses des effacements doublées'), cost: 50000000000, fx: { shed: 2 } },
    { id: 'post3', ch: 4, rep: 31, name: T('Organisation par campus'), eff: T('Un troisième poste de responsable sur chaque campus'), cost: 80000000000, fx: { posts: 1 } },
    { id: 'rack5', ch: 4, rep: 32, name: T('Baies sur deux niveaux'), eff: T('+30 baies par campus'), cost: 130000000000, fx: { slots: 30 } },
    { id: 'con7', ch: 4, rep: 33, name: T('Grands comptes'), eff: T('1 contrat simultané de plus'), cost: 200000000000, fx: { cslots: 1 } },
    { id: 'post4', ch: 4, rep: 34, name: T('Direction de campus'), eff: T('Un quatrième poste de responsable sur chaque campus'), cost: 100000000000, fx: { posts: 1 } },
    { id: 'cap4', ch: 4, rep: 35, name: T('Compilateur universel'), eff: T('Capacité de tous les serveurs +40 %'), cost: 350000000000, fx: { cap: 1.4 } },
    { id: 'pr', ch: 4, rep: 36, alt: 'prep', doc: T('Course à la licence'), name: T('Relations publiques'), eff: T('Chaque client pris à Ostral le retarde deux fois plus dans la course à la licence'), cost: 150000000000, fx: { licx: 2 } },
    { id: 'prep', ch: 4, rep: 36, alt: 'pr', doc: T('Course à la licence'), name: T('Bureau des grands comptes'), eff: T('Très grands contrats : 90 secondes de plus pour préparer, réputation +30 %'), cost: 150000000000, fx: { bigt: 90, bigr: 1.3 } },
    { id: 'broker', ch: 4, rep: 37, name: T('Courtiers en énergie'), eff: T('Facture d\u2019électricité \u221215 %'), cost: 250000000000, fx: { bill: 0.85 } },
    { id: 'frame', ch: 4, rep: 39, name: T('Contrats-cadres'), eff: T('Contrats payés 10 % de plus'), cost: 400000000000, fx: { con: 1.1 } },
    { id: 'lean', ch: 4, rep: 41, name: T('Refroidissement ciblé'), eff: T('Consommation des serveurs \u22126 %'), cost: 500000000000, fx: { kw: 0.94 } },
    { id: 'hzcp', ch: 5, rep: 44, name: T('Sauvegardes rapprochées'), eff: T('Horizon : un point de sauvegarde tous les 10 % au lieu de 20 %'), cost: 200000000000, fx: { hzcp: 0.5 } },
    { id: 'sprint', ch: 5, rep: 45, alt: 'open', doc: T('Face à Ostral'), name: T('Foncer'), eff: T('Horizon avance 25 % plus vite'), cost: 400000000000, fx: { hz: 1.25 } },
    { id: 'open', ch: 5, rep: 45, alt: 'sprint', doc: T('Face à Ostral'), name: T('Science ouverte'), eff: T('Chaque contrat pris à Ostral le retarde deux fois plus'), cost: 400000000000, fx: { rival: 2 } },
    { id: 'bat3', ch: 5, rep: 45, name: T('Batteries à fusion froide'), eff: T('Batteries quatre fois plus puissantes et plus grandes'), cost: 300000000000, fx: { store: 4, brate: 4 } },
    { id: 'con8', ch: 5, rep: 46, name: T('Diplomatie des données'), eff: T('1 contrat simultané de plus'), cost: 800000000000, fx: { cslots: 1 } },
    { id: 'rack6', ch: 5, rep: 47, name: T('Salles souterraines'), eff: T('+30 baies par campus'), cost: 1500000000000, fx: { slots: 30 } },
    { id: 'cap5', ch: 5, rep: 49, name: T('Compilateur Horizon'), eff: T('Capacité de tous les serveurs +40 %'), cost: 3000000000000, fx: { cap: 1.4 } }
  ];
  /* Grands chantiers : la fin de chaque chapitre se paie par tranches, et chaque tranche rapporte tout de suite. */
  const WORKS = [
    { id: 'w1a', ch: 1, name: T('Étude commerciale'), eff: T('Contrats payés 15 % de plus'), cost: 2500, fx: { con: 1.15 } },
    { id: 'w1b', ch: 1, name: T('Réservation du terrain'), eff: T('Deux jobs automatiques de plus par seconde'), cost: 4500, fx: { job: 2 } },
    { id: 'w1c', ch: 1, name: T('Permis de construire'), eff: T('Marché libre 15 % plus profond'), cost: 8000, fx: { depth: 1.15 } },
    { id: 'w2a', ch: 2, rep: 9, name: T('Terrain du deuxième campus'), eff: T('Contrats payés 10 % de plus'), cost: 25000000, fx: { con: 1.1 } },
    { id: 'w2b', ch: 2, rep: 11, name: T('Raccordement électrique'), eff: T('Facture d\u2019électricité \u221220 %'), cost: 35000000, fx: { bill: 0.8 } },
    { id: 'w2c', ch: 2, rep: 13, name: T('Gros \u0153uvre'), eff: T('Marché libre 15 % plus profond'), cost: 55000000, fx: { depth: 1.15 } },
    { id: 'w3a', ch: 3, rep: 19, name: T('Câble sous-marin'), eff: T('Marché libre 20 % plus profond partout'), cost: 5000000000, fx: { depth: 1.2 } },
    { id: 'w3b', ch: 3, rep: 22, name: T('Salle de crise'), eff: T('Pannes 30 % moins graves'), cost: 15000000000, fx: { sev: 0.7 } },
    { id: 'w3c', ch: 3, rep: 25, name: T('Agences régionales'), eff: T('1 contrat simultané de plus'), cost: 35000000000, fx: { cslots: 1 } },
    { id: 'w3d', ch: 3, rep: 27, name: T('Centre de pilotage mondial'), eff: T('Capacité de tous les serveurs +20 %'), cost: 80000000000, fx: { cap: 1.2 } },
    { id: 'w4a', ch: 4, rep: 31, name: T('Centre de formation'), eff: T('Effet des responsables +20 %'), cost: 50000000000, fx: { mgr: 1.2 } },
    { id: 'w4b', ch: 4, rep: 35, name: T('Salle des marchés de l\u2019énergie'), eff: T('Facture d\u2019électricité \u221230 %'), cost: 150000000000, fx: { bill: 0.7 } },
    { id: 'w4c', ch: 4, rep: 38, name: T('Siège mondial'), eff: T('Contrats payés 20 % de plus'), cost: 200000000000, fx: { con: 1.2 } },
    { id: 'w4d', ch: 4, rep: 41, name: T('Licence d\u2019opérateur mondial'), eff: T('Marché libre 30 % plus profond partout'), cost: 300000000000, fx: { depth: 1.3 } }
  ];
  const resById = {};
  RES.concat(WORKS).forEach(r => { resById[r.id] = r; });

  /* Niveaux de service : plus c'est exigeant, mieux c'est payé, et plus une panne coûte cher. */
  const SLA = {
    std: { name: T('Standard'), target: 0.88, pay: 1, pen: 60, rep: 1, loss: 1 },
    pre: { name: T('Premium'), target: 0.95, pay: 1.3, pen: 180, rep: 1.5, loss: 3 },
    cri: { name: T('Critique'), target: 0.985, pay: 1.7, pen: 400, rep: 2.2, loss: 7 },
    geo: { name: T('Continuité'), target: 0.997, pay: 2.2, pen: 600, rep: 2.6, loss: 10 }
  };
  const CLIENTS = {
    web: [T('Billetterie Entracte'), T('Boutique Mirabelle'), T('Presse du Matin'), T('Voyages Azimut'), T('Radio Tangente')],
    sto: [T('Archives Départementales'), T('Studio Longue Focale'), T('Cinémathèque du Port'), T('Cabinet Notarial Aubry'), T('Photothèque Lumen')],
    ia: [T('Atelier Synapse'), T('Traduction Babel'), T('Robotique Pivoine'), T('Assistant Ficelle'), T('Vision Agricole')],
    sci: [T('Institut du Climat'), T('Labo Protéines'), T('Observatoire du Causse'), T('Aéro Simulation'), T('Sismologie Alpine')]
  };
  const INC = {
    power: { name: T('Panne d\u2019énergie'), icon: 'grid', fix: T('Groupes électrogènes') },
    cool: { name: T('Panne de froid'), icon: 'heat', fix: T('Refroidissement d\u2019urgence') },
    srv: { name: T('Panne de serveurs'), icon: 'warn', fix: T('Intervention sur site') },
    cyber: { name: T('Cyberattaque'), icon: 'cyber', fix: T('Isolement et restauration') },
    drill: { name: T('Exercice de bascule'), icon: 'grid', fix: '' },
    test: { name: T('Test de résilience'), icon: 'grid', fix: '' }
  };
  const REPAIR_T = 12, RISK_PRICE = 0.35, RISK_ODDS = 0.6, GREEN_MIN = 0.8, ECO_MIN = 0.7, GRACE = 45;   // GRACE : délai de mise en service d'un contrat signé
  const KWP = 0.05, UPKEEP = 0.012, BASE_KW = 8, MAX_MAST = 50;
  const FINAL = { rep: 14 }, FINAL3 = { rep: 28 }, FINAL4 = { rep: 43 };
  const MAX_CAMP = 3, CAMP_REP = 18, CAMP_COST = 2e9, VOC = 0.35, PREF = 0.25, DRILL_T = 25, DRILL_WAIT = 300, DRILL_REP = 2, TEST_SEV = 0.4;
  // chapitre 4 : une journée dure 8 minutes ; pointe du soir de 18 h à 21 h, heure du campus
  const HOUR = 20, EP = 40, PEAK = [18, 21], BAT = { cost: 2e9, rate: 2500000, store: 300000000 }, SHED_REP = 3, POSTS = 2, CANDS = 3, CAND_T = 240, CAND_MAX = 40e9, CAND_QUICK = 45, MAX_LVL = 5;
  const CURVE = [[0, 0.5], [5, 0.35], [8, 1.2], [12, 0.8], [15, 0.8], [18, 1.7], [19.5, 2.3], [21, 1.6], [24, 0.5]];
  const ROLES = {
    tech: { name: T('Responsable technique'), short: T('Technique'), auto: T('Répare seul, à moitié prix, les pannes qui touchent vos clients'), fx: T('pannes moins graves de'), k: 2 },
    sales: { name: T('Responsable commercial'), short: T('Commercial'), auto: T('Signe seul les contrats que ce campus peut tenir'), fx: T('nouveaux contrats payés'), k: 1 },
    energy: { name: T('Responsable énergie'), short: T('Énergie'), auto: T('Charge, vide et agrandit seul les batteries'), fx: T('facture réduite et effacements mieux payés de'), k: 2 },
    arch: { name: T('Architecte'), short: T('Architecte'), auto: T('Optimise la capacité des serveurs du campus'), fx: T('capacité'), k: 1 }
  };
  /* Difficulté : écart entre pannes, gravité, prix des réparations, vitesse d'Ostral et délai des clients qu'il convoite. Normal = 1 partout. */
  const DIFF = {
    calm: { name: T('Détente'), desc: T('Pannes plus rares et moins graves, réparations moins chères, Ostral moins pressé.'), ev: 1.3, sev: 0.7, fix: 0.6, rival: 0.8, covet: 1.5 },
    std: { name: T('Normal'), desc: T('Le jeu tel qu\u2019il a été pensé.'), ev: 1, sev: 1, fix: 1, rival: 1, covet: 1 },
    exp: { name: T('Expert'), desc: T('Pannes plus fréquentes et plus graves, réparations plus chères, Ostral plus rapide.'), ev: 0.75, sev: 1.15, fix: 1.3, rival: 1.12, covet: 0.7 }
  }, DIFFS = ['calm', 'std', 'exp'], diffOf = s => DIFF[s.diff] || DIFF.std;
  // on peut changer en cours de route ; le score retient le niveau le plus facile utilisé, sauf pendant la première minute
  function setDiff(s, k) { if (!DIFF[k]) return false; s.low = s.play < 60 ? k : DIFFS[Math.min(DIFFS.indexOf(k), DIFFS.indexOf(s.low))]; s.diff = k; return true; }
  const PEOPLE = ['Inès Morel', 'Malik Benali', 'Sofia Lindqvist', 'Théo Garnier', 'Aiko Tanaka', 'Noah Tremblay', 'Priya Raman', 'Lucas Ferreira', 'Amina Diallo', 'Erik Solberg', 'Chloé Bertin', 'Wei Lin', 'Carmen Ortega', 'Samuel Roy', 'Nora Haddad', 'Hugo Lemaire', 'Leila Mansour', 'Tomás Rivera', 'Ingrid Holm', 'Karim Belkacem'];
  const MOVE_COST = 15000;

  function newState() {
    return {
      v: 3, ch: 1, site: 'home', cash: 15, earned: 0, chEarned: 0, owned: {}, ups: {}, clicks: 0, play: 0, chPlay: 0, rep: 0,
      mast: {}, obj: {}, con: [], offers: [], offerIn: 20, seq: 0, inc: null, evIn: 100, surge: null,
      tuto: 0, guide: true, mkt: { web: 1, sto: 1, ia: 1, sci: 1 }, tr: { web: 0, sto: 0, ia: 0, sci: 0 }, mktIn: 20,
      auto: { inf: true, srv: true, con: true, green: false, bat: true, margin: 0.2 }, autoT: 0, legacy: 0, ach: {},
      st: { honored: 0, lost: 0, absorbed: 0, handled: 0, crit: 0, cascades: 0, green: 0, geo: 0, greenNet: 0, relayed: 0, drills: 0, shed: 0, streak: 0, trained: 0, dos: 0, rvw: 0, rvl: 0, big: 0, bigl: 0 }, done: null, lic: null, big: null, bigIn: 0, fairIn: 0, camps: null, cur: 0, voc: null, chon: 0, drillIn: 0, dr: 0, hz: null, ng: 0, perk: 0, medal: 0, bat: 0, chg: 0, bmode: 'idle', pk: 0, pkd: 0, clock: 0, team: [], cands: [], candIn: 0, streak: 0, hist: [], histIn: 0, bank: 0, gd: {}, log: {}, s0: {}, diff: 'std', low: 'std', dos: null, dosIn: 150, dosL: [], fx: []
    };
  }

  /* ---------- Réputation, maîtrise ---------- */
  const repNeed = l => 4 + 1.6 * l;          // points pour passer du niveau l au suivant
  const REP_X = 1.2;                         // multiplicateur des gains (contrats et pannes absorbées), pas des pertes : il règle la durée des chapitres
  const num1 = v => T.dec(String(Math.round(v * 10) / 10));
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

  // Responsable en poste sur le campus affiché, et son effet (0,04 par étoile, 0,02 par niveau, selon le métier)
  const chief = (s, role) => s.ch > 3 ? s.team.find(t => t.at === s.cur && t.role === role) : null;
  const mgrFx = (t, m) => t ? (0.04 * t.star + 0.02 * t.lvl) * ROLES[t.role].k * (m ? m.mgr : 1) : 0;
  function mults(s) {
    const m = { cap: 1, fam: { web: 1, sto: 1, ia: 1, sci: 1 }, kw: 1, cool: 1, bill: 1, build: 1, depth: 1, con: 1, sev: 1, xp: 1, green: 1, job: 0, cslots: s.ch > 1 ? 3 : 1, slots: s.ch > 1 ? 40 : 20, islots: s.ch > 1 ? 30 : 20, abInf: 0, abSrv: 0, abGen: 0, sales: 0, relay: 0, voc: 0, pref: 0, posts: 0, store: 1, learn: 1, mgr: 1, shed: 1, hz: 1, hzcp: 1, rival: 1, brate: 1, licx: 1, bigt: 0, bigr: 1 };
    for (const id in s.ups) {
      const r = resById[id]; if (!r || !s.ups[id]) continue;
      for (const k in r.fx) {
        const v = r.fx[k];
        if (k === 'fam') for (const f in v) m.fam[f] *= v[f];
        else if (k === 'job' || k === 'sales' || k === 'relay' || k === 'voc' || k === 'pref' || k === 'posts' || k === 'cslots' || k === 'slots' || k === 'islots' || k === 'bigt' || k[0] === 'a') m[k] += v;
        else m[k] *= v;
      }
    }
    for (const x of s.fx || []) m[x.k] *= x.v;       // effets passagers des dossiers
    const st = SITES[s.site];
    if (s.ch > 1 && s.ups.rack1) m.slots -= 12;       // l'agrandissement de l'ancienne salle ne suit pas
    m.slots = Math.round(m.slots * st.slots); m.cool *= st.cool; m.con *= st.con; m.bill *= st.bill;
    m.grid = st.grid * m.green;
    if (s.camps) m.cslots += s.camps.length - 1 - (s.ups.con4b ? 1 : 0);   // le créneau de l'avant-vente devient celui du deuxième campus
    if (s.ch > 3) { m.cap *= 1 + mgrFx(chief(s, 'arch'), m); m.sev *= 1 - Math.min(0.7, mgrFx(chief(s, 'tech'), m)); m.bill *= 1 - Math.min(0.7, mgrFx(chief(s, 'energy'), m)); m.sales2 = 1 + mgrFx(chief(s, 'sales'), m); m.shedPay = 1 + mgrFx(chief(s, 'energy'), m); }
    if (s.voc) m.fam[s.voc] *= 1 + VOC + m.voc;
    if (s.ng) { m.cap *= 1 + s.perk; m.sev *= 1 + 0.15 * s.ng; }   // Nouvelle partie + : bonus des médailles, pannes plus graves
    m.sev = Math.min(1.7, m.sev * diffOf(s).sev);
    return m;
  }

  function depthOf(s, f, m) { return 60 * Math.pow(1.45, repLevel(s)) * (m || mults(s)).depth * (s.surge && s.surge.f === f ? 2 : 1) * (s.camps ? SITES[s.site].dem[f] : 1); }
  const famOpen = (s, f) => s.ch > 1 || f === 'web';
  function unlocked(s, b, L) {
    if (b.g === 'srv' && b.ch > s.ch) return false;
    return (L == null ? repLevel(s) : L) >= b.rep && (!b.earned || s.earned >= b.earned);
  }

  /* ---------- Réseau : s porte le campus affiché, les autres sont rangés dans s.camps ---------- */
  const FK = ['site', 'owned', 'inc', 'evIn', 'con', 'voc', 'chon', 'drillIn', 'dr', 'bat', 'chg', 'bmode', 'pk', 'pkd'];
  function sync(s) { if (s.camps) { const c = s.camps[s.cur]; FK.forEach(k => { c[k] = s[k]; }); } }
  function focus(s, i) {
    if (!s.camps || i === s.cur || !s.camps[i]) return false;
    sync(s); s.cur = i; const n = s.camps[i]; FK.forEach(k => { s[k] = n[k]; }); return true;
  }
  function each(s, fn) {
    if (!s.camps) { fn(0); return; }
    const k = s.cur; for (let i = 0; i < s.camps.length; i++) { focus(s, i); fn(i); } focus(s, k);
  }
  function conAll(s) { if (!s.camps) return s.con.length; let n = 0; s.camps.forEach((c, i) => { n += (i === s.cur ? s.con : c.con).length; }); return n; }
  // État de chaque campus, relais compris : la capacité libre des uns couvre le manque des autres
  function network(s) {
    const ms = [], ds = [], sh = []; each(s, i => { ms[i] = mults(s); ds[i] = base(s, ms[i]); });
    if (!s.camps || !ms[0].relay) return ds;
    const net = ds.map(() => null); let any = false;
    each(s, i => { if (!s.con.some(c => ds[i].ratio[c.id] < 0.999)) return; const n = {}; s.con.forEach(c => { for (const f in c.need) n[f] = (n[f] || 0) + c.need[f]; }); sh[i] = n; });
    sh.forEach((n, i) => { if (!n) return; for (const f in n) {
      let miss = n[f] - ds[i].avail[f];
      for (let j = 0; j < ds.length && miss > 1e-6; j++) {
        if (j === i || sh[j]) continue;
        const free = ds[j].avail[f] - ds[j].res[f] - (net[j] && net[j].give[f] || 0), x = Math.min(miss, free); if (!(x > 1e-6)) continue;
        net[i] = net[i] || { help: {}, give: {} }; net[j] = net[j] || { help: {}, give: {} };
        net[i].help[f] = (net[i].help[f] || 0) + x; net[j].give[f] = (net[j].give[f] || 0) + x; miss -= x; any = true;
      }
    } });
    if (any) each(s, i => { if (net[i]) ds[i] = base(s, ms[i], net[i]); });
    return ds;
  }
  function derive(s, m) { return s.camps ? network(s)[s.cur] : base(s, m); }
  const sum = (ds, k) => ds.reduce((a, d) => a + d[k], 0);

  const hourAt = (s, site) => ((s.clock / HOUR + SITES[site || s.site].tz) % 24 + 24) % 24;
  function curve(h) { for (let i = 1; i < CURVE.length; i++) if (h <= CURVE[i][0]) { const a = CURVE[i - 1], b = CURVE[i]; return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]); } return 0.5; }
  const priceAt = s => curve(hourAt(s)), inPeak = h => h >= PEAK[0] && h < PEAK[1];
  const toPeak = s => { const h = hourAt(s); return inPeak(h) ? 0 : ((PEAK[0] - h + 24) % 24) * HOUR; };

  function base(s, m, net) {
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
      if (inc.id === 'test') { supply *= 1 - inc.sev; cool *= 1 - inc.sev; }
      if (inc.id === 'power' || inc.casc) supply *= 1 - inc.sev * soft * (inc.id === 'power' ? 1 : 0.5);
      if (inc.id === 'cool' || inc.casc) cool *= 1 - inc.sev * soft * (inc.id === 'cool' ? 1 : 0.5);
    }
    const eff = kw > 0 ? Math.min(1, supply / kw, cool / kw) : 1;
    const cap = {}, avail = {};
    for (const f of FAM) { cap[f] = raw[f]; avail[f] = raw[f] * eff * (inc && inc.id === 'srv' && inc.f === f ? 1 - inc.sev * soft : 1) * (inc && inc.id === 'drill' ? 0 : 1); if (net) avail[f] += (net.help[f] || 0) - (net.give[f] || 0); }
    // Contrats servis en premier, les plus exigeants d'abord
    const order = { geo: -1, cri: 0, pre: 1, std: 2 }, res = { web: 0, sto: 0, ia: 0, sci: 0 }, ratio = {};
    let conRev = 0;
    s.con.slice().sort((a, b) => order[a.lvl] - order[b.lvl] || a.id - b.id).forEach(c => {
      let r = 1;
      for (const f in c.need) r = Math.min(r, (avail[f] - res[f]) / c.need[f]);
      if (c.eco && green < ECO_MIN) r = Math.min(r, 0.5);
      r = Math.max(0, Math.min(1, r)); ratio[c.id] = r;
      for (const f in c.need) res[f] += c.need[f] * r;
      conRev += c.pay * r;
    });
    // très grand contrat : servi après les autres ; sa capacité est réservée dès l'accord, il paie à la fin
    const B = s.big, bq = B && B.st !== 'offer' ? B.need[s.site] : null; let big = null;
    if (bq) { big = Math.max(0, Math.min(1, (avail[bq.f] - res[bq.f]) / bq.v)); res[bq.f] += bq.v * big; }
    const label = kw > 0 && green >= GREEN_MIN - 1e-9;
    const bonus = (1 + 0.01 * Object.keys(s.ach).length) * (1 + 0.02 * s.legacy) * (label ? 1.08 : 1);
    const cyber = inc && inc.id === 'cyber' ? 1 - 0.6 * soft : 1;
    const spot = {}, hzw = {}, hzs = hzNeed(s), hzk = hzKeep(s), rsv = {}; let spotRev = 0, hzRev = 0;
    for (const f of FAM) {
      let rest = Math.max(0, avail[f] - res[f]); const D = depthOf(s, f, m);
      if (hzk[f]) rsv[f] = avail[f] * s.hz.share;                                  // réservé d'abord : les nouveaux contrats prennent le reste
      if (hzs[f] > 0) { hzw[f] = Math.min(rest, rsv[f]);                          // les contrats déjà signés sont tenus jusqu'au bout
        rest -= hzw[f]; hzRev += hzw[f] * FAMILIES[f].price * HZ_PAY * bonus; }
      const sold = rest > 0 ? D * (1 - Math.exp(-rest / D)) : 0;
      const price = FAMILIES[f].price * s.mkt[f] * bonus * cyber * (s.surge && s.surge.f === f ? 1.5 : 1);
      spot[f] = { rest, sold, D, price, rev: sold * price, use: rest > 0 ? sold / rest : 1 };
      spotRev += sold * price;
    }
    // chapitre 4 : prix de gros selon l'heure locale, batteries
    const load = kw * eff, rate = s.ch > 3 ? s.bat * BAT.rate * m.brate : 0, store = s.ch > 3 ? s.bat * BAT.store * m.store : 0;
    const dis = s.bmode === 'out' && s.chg > 0 ? Math.min(rate, load) : 0, chg = s.bmode === 'in' && s.chg < store ? rate : 0;
    const ep = s.ch > 3 ? EP * priceAt(s) : KWP, unit = ep * priceMix * pue / 1.5 * m.bill;
    const bill = (load - dis + chg) * unit;
    const wages = s.ch > 3 ? (conRev + spotRev + hzRev) * 0.01 * s.team.reduce((a, t) => a + (t.at === s.cur ? t.star : 0), 0) : 0;
    const upkeep = (supply + cool > 2 * BASE_KW * m.cool ? (rawSupply + rawCool) * UPKEEP * 0.5 : 0);
    const revenue = conRev + spotRev + hzRev;
    return { m, net0: net || null, helped: !!(net && Object.keys(net.help).length), L: repLevel(s), kw, racks, nsrv, np, nc, supply, cool, rawSupply, rawCool, eff, cap, avail, res, ratio, big, spot, conRev, spotRev, hzw, hzRev, rsv, revenue, bill, upkeep, wages, load, dis, chg, store, rate, unit, net: revenue - bill - upkeep - wages, green, label, pue, bonus,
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
  // plusieurs remplacements d'affilée : combien l'argent en permet, et pour quel prix
  function swapPlan(s, id, n, d) {
    const q = Object.assign({}, s, { owned: Object.assign({}, s.owned) }); let k = 0, c = 0, from = null;
    for (; k < Math.min(n, 100); k++) { const i = swapInfo(q, id, d); if (!i) break; if (!from) { from = i.from; if (i.cost > s.cash) return { n: 0, cost: i.cost, from, off: i.off, full: i.full }; } if (c + i.cost > s.cash) break; c += i.cost; q.owned[i.from.id]--; q.owned[id] = (q.owned[id] || 0) + 1; }
    return from ? { n: k, cost: c, from, off: swapInfo(s, id, d).off, full: swapInfo(s, id, d).full } : null;
  }
  function sell(s, id) {
    const b = byId[id]; if (!b || !(s.owned[id] > 0)) return 0;
    const v = b.cost * 0.25; s.owned[id]--; s.cash += v; return v;
  }
  function resState(s, r, L) {
    if (s.ups[r.id]) return 'have';
    if (r.alt && s.ups[r.alt]) return 'closed';
    if (r.ch > s.ch || r.only && s.ch > r.only) return 'hidden';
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
  // only : ne calcule que ce modèle
  function options(s, d, only) {
    const out = [], ip = infraPrice(s, 'power', d.m) + infraPrice(s, 'cool', d.m), sv = s.inc; s.inc = null;
    const now = base(s, d.m), shadow = Object.assign({}, s, { owned: Object.assign({}, s.owned, { pw5: 1e6, cl5: 1e6 }) });
    const ref = base(shadow, d.m), ec = s.ch > 3 ? now.unit / Math.max(0.1, priceAt(s)) : KWP * 0.7, val = x => x.conRev + x.spotRev + x.hzRev - x.kw * ec;
    for (const b of SERVERS) {
      if (only && b.id !== only || !unlocked(s, b, d.L)) continue;
      const add = (kind, c, from) => {
        shadow.owned[b.id] = (shadow.owned[b.id] || 0) + 1; if (from) shadow.owned[from.id]--;
        const x = base(shadow, d.m), gain = val(x) - val(ref), dk = Math.max(0, x.kw - ref.kw);
        shadow.owned[b.id]--; if (from) shadow.owned[from.id]++;
        const all = c + dk * ip;
        out.push({ b, kind, cost: c, all, gain, kw: x.kw - ref.kw, from, score: gain / all });
      };
      if (room(s, b, now) > 0) add('buy', cost(s, b, 1, d.m));
      const w = swapInfo(s, b.id, now); if (w) add('swap', w.cost, w.from);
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
  // secondes avant la fin du prochain contrat, tous campus confondus
  function nextFree(s) { let t = Infinity; each(s, () => s.con.forEach(c => { t = Math.min(t, c.dur - c.t + Math.max(0, c.grace || 0)); })); return t; }
  function makeOffer(s) {
    const m = mults(s), L = repLevel(s), net = !!s.camps, fams = FAM.filter(f => famOpen(s, f)), f = pick(fams), need = {};
    const D = x => 60 * Math.pow(1.45, L) * (s.ch === 1 ? 0.8 : 1);
    const round = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.max(5, Math.round(v / p) * p); };
    // force de vente : le contrat se cale sur la capacité libre (sans jamais être plus petit qu'un contrat ordinaire)
    const d = m.sales || s.ch === 1 ? base(s, m) : null, big = {};
    // en réseau, aucune demande ne dépasse 60 % de ce que votre meilleur campus sait faire
    if (net) each(s, () => { const q = base(s); FAM.forEach(g => { big[g] = Math.max(big[g] || 0, q.cap[g]); }); });
    const size = (g, a, b) => { const v = Math.max(D(g) * rnd(a, b), d ? Math.max(0, d.avail[g] - d.res[g] - (d.rsv[g] || 0)) * rnd(a, b) : 0); return round(big[g] > 0 ? Math.min(v, big[g] * 0.6) : v); };
    need[f] = size(f, 0.25, 0.7);
    if (s.ch > 1 && Math.random() < 0.45) { const g = pick(fams.filter(x => x !== f)); need[g] = size(g, 0.15, 0.4); }
    const eco = s.ch > 1 && L >= 5 && Math.random() < 0.25;
    // En réseau, trois demandes sur quatre tiennent dans la capacité libre de l'un de vos campus ; les autres sont de gros clients, pour qui il faut faire de la place.
    // Un client disputé par Ostral tient toujours, quitte à prendre sur la part réservée à Horizon : le lui laisser est un choix, pas une fatalité.
    // Chapitres 3 et 4 : une demande disputée à la fois, seulement s'il reste un créneau pour la signer.
    const early = !!s.camps && !s.hz && s.ch > 2; let riv = hzLive(s) ? Math.random() < 0.16 : early && !s.offers.some(o => o.riv) && (conAll(s) < m.cslots || licLive(s) && nextFree(s) < 60) && Math.random() < (licLive(s) ? LIC.odds : RIVAL.odds);
    if (net && (riv || Math.random() < 0.75)) { let best = 0; each(s, () => { const q = base(s); let r = Infinity; for (const g in need) r = Math.min(r, (q.avail[g] - q.res[g] - (riv ? 0 : q.rsv[g] || 0)) * 0.85 / need[g]); best = Math.max(best, r); }); if (best < 0.08) riv = false; else if (best < 1) for (const g in need) need[g] = round(need[g] * best); }
    let pay = 0; for (const k in need) pay += need[k] * FAMILIES[k].price;
    const dur = s.ch === 1 ? 120 : Math.round(rnd(240, 540) / 30) * 30;
    const mine = net ? s.camps.map((c, i) => i === s.cur ? s.site : c.site) : [], pref = net && Math.random() < 0.6 ? pick(mine) : null;
    return { id: ++s.seq, client: pick(CLIENTS[f]), f, need, pay: pay * 1.15 * rnd(0.9, 1.15) * (net ? m.con / SITES[s.site].con : m.con) * (eco ? 1.3 : 1), dur, exp: riv && early ? RIVAL.exp * diffOf(s).covet : net ? 210 : 150, eco, pref, riv };
  }
  // En réseau, le site compte : bonus local, et bonus si c'est le site que le client préfère
  function siteMul(s, o, m) { return s.camps ? ((m || mults(s)).sales2 || 1) * SITES[s.site].con * (o.pref && o.pref === s.site ? 1 + PREF + (m || mults(s)).pref : 1) : 1; }
  function terms(o, lvl, L, mul) { const l = SLA[lvl], p = o.pay * l.pay * (mul || 1); return { pay: p, total: p * o.dur, pen: p * l.pen, down: o.dur * (1 - l.target), rep: l.rep * (o.dur / 360 * 0.5 + 0.5), loss: l.loss * (1 + (L || 0) / 8) }; }
  function sign(s, id, lvl) {
    const i = s.offers.findIndex(o => o.id === id); if (i < 0 || !SLA[lvl] || (s.ch === 1 && lvl !== 'std')) return false;
    const m = mults(s); if (conAll(s) >= m.cslots || lvl === 'geo' && !(s.camps && m.relay)) return false;
    const o = s.offers.splice(i, 1)[0]; if (o.riv) rivalLoses(s, o, m); const t = terms(o, lvl, repLevel(s), siteMul(s, o, m));
    s.con.push({ id: o.id, client: o.client, f: o.f, need: o.need, base: o.pay, pay: t.pay, lvl, dur: o.dur, t: 0, down: 0, max: t.down, pen: t.pen, rep: t.rep, loss: t.loss, eco: o.eco, grace: GRACE });
    return true;
  }
  function decline(s, id) { const i = s.offers.findIndex(o => o.id === id); if (i < 0) return false; if (s.offers[i].riv) rivalWins(s, s.offers[i]); s.offers.splice(i, 1); s.offerIn = Math.min(s.offerIn, 15); return true; }
  // Rompre de soi-même coûte la moitié de la pénalité
  function quit(s, id) {
    const i = s.con.findIndex(c => c.id === id); if (i < 0) return false;
    const c = s.con.splice(i, 1)[0]; s.cash = Math.max(0, s.cash - c.pen / 2); s.rep = Math.max(0, s.rep - c.loss / 2); s.st.lost++; return true;
  }
  // Transférer un contrat vers un autre campus : 20 s de remise en service et 15 s de paiement
  const moveFee = c => c.pay * 15;
  function transfer(s, id, j) {
    const i = s.con.findIndex(c => c.id === id), c = s.con[i]; if (!c || !s.camps || !s.camps[j] || j === s.cur || c.grace > 0 || s.cash < moveFee(c)) return false;
    s.cash -= moveFee(c); s.con.splice(i, 1); c.grace = 20; s.camps[j].con.push(c); return true;
  }
  // Un autre campus pourrait-il tenir seul ce besoin ? 1 = oui, avec la capacité libre du reste du réseau
  function backup(s, need, ds) { let r = Infinity; for (const f in need) { let x = 0; ds.forEach((d, i) => { if (i !== s.cur) x += Math.max(0, d.avail[f] - d.res[f]); }); r = Math.min(r, x / need[f]); } return r; }
  /* Exercice de bascule : on coupe le campus exprès. Les autres doivent tenir ses contrats. */
  function drillTest(s, ds) {
    if (!s.camps || !mults(s).relay || !s.con.length) return null;
    const need = {}; s.con.forEach(c => { for (const f in c.need) need[f] = (need[f] || 0) + c.need[f]; });
    ds = ds || network(s); const lack = Object.keys(need).filter(f => backup(s, { [f]: need[f] }, ds) < 1);
    return { need, lack, ok: !lack.length };
  }
  function drill(s) {
    if (!s.camps || !mults(s).relay || !s.con.length || s.con.some(c => c.grace > 0) || s.drillIn > 0) return false;
    let busy = false; each(s, () => { if (s.inc) busy = true; }); if (busy) return false;
    s.inc = { id: 'drill', sev: 1, f: 'web', t: DRILL_T, dur: DRILL_T, cost: 0, mode: null, tried: false, casc: false, hurt: 0 }; s.drillIn = DRILL_WAIT; return true;
  }
  /* Test de résilience (chapitre 2) : 40 % d'énergie et de froid en moins, volontairement. La réserve doit tenir les contrats. */
  const testInc = () => ({ id: 'test', sev: TEST_SEV, f: 'web', t: DRILL_T, dur: DRILL_T, cost: 0, mode: null, tried: false, casc: false, hurt: 0 });
  function testOk(s) { if (s.ch !== 2 || !s.con.length || s.inc) return false; s.inc = testInc(); const d = base(s); s.inc = null; return s.con.every(c => d.ratio[c.id] >= 0.999); }
  // chapitre 2 : journée portes ouvertes, de l'argent contre de la réputation
  const FAIR = { rep: 3, t: 90, wait: 240, from: 4, min: 20000 };
  const fairOn = s => s.ch === 2 && !s.done && repLevel(s) >= FAIR.from && repLevel(s) < FINAL.rep;
  const fairCost = (s, d) => { const v = Math.max(FAIR.min, netOf(s, d || derive(s)) * FAIR.t), p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
  function fair(s) { if (!fairOn(s) || s.fairIn > 0) return false; const c = fairCost(s); if (s.cash < c) return false; s.cash -= c; s.rep += FAIR.rep; s.fairIn = FAIR.wait; return true; }
  function test(s) { if (s.ch !== 2 || !s.con.length || s.inc || s.drillIn > 0 || s.con.some(c => c.grace > 0)) return false; s.inc = testInc(); s.drillIn = DRILL_WAIT; return true; }
  function stopDrill(s) { if (!s.inc || s.inc.id !== 'drill' && s.inc.id !== 'test') return false; s.inc = null; return true; }

  // Capacité libre pour un contrat : 1 = tout le besoin est couvert dès maintenant
  function cover(s, o, d) { let r = Infinity; for (const f in o.need) r = Math.min(r, (d.avail[f] - d.res[f] - (d.rsv[f] || 0)) / o.need[f]); return r; }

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
        s.con.splice(i, 1); s.rep += c.rep * REP_X; s.st.honored++; s.chon++; if (c.lvl === 'cri') s.st.crit++; if (c.lvl === 'geo') s.st.geo++;
        push(s, { t: 'honored', c });
      }
    }
    if (s.drillIn > 0) s.drillIn -= dt; if (s.fairIn > 0) s.fairIn -= dt;
  }
  function stepOffers(s, dt) {
    for (let i = s.offers.length - 1; i >= 0; i--) { s.offers[i].exp -= dt; if (s.offers[i].exp <= 0) { if (s.offers[i].riv) rivalWins(s, s.offers[i]); s.offers.splice(i, 1); } }
    if (s.ch > 1 || s.obj.o5) {
      s.offerIn -= dt;
      if (s.offerIn <= 0) { const fast = mults(s).sales; if (s.offers.length < (s.ch > 1 ? (fast ? 6 : 4) : 2)) { const o = makeOffer(s); s.offers.push(o); push(s, { t: 'offer' }); if (o.riv && !s.hz) push(s, { t: 'covet', client: o.client }); } s.offerIn = (s.ch > 1 ? rnd(25, 50) : 30) / (fast ? 2 : 1); }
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
    s.evIn = (s.ch === 1 ? rnd(150, 210) : rnd(140, 230)) * (s.camps ? 0.7 * s.camps.length : 1) * diffOf(s).ev;
    if (s.ch > 1 && Math.random() < 0.35) { const f = pick(FAM); s.surge = { f, t: 75 }; push(s, { t: 'surge', f }); return; }
    if (d.kw < 10 || d.net <= 0) { s.evIn = 30; return; }
    const w = { power: 1, cool: SITES[s.site].heat, srv: s.ch > 1 ? 0.8 : 0, cyber: s.ch > 1 ? 0.6 : 0 };
    let r = Math.random() * (w.power + w.cool + w.srv + w.cyber), id = 'power';
    for (const k in w) { if (r < w[k]) { id = k; break; } r -= w[k]; }
    const sev = (s.ch === 1 ? rnd(0.2, 0.35) : rnd(0.25, 0.55)) * d.m.sev, f = pick(FAM.filter(x => d.cap[x] > 0));
    // première panne d'un débutant : un exercice sans aucune conséquence
    if (s.guide && s.ch === 1 && !s.st.handled) { s.inc = { id: 'power', sev: 0, f: 'web', t: 60, dur: 60, cost: 0, mode: null, tried: false, casc: false, hurt: 0, safe: true }; push(s, { t: 'inc', id: 'power' }); return; }
    s.inc = { id, sev, f, t: 45, dur: 45, cost: Math.max(20, Math.round(d.net * 20 * diffOf(s).fix)), mode: null, tried: false, casc: false, hurt: 0 };
    push(s, { t: 'inc', id });
  }
  function closeInc(s, how) {
    const c = s.inc; s.inc = null;
    if (c.id === 'drill' || c.id === 'test') { if (c.hurt < 1) { if (c.id === 'test') s.st.absorbed++; else { s.st.drills++; s.dr++; } s.rep += DRILL_REP * REP_X; push(s, { t: 'drill', id: c.id, ok: true }); } else push(s, { t: 'drill', id: c.id, ok: false }); return; }
    s.st.handled++; if (c.rel && c.hurt < 1) s.st.relayed++;
    if (c.hurt < 1 && c.mode !== 'fix' && (c.id === 'power' || c.id === 'cool' || c.id === 'srv')) { s.st.absorbed++; s.rep += (s.ch > 1 ? 0.5 : 0.3) * REP_X; push(s, { t: 'absorbed', id: c.id }); }
  }
  function repair(s) { const c = s.inc; if (!c || c.id === 'drill' || c.id === 'test' || c.mode === 'fix' || s.cash < c.cost) return false; s.cash -= c.cost; c.mode = 'fix'; c.t = Math.min(c.t, REPAIR_T); c.dur = REPAIR_T; return true; }
  function soften(s) { const c = s.inc; if (!c || c.id === 'drill' || c.id === 'test' || c.mode) return false; c.mode = 'deg'; c.t *= 1.5; c.dur *= 1.5; return true; }
  const riskCost = s => s.inc ? Math.round(s.inc.cost * RISK_PRICE) : 0;
  function risk(s) {
    const c = s.inc; if (!c || c.id === 'drill' || c.id === 'test' || c.tried || c.mode || s.cash < riskCost(s)) return false;
    s.cash -= riskCost(s);
    if (Math.random() < RISK_ODDS) { closeInc(s, 'fix'); return 'ok'; }
    c.tried = true; c.t = c.dur; return 'fail';
  }
  // L'incident touche-t-il vraiment le service ?
  function incHurts(s, d) { const c = s.inc; if (!c || c.safe) return false; if (c.id === 'cyber') return true; if (c.id === 'srv' || c.id === 'drill' || c.id === 'test' || d.helped) return Object.keys(d.ratio).some(k => d.ratio[k] < 0.999); return d.eff < 0.999; }
  function stepInc(s, dt, d, busy) {
    if (s.inc) {
      const c = s.inc; c.t -= dt;
      if (incHurts(s, d)) c.hurt += dt; else if (d.helped) c.rel = true;
      // Cascade : une panne d'énergie ou de froid ignorée finit par entraîner l'autre
      if (!c.casc && !c.mode && s.ch > 1 && (c.id === 'power' || c.id === 'cool') && c.hurt > 20 && d.eff < 0.85) { c.casc = true; c.t += 20; c.dur = Math.max(c.dur, c.t); s.st.cascades++; push(s, { t: 'cascade', id: c.id }); }
      if (c.t <= 0) closeInc(s, 'end');
    } else if (s.ch > 1 || s.obj.o6) { s.evIn -= dt; if (s.evIn <= 0) { if (busy) s.evIn = 25; else spawn(s, d); } }
  }

  /* ---------- Automatisation : la routine seulement ---------- */
  // Le meilleur équipement d'énergie ou de froid à ajouter. Les petits modèles sont les moins chers au kW mais gaspillent les emplacements :
  // jamais plus petit que votre plus gros modèle installé, ni si petit qu'il en faudrait plus de six pour combler le manque.
  // Pas assez d'argent : on attend (wait), sauf si la salle manque déjà de courant ou de froid.
  function infraBest(s, g, d, need) {
    const kwOf = b => b.kw * (g === 'cool' ? d.m.cool : b.id === 'pw2' ? SITES[s.site].solar : 1), raw = g === 'power' ? d.rawSupply : d.rawCool;
    const av = INFRA.filter(b => b.g === g && unlocked(s, b, d.L) && !(s.auto.green && b.id === 'pw4')), top = Math.max(0, ...av.map(kwOf)), gap = Math.max(0, d.kw * (need || 1 + s.auto.margin) - raw);
    const have = Math.max(0, ...INFRA.filter(b => b.g === g && s.owned[b.id] > 0).map(kwOf)), min = Math.min(top, Math.max(have, gap / 6)) * 0.999;
    const l = []; for (const b of av) { if (room(s, b, d) > 0) l.push({ b, kind: 'buy', cost: cost(s, b, 1, d.m), k: kwOf(b), n: kwOf(b) }); else { const w = swapInfo(s, b.id, d), n = w ? kwOf(b) - kwOf(w.from) : 0; if (n > 0) l.push({ b, kind: 'swap', cost: w.cost, k: kwOf(b), n, from: w.from }); } }
    if (!l.length) return null;
    const cheap = q => q.reduce((a, x) => !a || x.cost / x.n < a.cost / a.n ? x : a, null), ok = l.filter(x => x.k >= min), now = cheap(ok.filter(x => x.cost <= s.cash)); if (now) return now;
    const aim = cheap(ok), down = l.filter(x => x.cost <= s.cash).sort((a, b) => b.n - a.n)[0];
    if (down && (d.kw > raw || !aim)) return down;
    return aim ? Object.assign({ wait: true }, aim) : null;
  }
  // l'autoscaling développe les modèles que vous avez choisis ; la recherche « complet » lui laisse aussi introduire les nouveaux
  const bestGen = (s, f) => Math.max(0, ...SERVERS.filter(b => b.f === f && s.owned[b.id] > 0).map(b => b.gen));
  const autoOk = (s, d, o) => { const g = bestGen(s, o.b.f); return d.m.abGen ? o.b.gen >= g : g > 0 && o.b.gen === g; };
  // Un achat qui compte : le conseil et l'autoscaling appliquent la même règle.
  // Un remplacement pèse peu sur une grande salle, mais la somme compte : seuil rapporté à une baie, s'il est vite remboursé
  const matters = (o, d) => o.gain > d.revenue * 0.002 || (o.kind === 'swap' && o.gain > d.revenue * 0.04 / d.m.slots && o.all / o.gain < 1800);
  function autoStep(s, d) {
    s._why = null;
    const need = 1 + s.auto.margin;
    const inf = d.m.abInf && s.auto.inf;
    if (inf && d.kw > 0) {
      // jusqu'à dix équipements par seconde : le manque se comble d'un coup au lieu de bloquer la suite
      for (let n = 0; n < 10; n++) {
        const lack = ['power', 'cool'].filter(g => (g === 'power' ? d.rawSupply : d.rawCool) < d.kw * need), a = lack.map(g => infraBest(s, g, d)).find(x => x); if (!a) break;
        if (a.wait) { s._why = 'wait'; return; }
        if (!(a.kind === 'buy' ? buy(s, a.b.id, 1) : swap(s, a.b.id))) break;
        s._why = 'infra'; d = base(s);
      }
      if (s._why) return;
    }
    if (d.m.abSrv && s.auto.srv && !s.inc) {
      if (d.eff < 0.999) { s._why = 'eff'; return; }
      const all = options(s, d), use = l => worthRack(l, s, d).filter(o => matters(o, d)), bq = s.big && s.big.st === 'prep' && d.big != null && d.big < 0.999 ? s.big.need[s.site].f : null;
      if (bq) { const o = all.filter(x => x.b.f === bq && x.kind === 'buy' && x.cost <= s.cash && autoOk(s, d, x)).sort((a, b) => b.b.gen - a.b.gen)[0]; if (o) buy(s, o.b.id, 1); s._why = 'big'; return; }
      // chapitre 4 : une tranche à portée passe avant un serveur de plus
      if (licLive(s)) { const w = works(4).find(x => !s.ups[x.id]); if (workOpen(s, w, d.L) && w.cost - s.cash < Math.max(0, s._net || 0) * LIC.save) { s._why = 'work'; return; } }
      const list = use(all.filter(o => autoOk(s, d, o)));
      if (!list.length) { s._why = use(all).length ? 'gen' : 'done'; return; }
      const o = list.find(x => x.all * 1.5 <= s.cash); if (!o) { s._why = 'cash'; return; }
      // il manquerait de l'énergie ou du froid pour ce serveur : il faut pouvoir payer les deux
      let left = s.cash - o.cost; const kw = (d.kw + o.kw) * need;
      for (const g of ['power', 'cool']) if (kw > (g === 'power' ? d.rawSupply : d.rawCool)) { const x = inf ? infraBest(s, g, d) : null; if (!x) { s._why = 'margin'; return; } left -= x.cost; if (x.wait || left < 0) { s._why = 'wait'; return; } }
      if (o.kind === 'buy') buy(s, o.b.id, 1); else swap(s, o.b.id);
    }
  }

  /* ---------- Objectifs : ils servent aussi de tutoriel et de fil rouge ---------- */
  const fams = d => FAM.filter(f => d.cap[f] > 0).length;
  const bestMast = s => Math.max(0, ...Object.keys(s.mast).map(k => s.mast[k].l));
  const camps = s => s.camps ? s.camps.length : 1;
  const camp = (s, fn) => { if (!s.camps) return fn(s); sync(s); return s.camps.reduce((a, c) => a + fn(c), 0); };
  // Objectifs « sur chaque campus » : ceux où il reste à faire
  const LEFT = { d1: c => !c.voc, d3: c => c.chon < 2, d7: c => !(c.dr > 0), e2: c => !(c.bat > 0) };
  function missing(s, id) { if (!s.camps || !LEFT[id]) return []; sync(s); return s.camps.filter(LEFT[id]).map(c => c.site); }
  const works = ch => WORKS.filter(w => w.ch === ch);
  const paid = (s, ch) => [works(ch).filter(w => s.ups[w.id]).length, works(ch).length];
  const OBJ = [
    { id: 'o1', ch: 1, name: T('Lancer 10 jobs'), tip: T('Utilisez « Lancer un job » : c\u2019est votre premier revenu.'), p: s => [s.clicks, 10], cash: 10 },
    { id: 'o2', ch: 1, name: T('Installer 5 serveurs'), tip: T('Onglet Salle : un serveur vend sa capacité en continu.'), p: (s, d) => [d.nsrv, 5], cash: 40 },
    { id: 'o3', ch: 1, name: T('Alimenter 15 kW à plein rendement'), tip: T('Un serveur sans courant ou sans froid ne vend rien. Suivez les deux jauges.'), p: (s, d) => [d.eff > 0.999 ? d.kw : 0, 15], cash: 80 },
    { id: 'o4', ch: 1, name: T('Terminer une recherche'), tip: T('Onglet Recherche : des améliorations permanentes.'), p: s => [Object.keys(s.ups).length, 1], cash: 150 },
    { id: 'o5', ch: 1, name: T('Atteindre 60 de capacité Web'), tip: T('Au-delà, le marché libre se sature : chaque serveur de plus rapporte moins.'), p: (s, d) => [d.cap.web, 60], cash: 300 },
    { id: 'o6', ch: 1, name: T('Honorer 2 contrats'), tip: T('Onglet Contrats : un contrat paie mieux que le marché, tant que vous tenez la capacité.'), p: s => [s.st.honored, 2], cash: 800 },
    { id: 'o7', ch: 1, name: T('Traverser 2 pannes'), tip: T('Une réserve d\u2019énergie et de froid absorbe les pannes. Sinon, à vous de décider.'), p: s => [s.st.handled, 2], cash: 2000 },
    { id: 'o8', ch: 1, name: T('Financer un vrai campus'), tip: T('Trois tranches, 15 k € en tout. Chacune donne un avantage immédiat.'), p: s => paid(s, 1), cash: 0, gate: true },
    { id: 'c1', ch: 2, name: T('Servir 2 types de charge'), tip: T('Chaque serveur a sa spécialité. Diversifier évite de saturer un seul marché.'), p: (s, d) => [fams(d), 2], cash: 3000 },
    { id: 'c2', ch: 2, name: T('Honorer 5 contrats sur le campus'), tip: T('Chaque contrat honoré augmente la réputation, qui agrandit le marché.'), p: s => [s.st.honored - (s.h0 || 0), 5], cash: 15000 },
    { id: 'c6', ch: 2, name: T('Atteindre le niveau de maîtrise 20'), tip: T('Un modèle utilisé progresse. Au niveau 20, vous choisissez sa spécialité.'), p: s => [bestMast(s), 20], cash: 20000 },
    { id: 'c3', ch: 2, name: T('Absorber 2 pannes sans coupure'), tip: T('Gardez une réserve d\u2019énergie et de froid : c\u2019est la redondance.'), p: s => [s.st.absorbed - (s.a0 || 0), 2], cash: 40000 },
    { id: 'c4', ch: 2, name: T('Réputation 6'), tip: T('Les nouvelles générations de serveurs se débloquent avec la réputation.'), p: s => [repLevel(s), 6], cash: 100000 },
    { id: 'c5', ch: 2, name: T('Honorer un contrat critique'), tip: T('Presque aucune interruption tolérée. Prévoyez la redondance d\u2019abord.'), p: s => [s.st.crit, 1], cash: 250000 },
    { id: 'c7', ch: 2, name: T('Tenir 5 minutes à 80 % décarboné'), tip: T('Le label améliore les prix et attire des clients exigeants.'), p: s => [s.st.green, 300], cash: 1e6, time: true },
    { id: 'c8', ch: 2, name: T('Servir les 4 types de charge, réputation 11'), tip: T('Un portefeuille complet pour devenir incontournable.'), p: (s, d) => [Math.min(fams(d) / 4, repLevel(s) / 11) * 11, 11], cash: 1e7 },
    { id: 'c9', ch: 2, name: T('Absorber 15 pannes sans coupure'), tip: T('Un test de résilience réussi compte aussi.'), p: s => [s.st.absorbed, 15], cash: 4e7 },
    { id: 'c10', ch: 2, name: T('Financer un deuxième campus'), tip: T('Trois tranches de travaux et la réputation ') + FINAL.rep + T('. Le chapitre 3 commence ensuite.'), p: s => [paid(s, 2)[0] + (repLevel(s) >= FINAL.rep ? 1 : 0), 4], cash: 0, gate: true },
    { id: 'd1', ch: 3, name: T('Donner une vocation à chaque campus'), tip: T('Une vocation augmente de 35 % la capacité d\u2019un métier sur ce campus. Le choix est définitif.'), p: s => [camp(s, c => c.voc ? 1 : 0), camps(s)], cash: 2e7 },
    { id: 'd2', ch: 3, name: T('Relier vos campus'), tip: T('Recherche « Interconnexion des campus » : la capacité libre de l\u2019un secourt les contrats de l\u2019autre.'), p: s => [s.ups.relay ? 1 : 0, 1], cash: 4e7 },
    { id: 'd3', ch: 3, name: T('Honorer 2 contrats sur chaque campus'), tip: T('Placez chaque client sur le campus qui a la capacité, ou sur celui qu\u2019il préfère.'), p: s => [camp(s, c => Math.min(2, c.chon)), 2 * camps(s)], cash: 1e8 },
    { id: 'd4', ch: 3, name: T('Réussir un exercice de bascule'), tip: T('Coupez un campus exprès : les autres doivent tenir ses contrats pendant 25 secondes.'), p: s => [s.st.drills, 1], cash: 2e8 },
    { id: 'd5', ch: 3, name: T('Honorer 3 contrats Continuité'), tip: T('Le niveau le mieux payé. Il exige une capacité de secours sur un autre campus.'), p: s => [s.st.geo, 3], cash: 4e8 },
    { id: 'd6', ch: 3, name: T('Ouvrir un troisième campus'), tip: T('Réputation ') + CAMP_REP + T(' et 2 Md €, depuis l\u2019onglet Ensemble.'), p: s => [camps(s), 3], cash: 3e8 },
    { id: 'd7', ch: 3, name: T('Exercice de bascule réussi sur les 3 campus'), tip: T('Chaque campus doit pouvoir s\u2019arrêter sans qu\u2019aucun client ne le remarque.'), p: s => [camp(s, c => c.dr > 0 ? 1 : 0), 3], cash: 3e9 },
    { id: 'd8', ch: 3, name: T('Honorer 20 contrats Continuité'), tip: T('Équilibrez la capacité libre entre les campus, métier par métier.'), p: s => [s.st.geo, 20], cash: 8e9 },
    { id: 'd10', ch: 3, name: T('Tenir 10 minutes avec tout le réseau à 80 % décarboné'), tip: T('Chaque campus doit atteindre 80 %. Le détail se lit en touchant la jauge Énergie.'), p: s => [s.st.greenNet, 600], cash: 2e10, time: true },
    { id: 'd9', ch: 3, name: T('Bâtir le centre de pilotage mondial'), tip: T('Quatre tranches de travaux et la réputation ') + FINAL3.rep + T('. Le chapitre 4 commence ensuite.'), p: s => [paid(s, 3)[0] + (repLevel(s) >= FINAL3.rep ? 1 : 0), 5], cash: 0, gate: true },
    { id: 'e1', ch: 4, name: T('Recruter un responsable'), tip: T('Il agit seul sur son campus. Onglet Équipe.'), p: s => [s.team.length, 1], cash: 1e10 },
    { id: 'e2', ch: 4, name: T('Installer une batterie sur chaque campus'), tip: T('Chargez-la la nuit, quand l\u2019électricité est peu chère. Videz-la à la pointe du soir.'), p: s => [camp(s, c => c.bat > 0 ? 1 : 0), camps(s)], cash: 2e10 },
    { id: 'e3', ch: 4, name: T('Réussir un effacement'), tip: T('De 18 h à 21 h, heure du campus, la batterie doit couvrir 80 % de la consommation.'), p: s => [s.st.shed, 1], cash: 4e10 },
    { id: 'e5', ch: 4, name: T('Honorer 30 contrats en tant qu\u2019opérateur'), tip: T('Un responsable commercial peut les signer pour vous.'), p: s => [s.st.honored - (s.h4 || 0), 30], cash: 4e10 },
    { id: 'e6', ch: 4, name: T('Réussir 5 effacements d\u2019affilée'), tip: T('Un seul raté remet la série à zéro. Vérifiez la batterie de chaque campus.'), p: s => [s.st.streak, 5], cash: 6e10 },
    { id: 'e4', ch: 4, name: T('Réunir les quatre métiers de responsable'), tip: T('Technique, commercial, énergie, architecte. De nouveaux candidats se présentent régulièrement.'), p: s => [new Set(s.team.map(t => t.role)).size, 4], cash: 4e10 },
    { id: 'e7', ch: 4, name: T('Former un responsable au niveau 5'), tip: T('Un responsable en poste progresse avec le temps.'), p: s => [s.st.trained ? 5 : Math.max(0, ...s.team.map(t => t.lvl)), 5], cash: 8e10 },
    { id: 'e8', ch: 4, name: T('Réussir 15 effacements'), tip: T('Agrandissez les batteries quand vos serveurs consomment plus.'), p: s => [s.st.shed, 15], cash: 1e11 },
    { id: 'e10', ch: 4, name: T('Honorer un très grand contrat'), tip: T('Il mobilise vos trois campus à la fois. Préparez la capacité demandée sur chacun.'), p: s => [s.st.big, 1], cash: 1e11 },
    { id: 'e11', ch: 4, name: T('Prendre 5 clients à Ostral pendant ce chapitre'), tip: T('Signez les demandes marquées « Ostral » avant la fin du délai. Chacune le retarde.'), p: s => [s.st.rvw - (s.s0 && s.s0.rvw || 0), 5], cash: 1e11 },
    { id: 'e12', ch: 4, name: T('Pourvoir trois postes sur chaque campus'), tip: T('Recherche « Organisation par campus », puis onglet Équipe.'), p: s => [(s.camps || []).reduce((a, c, i) => a + Math.min(3, s.team.filter(t => t.at === i).length), 0), 9], cash: 1.5e11 },
    { id: 'e13', ch: 4, name: T('Honorer 6 très grands contrats'), tip: T('Un nouveau client se présente quelques minutes après le précédent.'), p: s => [s.st.big, 6], cash: 2.5e11 },
    { id: 'e9', ch: 4, name: T('Obtenir la licence d\u2019opérateur mondial'), tip: T('Quatre tranches de travaux et la réputation ') + FINAL4.rep + T('. Le chapitre 5 commence ensuite.'), p: s => [paid(s, 4)[0] + (repLevel(s) >= FINAL4.rep ? 1 : 0), 5], cash: 0, gate: true },
    { id: 'h1', ch: 5, name: T('Lancer la première phase d\u2019Horizon'), tip: T('Carte Horizon, sur Ensemble. La part de capacité que vous lui réservez fait avancer le calcul.'), p: s => [s.hz.on || s.hz.ph ? 1 : 0, 1], cash: 2e11 },
    { id: 'h2', ch: 5, name: T('Terminer la phase Collecte'), tip: T('Elle demande surtout du stockage. Une panne non absorbée ramène au dernier point de sauvegarde.'), p: s => [Math.min(1, s.hz.ph), 1], cash: 5e11 },
    { id: 'h3', ch: 5, name: T('Prendre 3 contrats à Ostral'), tip: T('Onglet Contrats : les demandes marquées « Ostral ». Chacune le retarde.'), p: s => [s.hz.take, 3], cash: 1e12 },
    { id: 'h4', ch: 5, name: T('Terminer trois phases'), tip: T('Chaque phase demande d\u2019autres métiers. Adaptez vos salles avant qu\u2019elle commence.'), p: s => [Math.min(3, s.hz.ph), 3], cash: 3e12 },
    { id: 'h5', ch: 5, name: T('Terminer les cinq phases'), tip: T('La dernière demande les quatre métiers à la fois.'), p: s => [Math.min(5, s.hz.ph), 5], cash: 5e12 },
    { id: 'h6', ch: 5, name: T('Réussir l\u2019assemblage final'), tip: T('Deux minutes, une panne sur chaque campus. Votre réserve d\u2019énergie et de froid doit tout absorber.'), p: s => [s.hz.ok ? 1 : 0, 1], cash: 0, gate: true }
  ];
  const CHAPTERS = [
    { n: 1, name: T('La salle'), desc: T('Apprendre le métier.') }, { n: 2, name: T('Les clients'), desc: T('Quatre métiers, des contrats, une réputation.') },
    { n: 3, name: T('Le réseau'), desc: T('Plusieurs campus actifs en même temps.') }, { n: 4, name: T('L\u2019opérateur'), desc: T('Énergie jour et nuit, batteries, équipes.') }, { n: 5, name: T('Horizon'), desc: T('Le calcul du siècle, face à un rival.') }
  ];
  function current(s) { return OBJ.find(o => o.ch === s.ch && !s.obj[o.id]) || null; }
  // Un chantier s'ouvre avec sa réputation ; au chapitre 1, dès que les contrats sont connus
  function workOpen(s, w, L) { return w.ch === s.ch && !s.ups[w.id] && !s.done && (L == null ? repLevel(s) : L) >= (w.rep || 0) && (s.ch !== 1 || !!s.obj.o6); }
  function build(s, id) { const w = WORKS.find(x => x.id === id); if (!w || !workOpen(s, w) || s.cash < w.cost) return false; s.cash -= w.cost; s.ups[id] = true; if (s.ch === 4) licPaid(s, w); return true; }
  /* ---------- Bilan de chapitre : ce qui a changé depuis son début ---------- */
  const LOGK = ['honored', 'lost', 'absorbed', 'shed', 'dos', 'rvw', 'rvl', 'big'];
  // s0 : compteurs au début du chapitre ; absent des parties d'avant la 0.22, où le bilan donne les totaux
  function chLog(s) { const r = { t: s.chPlay, L: repLevel(s), all: !s.s0 }; LOGK.forEach(k => { r[k] = Math.max(0, (s.st[k] || 0) - (s.s0 && s.s0[k] || 0)); }); return r; }
  function closeCh(s) { s.log[s.ch] = chLog(s); s.s0 = {}; LOGK.forEach(k => { s.s0[k] = s.st[k] || 0; }); }
  function gateReady(s) {
    if (s.ch === 2 && s.done) return 'final';
    if (s.ch === 3 && s.done) return 'end3';
    if (s.ch === 4 && s.done) return 'end4';
    if (s.ch === 5) return s.hz && s.hz.ok && !s.done ? 'end5' : null;
    const o = current(s); if (!o || !o.gate || s.done) return null;
    const p = paid(s, s.ch); if (p[0] < p[1]) return null;
    if (s.ch === 1) return 'move';
    return repLevel(s) < [0, 0, FINAL, FINAL3, FINAL4][s.ch].rep ? null : ['', '', 'final', 'end3', 'end4'][s.ch];
  }
  function move(s, site) {
    if (gateReady(s) !== 'move' || !SITES[site] || site === 'home' || SITES[site].ch) return false;
    s.obj.o8 = true; closeCh(s);
    let v = 0; for (const id in s.owned) v += (s.owned[id] || 0) * byId[id].cost * 0.5;
    s.cash = s.cash + 12000 + v; s.owned = { web2: 4, pw2: 1, cl2: 1 }; s.site = site; s.ch = 2; s.chPlay = 0; s.con = []; s.offers = []; s.offerIn = 5; s.inc = null; s.evIn = 200; s.h0 = s.st.honored; s.a0 = s.st.absorbed;
    return true;
  }
  const START = () => ({ web3: 6, sto2: 6, pw4: 1, cl4: 1 });
  const taken = s => s.camps ? s.camps.map((c, i) => i === s.cur ? s.site : c.site) : [s.site];
  function campReady(s) { return s.ch === 3 && camps(s) < MAX_CAMP && repLevel(s) >= CAMP_REP; }
  // Ouvre un campus : gratuit au passage du chapitre 3 (les travaux sont payés), payant ensuite
  function expand(s, site) {
    if (!SITES[site] || site === 'home' || taken(s).includes(site)) return false;
    const first = gateReady(s) === 'final';
    if (!first && !(campReady(s) && s.cash >= CAMP_COST)) return false;
    if (first) { closeCh(s); if (s.done) works(2).forEach(w => { s.ups[w.id] = true; }); s.obj.c10 = true; s.done = null; s.ch = 3; s.chPlay = 0; s.offers = []; s.offerIn = 8; s.chon = 0; s.camps = [{}]; s.cur = 0; sync(s); }
    else s.cash -= CAMP_COST;
    s.camps.push({ site, owned: START(), inc: null, evIn: 240, con: [], voc: null, chon: 0, drillIn: 0, dr: 0, bat: 0, chg: 0, bmode: 'idle', pk: 0, pkd: 0 });
    focus(s, s.camps.length - 1); return true;
  }
  /* ---------- Chapitre 4 : batteries, effacement, équipes ---------- */
  const batCost = s => BAT.cost * Math.pow(1.22, s.bat) * mults(s).build;
  function buyBat(s, i) { if (i != null && i !== s.cur) { const k = s.cur; if (!focus(s, i)) return false; const r = buyBat(s); focus(s, k); return r; } if (s.ch < 4 || s.bat >= 20) return false; const c = batCost(s); if (s.cash < c) return false; s.cash -= c; s.bat++; return true; }
  function setBat(s, mode, i) {
    if (s.ch < 4 || !['in', 'out', 'idle'].includes(mode)) return false; const k = s.cur; let r = false;
    if (i != null) focus(s, i); if (s.bat > 0) { s.bmode = mode; r = true; } focus(s, k); return r;
  }
  // La batterie tient-elle 80 % de la consommation pendant toute la pointe ? 1 = oui
  function batFit(d) { const t = (PEAK[1] - PEAK[0]) * HOUR; return d.load > 0 ? Math.min(d.rate / (0.8 * d.load), d.store / (0.8 * d.load * t)) : 9; }
  function autoBat(s, d) {
    if (!s.bat) return; const h = hourAt(s), p = priceAt(s), full = s.chg >= d.store * 0.999;
    s.bmode = inPeak(h) || p > 1.4 && h > 18 ? 'out' : !full && p < 0.85 ? 'in' : 'idle';
  }
  function stepEnergy(s, dt, d) {
    const w = inPeak(hourAt(s));
    s.chg = Math.max(0, Math.min(d.store, s.chg + (d.chg - d.dis) * dt));
    if (w) { s.pk += dt; if (d.load > 0 && d.dis >= 0.8 * d.load - 1e-6) s.pkd += dt; }
    else if (s.pk > 0) {
      if (s.pk > 40 && s.bat > 0) {
        const ok = s.pkd >= 0.8 * s.pk;
        if (ok) { const c = Math.max(0, d.revenue) * 40 * d.m.shed * (d.m.shedPay || 1); s.st.shed++; s.streak++; s.st.streak = Math.max(s.st.streak, s.streak); s.rep += SHED_REP * REP_X * d.m.shed; gain(s, c); push(s, { t: 'shed', ok, site: s.site, cash: c, rep: SHED_REP * REP_X * d.m.shed }); }
        else { s.streak = 0; push(s, { t: 'shed', ok, site: s.site }); }
      }
      s.pk = 0; s.pkd = 0;
    }
    if (chief(s, 'energy')) autoBat(s, d);
    else if (s.bmode === 'out' && s.chg <= 0 || s.bmode === 'in' && s.chg >= d.store * 0.999) s.bmode = 'idle';
  }
  const posts = s => POSTS + mults(s).posts, teamMax = s => s.ups.post4 ? 14 : 12;   // toujours de quoi garder quelqu'un en réserve
  function newCand(s, role) {
    const r = Math.random(), star = r < 0.5 ? 1 : r < 0.85 ? 2 : 3, used = s.team.concat(s.cands).map(t => t.name), free = PEOPLE.filter(n => !used.includes(n));
    return { id: ++s.seq, name: pick(free.length ? free : PEOPLE), role: role || pick(Object.keys(ROLES)), star, lvl: 0, xp: 0, at: null, cost: Math.round(Math.min(CAND_MAX, Math.max(1e9, netOf(s, null) * 25)) * star) };
  }
  // métiers attendus sur les postes libres ; d'abord ceux que l'équipe n'a nulle part
  function wanted(s) {
    const R4 = Object.keys(ROLES), n = posts(s), l = [...new Set((s.camps || []).flatMap((x, i) => { const t = s.team.filter(y => y.at === i).map(y => y.role); return t.length < n ? R4.filter(r => !t.includes(r)) : []; }))], miss = R4.filter(r => !s.team.some(t => t.role === r));
    return l.some(r => miss.includes(r)) ? l.filter(r => miss.includes(r)) : l.length ? l : miss;
  }
  function freshCands(s) { s.cands = []; const w = wanted(s); for (let i = 0; i < CANDS; i++) s.cands.push(newCand(s, i === 0 && w.length ? pick(w) : null)); s.candIn = CAND_T; }
  function hire(s, id) {
    const i = s.cands.findIndex(c => c.id === id), c = s.cands[i]; if (s.ch < 4 || !c || s.cash < c.cost || s.team.length >= teamMax(s)) return false;
    s.cash -= c.cost; s.cands.splice(i, 1); s.team.push(c); if (!assign(s, c.id, s.cur)) s.camps.some((x, j) => assign(s, c.id, j)); return true;
  }
  // Campus que rejoindrait un candidat (même ordre que l'embauche), ou -1 s'il partait en réserve
  function landing(s, c) {
    if (!s.camps) return -1;
    const ok = i => !s.team.some(x => x.at === i && x.role === c.role) && s.team.filter(x => x.at === i).length < posts(s);
    return ok(s.cur) ? s.cur : s.camps.findIndex((x, i) => ok(i));
  }
  function assign(s, id, at) {
    const t = s.team.find(x => x.id === id); if (!t) return false; if (at == null) { t.at = null; return true; }
    if (!s.camps || !s.camps[at] || t.at === at || s.team.some(x => x.at === at && x.role === t.role) || s.team.filter(x => x.at === at).length >= posts(s)) return false;
    t.at = at; return true;
  }
  function fire(s, id) { const i = s.team.findIndex(t => t.id === id); if (i < 0) return false; s.team.splice(i, 1); return true; }
  const lvlNeed = l => 180 * (l + 1);
  // Promotion : au niveau maximum, une formation payante donne une étoile ; une partie de l'expérience est conservée
  const TRAIN_LVL = 2, trainCost = (s, t) => Math.round(Math.max(1e9, netOf(s, null) * 8) * (t.star + 1));
  const canTrain = t => !!t && t.star < 3 && t.lvl >= MAX_LVL;
  function train(s, id) { const t = s.team.find(x => x.id === id); if (!canTrain(t)) return false; const c = trainCost(s, t); if (s.cash < c) return false; s.cash -= c; t.star++; t.lvl = TRAIN_LVL; t.xp = 0; s.st.trained++; return true; }
  function stepTeam(s, dt, m) {
    for (const t of s.team) { if (t.at == null || t.lvl >= MAX_LVL) continue; t.xp += dt * m.learn; if (t.xp >= lvlNeed(t.lvl)) { t.xp -= lvlNeed(t.lvl); t.lvl++; push(s, { t: 'lvl', m: t }); } }
    if (s.candIn > CAND_QUICK && s.team.length < teamMax(s) && s.team.filter(t => t.at != null).length < posts(s) * s.camps.length && !s.cands.some(c => landing(s, c) >= 0)) s.candIn = CAND_QUICK;   // poste libre et personne pour lui : la relève arrive vite
    s.candIn -= dt; if (s.candIn <= 0) freshCands(s);
  }
  // Une fois par seconde : ce que les responsables font à votre place
  function stepChiefs(s) {
    if (chief(s, 'tech') && s.inc && s.inc.mode !== 'fix' && s.inc.id !== 'drill' && s.inc.id !== 'test') { const c = s.inc; if (incHurts(s, derive(s))) { if (!c.half) { c.half = true; c.cost = Math.round(c.cost / 2); } repair(s); } }
    // batterie trop juste pour la pointe : un module de plus, si la dépense reste sous le tiers de la trésorerie
    if (chief(s, 'energy') && s.auto.bat && !s.inc && s.bat < 20 && batFit(derive(s)) < 1.1 && batCost(s) * 3 <= s.cash && buyBat(s)) push(s, { t: 'bat', who: chief(s, 'energy').name, site: s.site });
    if (!chief(s, 'sales') || s.inc) return;
    // un client convoité par Ostral passe d'abord ; le dernier créneau lui est gardé, même si c'est un autre campus qui peut le servir
    const hot = s.offers.find(o => o.riv);
    for (const o of s.offers.slice().sort((a, b) => (b.riv ? 1 : 0) - (a.riv ? 1 : 0))) {
      const ds = network(s), d = ds[s.cur], m = d.m; if (conAll(s) >= m.cslots) return; if (hot && !o.riv && s.offers.includes(hot) && conAll(s) >= m.cslots - 1) return;
      if (cover(s, o, d) < 1 || o.eco && d.green < ECO_MIN) continue;
      if (o.pref && o.pref !== s.site && !o.riv && o.exp > 90) continue;                 // laisser sa chance au site préféré
      const all = Object.assign({}, o.need); s.con.forEach(c => { for (const f in c.need) all[f] = (all[f] || 0) + c.need[f]; });   // Continuité seulement si le réseau peut reprendre tout le campus
      const lvl = m.relay && backup(s, all, ds) >= 1.05 ? 'geo' : Math.min(d.mp, d.mc) > 0.8 ? 'pre' : 'std';
      if (sign(s, o.id, lvl)) push(s, { t: 'signed', who: chief(s, 'sales').name, client: o.client, lvl });
    }
  }
  function promote(s) {
    if (gateReady(s) === 'end4') {
      closeCh(s); works(4).forEach(w => { s.ups[w.id] = true; }); s.obj.e9 = true; s.done = null; s.ch = 5; s.chPlay = 0; s.offers = []; s.offerIn = 10;
      // le calcul est taillé sur votre réseau au moment où il commence
      let V = 0; each(s, () => { const d = base(s); FAM.forEach(f => { V += d.cap[f] * FAMILIES[f].price; }); });
      s.hz = newHz(Math.max(1e6, V)); return true;
    }
    if (gateReady(s) !== 'end3') return false;
    closeCh(s); s.obj.d9 = true; s.done = null; s.ch = 4; s.chPlay = 0; s.clock = 21 * HOUR; s.h4 = s.st.honored; freshCands(s); s.cash += Math.max(4e9, netOf(s, null) * 90);   // de quoi recruter et installer une batterie tout de suite
    return true;
  }
  /* ---------- Chapitre 5 : Horizon, le calcul du siècle, et Ostral, le rival ---------- */
  const HZ = [
    { name: T('Collecte'), mix: { sto: 0.7, web: 0.3 }, k: 0.3, desc: T('Rassembler les données du monde entier.') },
    { name: T('Tri'), mix: { ia: 0.5, sto: 0.5 }, k: 0.9, desc: T('Écarter le bruit, garder l\u2019utile.') },
    { name: T('Apprentissage'), mix: { ia: 0.7, web: 0.3 }, k: 1.5, desc: T('Entraîner le modèle sur tous les campus.') },
    { name: T('Simulation'), mix: { sci: 0.7, ia: 0.3 }, k: 2.4, desc: T('Vérifier chaque hypothèse par le calcul.') },
    { name: T('Synthèse'), mix: { web: 0.25, sto: 0.25, ia: 0.25, sci: 0.25 }, k: 3.8, desc: T('Réunir tous les résultats.') }
  ];
  const HZ_T = 600, HZ_PAY = 0.35, HZ_CP = 0.2, RIVAL = { name: T('Ostral'), t: 1250, take: 0.035, lose: 0.045, camp: 180, wait: 420, gap: 0.6, rush: 1.35, odds: 0.25, exp: 100, rep: 0.05 }, FIN = { t: 120, sev: 0.4, each: 25, hurt: 3 };
  const newHz = V => ({ T: HZ_T, ph: 0, on: false, w: {}, share: 0.5, V, riv: 0, won: 0, back: 0, take: 0, slow: 0, slowIn: 0, fin: null, finIn: 0, ok: false });
  const hzLive = s => s.ch === 5 && !!s.hz && !s.done;
  // travail total demandé à un métier par une phase, en unités
  const hzWork = (s, f, ph) => { const p = HZ[ph == null ? s.hz.ph : ph]; return p && p.mix[f] ? p.mix[f] * p.k * s.hz.V / FAMILIES[f].price * HZ_T : 0; };
  const hzFrac = (s, f) => { const w = hzWork(s, f); return w ? Math.min(1, (s.hz.w[f] || 0) / w) : 1; };
  // métiers qui ont encore du travail dans la phase en cours
  function hzNeed(s) { const o = {}; if (!hzLive(s) || !s.hz.on) return o; for (const f in HZ[s.hz.ph].mix) if (hzFrac(s, f) < 1) o[f] = 1; return o; }
  // Entre deux phases, rien ne presse sauf Ostral : on lance quand les salles sont prêtes
  // métiers dont une part est réservée : ceux qui travaillent, ou ceux de la phase à venir
  function hzKeep(s) { if (!hzLive(s) || s.hz.ph > 4) return {}; return s.hz.on ? hzNeed(s) : HZ[s.hz.ph].mix; }
  function hzGo(s) { if (!hzLive(s) || s.hz.on || !HZ[s.hz.ph]) return false; s.hz.on = true; s.hz.w = {}; return true; }
  function hzShare(s, v) { if (!hzLive(s) || ![0, 0.25, 0.5, 0.75, 1].includes(v)) return false; s.hz.share = v; return true; }
  // au-delà de la moitié, coordonner tous les campus coûte : chaque unité réservée avance moins le calcul
  const HZ_EFF = { 0: 1, 0.25: 1, 0.5: 1, 0.75: 0.85, 1: 0.7 }, hzEff = s => HZ_EFF[s.hz.share] || 1;
  // vitesse par métier, et temps restant de la phase au rythme actuel
  function hzRate(s, ds) { const r = {}, m = ds[0].m; for (const f in HZ[Math.min(4, s.hz.ph)].mix) r[f] = ds.reduce((a, d) => a + (d.hzw[f] || 0), 0) * m.hz * hzEff(s); return r; }
  function hzEta(s, ds) { const r = hzRate(s, ds); let t = 0; for (const f in hzNeed(s)) t = Math.max(t, r[f] > 0 ? (hzWork(s, f) - (s.hz.w[f] || 0)) / r[f] : Infinity); return t; }
  // avant Horizon, Ostral ne fait que convoiter des clients : le devancer rapporte un peu de réputation
  const rivalOn = s => hzLive(s) || !!s.camps && !s.hz && s.ch > 2, rivalRep = s => Math.round(repNeed(repLevel(s)) * RIVAL.rep * 10) / 10;
  function rivalLoses(s, o, m) {
    const z = s.hz; if (!z) { const r = rivalRep(s); s.st.rvw++; s.rep += r; licBack(s, LIC.take * m.licx); push(s, { t: 'rival', ok: true, client: o.client, rep: r }); return; }
    const x = RIVAL.take * m.rival; z.take++; z.riv = Math.max(0, z.riv - x); push(s, { t: 'rival', ok: true, client: o.client });
  }
  function rivalWins(s, o) { const z = s.hz; if (!z && s.ch > 2) { s.st.rvl++; if (licLive(s)) s.lic.riv = Math.min(4, s.lic.riv + LIC.lose); push(s, { t: 'rival', ok: false, client: o.client }); return; } if (!hzLive(s)) return; z.riv = Math.min(5, z.riv + RIVAL.lose); push(s, { t: 'rival', ok: false, client: o.client }); }
  const slowCost = s => Math.max(1e10, netOf(s, null) * 60);
  // Campagne : pendant 3 minutes, Ostral avance deux fois et demie moins vite
  function slow(s) { const z = licLive(s) ? s.lic : s.hz; if (!(licLive(s) ? z.riv < 4 : hzLive(s) && z.riv < 5) || z.slowIn > 0) return false; const c = slowCost(s); if (s.cash < c) return false; s.cash -= c; z.slow = RIVAL.camp; z.slowIn = RIVAL.wait; return true; }
  /* ---------- Chapitre 4 : la course à la licence. Elle part à la première tranche ; chaque tranche suivante se gagne si elle est financée avant lui. ---------- */
  const LIC = { t: 1060, from: 1, take: 0.025, big: 0.12, lose: 0.05, gap: 0.6, rush: 1.3, rep: 0.07, cash: 0.2, odds: 0.35, save: 420 };
  const licLive = s => s.ch === 4 && !s.done && !!s.lic && paid(s, 4)[0] < 4;
  // votre avancement en tranches : celles payées, puis la réputation et l'argent de la suivante
  function licMe(s) {
    const l = works(4), n = l.filter(w => s.ups[w.id]).length; if (n >= 4) return 4; const w = l.find(x => !s.ups[x.id]), from = n ? l[n - 1].rep : FINAL3.rep, r = repProgress(s);
    return n + 0.85 * Math.max(0, Math.min(1, (r.level + r.cur / r.need - from) / (w.rep - from))) + 0.1 * Math.min(1, s.cash / w.cost);
  }
  const licRush = s => licLive(s) && licMe(s) - s.lic.riv > LIC.gap;
  // une tranche obtenue par Ostral lui reste : on ne le fait reculer que dans celle en cours
  function licBack(s, x) { if (licLive(s)) s.lic.riv = Math.max(Math.floor(s.lic.riv), s.lic.riv - x); }
  function licPaid(s, w) {
    const z = s.lic, n = paid(s, 4)[0]; if (!z || n < 2 || z.riv >= n) return;
    const rep = Math.round(repNeed(repLevel(s)) * LIC.rep * 10) / 10, c = Math.round(w.cost * LIC.cash); z.won++; s.rep += rep; gain(s, c); push(s, { t: 'licw', n, rep, cash: c });
  }
  function stepLic(s, dt) {
    if (s.ch === 4 && !s.done && !s.lic && s.ups.w4a) { const n = paid(s, 4)[0]; s.lic = { riv: n - 1 + LIC.from, won: 0, lost: 0, slow: 0, slowIn: 0 }; if (n < 4) push(s, { t: 'lic' }); }
    const z = s.lic; if (!licLive(s)) return; if (z.slow > 0) z.slow -= dt; if (z.slowIn > 0) z.slowIn -= dt; if (z.riv >= 4) return;
    const r0 = Math.floor(z.riv); z.riv = Math.min(4, z.riv + dt / LIC.t * diffOf(s).rival * (z.slow > 0 ? 0.4 : licRush(s) ? LIC.rush : 1) * (1 + 0.1 * s.ng));
    const r1 = Math.floor(z.riv); if (r1 > r0) { const n = paid(s, 4)[0]; if (n < r1) z.lost++; push(s, { t: 'licr', n: r1, lost: n < r1 }); }
  }
  /* Très grands contrats : un client qui veut les trois campus à la fois, chacun pour un métier. On accepte, on prépare, puis on tient. */
  const BIG = { every: 270, first: 45, offer: 240, prep: 240, run: 150, tol: 20, rep: 0.075, loss: 0.1, cash: 150 };
  const bigOpen = s => s.ch === 4 && !s.done && !!s.ups.w4a && !!s.camps && s.camps.length >= 3;
  function bigNew(s) {
    const L = repLevel(s), D = 60 * Math.pow(1.45, L), fs = FAM.slice().sort(() => Math.random() - 0.5), need = {};
    const round = x => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / p) * p; }, best = {};
    each(s, () => { const d = base(s); FAM.forEach(f => { best[f] = Math.max(best[f] || 0, d.cap[f]); }); });
    // de quoi obliger à changer quelques serveurs, sans jamais dépasser ce que votre meilleur campus sait faire dans ce métier
    each(s, i => { const f = fs[i % 4], d = base(s), free = Math.max(0, d.avail[f] - d.res[f]), q = Math.max(1, round(Math.min(Math.max(D * 0.12, free * rnd(1.05, 1.5)), Math.max(D * 0.12, best[f] * 0.6)))); need[s.site] = { f, v: q }; });
    return { client: pick(CLIENTS[fs[0]]), st: 'offer', t: BIG.offer, run: 0, down: 0, need };
  }
  // campus par campus : le métier demandé et la part déjà prête
  function bigList(s, ds) { if (!s.big) return []; ds = ds || network(s); return s.camps.map((c, i) => { const site = i === s.cur ? s.site : c.site, q = s.big.need[site], d = ds[i]; return q && { i, site, f: q.f, v: q.v, r: Math.max(0, Math.min(1, s.big.st === 'offer' ? (d.avail[q.f] - d.res[q.f] - (d.rsv[q.f] || 0)) / q.v : d.big || 0)) }; }).filter(Boolean); }
  const bigRep = (s, m) => Math.round(repNeed(repLevel(s)) * BIG.rep * (m || mults(s)).bigr * 10) / 10, bigCash = s => Math.max(1e10, netOf(s, null) * BIG.cash);
  function bigGo(s) { const b = s.big; if (!b || b.st !== 'offer') return false; b.st = 'prep'; b.t = BIG.prep + mults(s).bigt; return true; }
  function bigNo(s) { if (!s.big || s.big.st === 'run') return false; s.big = null; s.bigIn = BIG.every * 0.6; return true; }
  function bigEnd(s, why) {
    const b = s.big, rep = bigRep(s), c = why === 'ok' ? bigCash(s) : 0; s.big = null; s.bigIn = BIG.every;
    if (why === 'ok') { s.st.big++; s.rep += rep; gain(s, c); licBack(s, LIC.big); } else if (why === 'lost') { s.st.bigl++; s.rep = Math.max(0, s.rep - repNeed(repLevel(s)) * BIG.loss); if (licLive(s)) s.lic.riv = Math.min(4, s.lic.riv + LIC.lose); }
    push(s, { t: 'big', why, client: b.client, rep, cash: c });
  }
  function stepBig(s, dt, ds) {
    if (!bigOpen(s)) { if (s.big) s.big = null; return; }
    if (!s.big) { if (!(s.bigIn > 0)) s.bigIn = BIG.first; s.bigIn -= dt; if (s.bigIn <= 0) { s.big = bigNew(s); push(s, { t: 'bigo', client: s.big.client }); } return; }
    const b = s.big, ok = b.st !== 'offer' && ds.every(d => d.big == null || d.big >= 0.999);
    if (b.st === 'run') { b.run += dt; if (!ok) b.down += dt; if (b.down > BIG.tol) bigEnd(s, 'lost'); else if (b.run >= BIG.run) bigEnd(s, 'ok'); return; }
    if (ok) { b.st = 'run'; b.run = 0; b.down = 0; push(s, { t: 'bigr', client: b.client }); return; }
    b.t -= dt; if (b.t <= 0) bigEnd(s, b.st === 'offer' ? 'gone' : 'late');
  }
  // Chaque campus peut-il absorber la panne de l'assemblage final ?
  function finCheck(s) { const l = []; each(s, i => { const d = base(s), need = 1 / (1 - FIN.sev * d.m.sev) - 1, have = Math.min(d.mp, d.mc); l.push({ i, site: s.site, need, have, g: d.mp <= d.mc ? 'power' : 'cool', ok: have >= need }); }); return l; }
  function finGo(s) {
    if (!hzLive(s) || s.hz.ph < 5 || s.hz.fin || s.hz.finIn > 0 || s.hz.ok) return false; let busy = false; each(s, () => { if (s.inc) busy = true; }); if (busy) return false;
    s.hz.fin = { t: 0, n: 0, hurt: 0 }; return true;
  }
  // votre avancement, en phases, et la réaction d'Ostral quand vous vous échappez
  const hzMe = s => { const z = s.hz, p = HZ[z.ph]; return z.ph + (z.on && p ? Object.keys(p.mix).reduce((a, f) => a + hzFrac(s, f) * p.mix[f], 0) : 0); };
  const rivalRush = s => hzLive(s) && s.hz.riv < 5 && s.hz.ph < 5 && hzMe(s) - s.hz.riv > RIVAL.gap;
  function stepHz(s, dt, ds) {
    const z = s.hz; if (!hzLive(s)) return;
    if (z.slow > 0) z.slow -= dt; if (z.slowIn > 0) z.slowIn -= dt; if (z.finIn > 0) z.finIn -= dt;
    const r0 = Math.floor(z.riv); if (z.riv < 5) z.riv = Math.min(5, z.riv + dt / RIVAL.t * diffOf(s).rival * (z.slow > 0 ? 0.4 : rivalRush(s) ? RIVAL.rush : 1) * (1 + 0.1 * s.ng)); if (Math.floor(z.riv) > r0) push(s, { t: 'rivalph', n: Math.floor(z.riv) });
    if (z.on) {
      const r = hzRate(s, ds); for (const f in r) z.w[f] = Math.min(hzWork(s, f), (z.w[f] || 0) + r[f] * dt);
      // une panne qui touche un campus ramène au dernier point de sauvegarde, une fois par panne
      if (z.share > 0) { let hit = false; each(s, i => { const c = s.inc; if (c && !c.hz && ['power', 'cool'].includes(c.id) && c.hurt >= 5) { c.hz = true; hit = true; } });
        if (hit) { const k = HZ_CP * ds[0].m.hzcp; let lost = 0; for (const f in r) { const w = hzWork(s, f), a = z.w[f] || 0; if (a >= w) continue; z.w[f] = Math.floor(a / w / k + 1e-9) * k * w; lost += a - z.w[f]; } if (lost > 0) { z.back++; push(s, { t: 'hzback' }); } } }
      if (Object.keys(HZ[z.ph].mix).every(f => hzFrac(s, f) >= 1 - 1e-9)) {
        const first = z.riv < z.ph + 1; if (first) z.won++; const c = Math.max(0, netOf(s, null)) * (first ? 90 : 45), rp = first ? 12 : 6; gain(s, c); s.rep += rp;
        push(s, { t: 'hzph', n: z.ph, first, cash: c, rep: rp }); z.ph++; z.w = {}; z.on = false;
      }
    }
    if (z.fin) {
      const q = z.fin; q.t += dt; let hurt = false; each(s, () => { if (s.inc && s.inc.fin && s.inc.hurt > FIN.hurt) hurt = true; });
      if (hurt) { z.fin = null; z.finIn = 60; z.back++; push(s, { t: 'fin', ok: false }); return; }
      if (q.n < s.camps.length && q.t >= 6 + q.n * 36) { const n = q.n++, k = s.cur; focus(s, n); s.inc = { id: n % 2 ? 'cool' : 'power', sev: FIN.sev * mults(s).sev, f: 'web', t: FIN.each, dur: FIN.each, cost: Math.round(Math.max(20, netOf(s, null) * 20)), mode: null, tried: false, casc: false, hurt: 0, fin: true }; focus(s, k); }
      if (q.t >= FIN.t) { z.fin = null; z.ok = true; push(s, { t: 'fin', ok: true }); }
    }
  }
  // Médaille : devancer Ostral et ne pas perdre de travail. 3 or, 2 argent, 1 bronze
  function medalOf(s) { const z = s.hz; return z.won >= 4 && z.back <= 3 ? 3 : z.won >= 2 ? 2 : 1; }
  // meilleure médaille encore possible, si toutes les phases restantes sont gagnées
  function medalMax(s) { const z = s.hz; let w = z.won; for (let i = z.ph; i < 5; i++) if (z.riv < i + 1) w++; return w >= 4 && z.back <= 3 ? 3 : w >= 2 ? 2 : 1; }
  const PERK = [0, 0.05, 0.1, 0.15];
  function again(s) {
    if (!s.done || s.ch !== 5) return null; const n = newState(); n.ng = s.ng + 1; n.perk = Math.min(1, s.perk + PERK[s.done.medal || 1]); n.medal = s.medal; n.legacy = s.legacy; n.ach = Object.assign({}, s.ach); n.tuto = -1; n.guide = false; n.bank = s.bank; n.diff = n.low = s.diff; n.gd = Object.assign({}, s.gd); return n;
  }
  function chooseVoc(s, f) { if (!s.camps || s.voc || !FAMILIES[f]) return false; s.voc = f; return true; }
  function finish(s) {
    if (gateReady(s) !== 'end5') return false;
    s.obj.h6 = true; closeCh(s); const z = s.hz, medal = medalOf(s); s.medal = Math.max(s.medal, medal);
    s.done = { medal, won: z.won, back: z.back, take: z.take, ng: s.ng, ch5: s.chPlay, play: s.play, honored: s.st.honored, lost: s.st.lost, absorbed: s.st.absorbed, crit: s.st.crit, geo: s.st.geo, drills: s.st.drills, shed: s.st.shed, earned: s.earned, rep: repLevel(s), low: s.low }; return true;
  }

  const ACH = [
    ['a1', T('Doigts de fée'), T('Lancer 50 jobs'), s => s.clicks >= 50], ['a2', T('Sans une coupure'), T('Absorber une panne'), s => s.st.absorbed >= 1],
    ['a3', T('Double alimentation'), T('Absorber 10 pannes'), s => s.st.absorbed >= 10], ['a4', T('Parole tenue'), T('Honorer 10 contrats'), s => s.st.honored >= 10],
    ['a5', T('Partenaire de confiance'), T('Honorer 50 contrats'), s => s.st.honored >= 50], ['a6', T('Zéro défaut'), T('Honorer 5 contrats critiques'), s => s.st.crit >= 5],
    ['a7', T('Quadrathlon'), T('Servir les 4 types de charge'), (s, d) => fams(d) === 4], ['a8', T('Électron vert'), T('Obtenir le label bas carbone'), (s, d) => s.ch > 1 && d.label],
    ['a9', T('Ceinture de réserve'), T('Marge de 80 % en énergie et en froid, avec 1 MW'), (s, d) => d.kw >= 1000 && d.mp >= 0.8 && d.mc >= 0.8], ['a10', T('Artisan'), T('Maîtrise 20'), s => bestMast(s) >= 20],
    ['a11', T('Maître d\u2019œuvre'), T('Maîtrise 50'), s => bestMast(s) >= 50], ['a12', T('Millionnaire'), T('Gagner 1 M €'), s => s.earned >= 1e6],
    ['a13', T('Milliardaire'), T('Gagner 1 Md €'), s => s.earned >= 1e9], ['a14', T('Dixième étage'), T('Réputation 10'), s => repLevel(s) >= 10],
    ['a15', T('Doctrine complète'), T('Trancher les trois choix de doctrine'), s => ['vol', 'lux'].some(x => s.ups[x]) && ['eco', 'solid'].some(x => s.ups[x]) && ['expert', 'indus'].some(x => s.ups[x])], ['a16', T('Effet domino'), T('Subir une panne en cascade'), s => s.st.cascades >= 1],
    ['a17', T('Deux pavillons'), T('Ouvrir un deuxième campus'), s => camps(s) >= 2], ['a18', T('Sans filet'), T('Réussir 5 exercices de bascule'), s => s.st.drills >= 5],
    ['a19', T('Main tendue'), T('Un campus en panne secouru par un autre'), s => s.st.relayed >= 1], ['a20', T('Toujours ouvert'), T('Honorer 10 contrats Continuité'), s => s.st.geo >= 10],
    ['a21', T('Heures creuses'), T('Réussir un effacement'), s => s.st.shed >= 1], ['a22', T('Dream team'), T('Trois responsables 3 étoiles'), s => s.team.filter(t => t.star === 3).length >= 3],
    ['a23', T('Horloger'), T('10 effacements d\u2019affilée'), s => s.st.streak >= 10], ['a24', T('Vingtaine'), T('Réussir 20 effacements'), s => s.st.shed >= 20],
    ['a25', T('Le calcul du siècle'), T('Achever Horizon'), s => !!(s.done && s.done.medal)], ['a26', T('Pied de nez'), T('Prendre 10 contrats à Ostral'), s => !!s.hz && s.hz.take >= 10],
    ['a27', T('Toujours devant'), T('Gagner les cinq phases d\u2019Horizon'), s => !!s.hz && s.hz.won >= 5], ['a28', T('D\u2019une traite'), T('Achever Horizon sans jamais reculer'), s => !!(s.done && s.done.medal && s.done.back === 0)]
  ].map(a => ({ id: a[0], name: a[1], desc: a[2], test: a[3] }));

  /* ---------- Boucle ---------- */
  const netOf = (s, d) => s.camps ? (typeof s._net === 'number' ? s._net : sum(network(s), 'net')) : d.net;
  function clickValue(s, d) { return 1 + 0.03 * Math.max(0, netOf(s, d)); }
  function gain(s, v) { s.cash = Math.max(0, s.cash + v); if (v > 0) { s.earned += v; s.chEarned += v; } }
  function click(s) { const v = clickValue(s, derive(s)); gain(s, v); s.clicks++; return v; }
  function tick(s, dt) {
    const ds = network(s), d = ds[s.cur] || ds[0], m = d.m, net = sum(ds, 'net');
    s._net = net; s.play += dt; s.chPlay += dt;
    gain(s, net * dt + (m.job ? m.job * clickValue(s, d) * dt : 0));
    each(s, i => {
      for (const b of SERVERS) {
        const n = s.owned[b.id]; if (!n) continue;
        const o = s.mast[b.id] = s.mast[b.id] || { l: 0, x: 0, s: null }; if (o.l >= MAX_MAST) continue;
        o.x += Math.sqrt(n) * ds[i].eff * m.xp * dt;
        while (o.x >= xpNeed(o.l) && o.l < MAX_MAST) { o.x -= xpNeed(o.l); o.l++; if (o.l === 20) push(s, { t: 'spec', id: b.id }); else if (o.l % 10 === 0) push(s, { t: 'mast', id: b.id, l: o.l }); }
      }
    });
    if (s.ch > 1 && d.label) s.st.green += dt;
    if (s.camps && ds.length >= MAX_CAMP && ds.every(x => x.label)) s.st.greenNet += dt;
    const L0 = repLevel(s); let busy = false; each(s, () => { if (s.inc) busy = true; }); if (s.hz && s.hz.fin) busy = true;
    stepMarket(s, dt);
    each(s, i => { const was = !!s.inc; stepInc(s, dt, ds[i], busy); if (!was && s.inc) busy = true; stepContracts(s, dt, ds[i]); if (s.ch > 3) stepEnergy(s, dt, ds[i]); });
    stepOffers(s, dt); stepHz(s, dt, ds); stepLic(s, dt); stepBig(s, dt, ds); stepDos(s, dt);
    if (s.ch > 3) { s.clock += dt; stepTeam(s, dt, m); }
    s.autoT += dt; if (s.autoT >= 1) { s.autoT = 0; const w = {}; each(s, i => { if (s.ch > 3) stepChiefs(s); autoStep(s, base(s)); w[i] = s._why; }); s._why = w[s.camps ? s.cur : 0]; }
    const L1 = repLevel(s); if (L1 > L0) push(s, { t: 'rep', l: L1 });
    let o = current(s);
    while (o && !o.gate) { const p = o.p(s, d); if (p[0] < p[1]) break; s.obj[o.id] = true; s.cash += o.cash; push(s, { t: 'obj', o }); o = current(s); }
    for (const a of ACH) if (!s.ach[a.id] && a.test(s, d)) { s.ach[a.id] = true; push(s, { t: 'ach', a }); }
    s.histIn -= dt; if (s.histIn <= 0) { s.histIn = 10; s.hist.push(Math.round(net * 100) / 100); if (s.hist.length > 120) s.hist.shift(); }
    return d;
  }

  /* ---------- Dossiers : une situation, deux ou trois réponses, un pari dont les chances sont affichées ----------
     Effets : cash (en secondes de revenu), rep (en part de niveau), inc (panne), et des effets passagers [clé, facteur, durée].
     Sur le contrat concerné : cpay (paiement), cdur (temps restant), cend (départ sans pénalité). Sans réponse, rien ne se passe. */
  const DOS_T = 100, DOS_WAIT = [240, 300], FX = ['con', 'cap', 'cool', 'bill', 'build', 'depth', 'sev'];
  const o = (l, sure, p, win, lose, cost) => ({ l, sure: sure || [], p: p == null ? null : p, win: win || [], lose: lose || [], cost: cost || 0 });
  const DOS = [
    { id: 'remise', cat: 'client', con: 90, name: T('Une remise contre la durée'), txt: x => x.n + T(' prolonge son contrat si vous baissez le prix.'), opt: () => [
      o(T('Accepter la remise'), [['cpay', 0.85], ['cdur', 2]]), o(T('Proposer la moitié'), 0, 0.6, [['cpay', 0.93], ['cdur', 2]]), o(T('Demander plus cher'), 0, 0.35, [['cpay', 1.15]], [['cend']])] },
    { id: 'pic', cat: 'client', con: 60, name: T('Un pic de trafic'), txt: x => x.n + T(' lance une promotion et réclame de la puissance en plus pendant deux minutes.'), opt: () => [
      o(T('Dépanner'), [['cash', 45], ['cap', 0.92, 120]]), o(T('Facturer au prix fort'), 0, 0.55, [['cash', 100], ['cap', 0.92, 120]], [['rep', -0.06]])] },
    { id: 'temoin', cat: 'client', name: T('Un client satisfait'), txt: x => x.n + T(' accepte de parler de vous en public.'), opt: () => [
      o(T('Lui offrir un mois'), [['rep', 0.15]], null, 0, 0, 40), o(T('Demander simplement'), 0, 0.5, [['rep', 0.15]])] },
    { id: 'retard', cat: 'client', name: T('Une facture en retard'), txt: x => x.n + T(' n\u2019a pas réglé sa dernière facture.'), opt: () => [
      o(T('Accepter un échéancier'), [['cash', 30]]), o(T('Relancer fermement'), 0, 0.65, [['cash', 70]], [['rep', -0.05]]), o(T('Effacer la dette'), [['rep', 0.08]])] },
    { id: 'groupe', cat: 'client', name: T('Un groupement d\u2019acheteurs'), txt: () => T('Des dizaines de petites entreprises cherchent un hébergeur commun.'), opt: () => [
      o(T('Leur ouvrir le marché libre'), [['depth', 1.15, 300]]), o(T('En faire une référence'), [['con', 1.15, 300]])] },
    { id: 'lot', cat: 'four', name: T('Un lot d\u2019occasion'), txt: () => T('Un confrère ferme et brade ses machines. Vous paieriez vos équipements moins cher pendant un moment.'), opt: () => [
      o(T('Acheter sans vérifier'), [['build', 0.7, 150]], 0.65, 0, [['inc', 'srv']]), o(T('Faire contrôler le lot'), [['build', 0.82, 150]], null, 0, 0, 20)] },
    { id: 'douane', cat: 'four', name: T('Une livraison bloquée'), txt: () => T('Vos équipements attendent en douane. Le fournisseur propose un geste.'), opt: () => [
      o(T('Prendre l\u2019avoir'), [['cash', 30]]), o(T('Exiger une remise'), 0, 0.5, [['build', 0.8, 180]])] },
    { id: 'tarif', cat: 'four', name: T('Un tarif négocié'), txt: () => T('Votre fournisseur d\u2019électricité cherche des clients stables.'), opt: () => [
      o(T('Signer tout de suite'), [['bill', 0.85, 360]]), o(T('Faire jouer la concurrence'), 0, 0.5, [['bill', 0.7, 360]], [['bill', 1.1, 180]])] },
    { id: 'fluide', cat: 'four', name: T('Un nouveau fluide'), txt: () => T('Un fabricant cherche une salle pour essayer son liquide de refroidissement.'), opt: () => [
      o(T('Prêter une baie de test'), [['cash', 25]]), o(T('L\u2019essayer en production'), 0, 0.75, [['cool', 1.25, 360], ['cash', 40]], [['inc', 'cool']])] },
    { id: 'energie', cat: 'audit', name: T('Un contrôle énergie'), txt: x => T('Un inspecteur veut vérifier votre électricité. La vôtre est décarbonée à ') + Math.floor(x.d.green * 100) + T(' %, il en attend 80.'), opt: x => [
      o(T('Lui ouvrir les portes'), 0, x.d.green >= GREEN_MIN ? 0.95 : 0.35, [['rep', 0.2]], [['cash', -30], ['rep', -0.06]]), o(T('Se faire accompagner'), [['rep', 0.12]], null, 0, 0, 35)] },
    { id: 'certif', cat: 'audit', name: T('Une certification'), txt: x => T('Un organisme vient tester votre réserve. ') + (x.safe ? T('Elle absorberait une panne grave.') : T('Elle n\u2019absorberait pas une panne grave.')), opt: x => [
      o(T('Passer l\u2019examen'), 0, x.safe ? 0.95 : 0.4, [['con', 1.12, 300], ['rep', 0.1]], [['rep', -0.06]]), x.safe ? o(T('Se préparer d\u2019abord'), [['con', 1.12, 300], ['rep', 0.1]], null, 0, 0, 30) : o(T('Se préparer d\u2019abord'), 0, 0.7, [['con', 1.12, 300], ['rep', 0.1]], 0, 30)] },
    { id: 'secours', cat: 'audit', name: T('Un exercice de secours'), txt: () => T('Le prestataire des groupes électrogènes est disponible aujourd\u2019hui.'), opt: () => [
      o(T('Exercice complet'), [['cap', 0.88, 60], ['sev', 0.7, 480]]), o(T('Version courte'), 0, 0.5, [['sev', 0.7, 480]])] },
    { id: 'faille', cat: 'secu', name: T('Une faille annoncée'), txt: () => T('Un correctif est disponible. Bien géré, il protège aussi des prochaines pannes.'), opt: () => [
      o(T('Corriger maintenant'), [['cap', 0.9, 90], ['sev', 0.75, 480]]), o(T('Corriger cette nuit'), 0, 0.7, [['sev', 0.75, 480]], [['inc', 'cyber']])] },
    { id: 'intrus', cat: 'secu', name: T('Un test d\u2019intrusion'), txt: () => T('Des chercheurs proposent d\u2019attaquer votre réseau, pour votre bien.'), opt: () => [
      o(T('Leur laisser carte blanche'), 0, 0.65, [['rep', 0.2]], [['inc', 'cyber']]), o(T('Encadrer le test'), [['rep', 0.1]], null, 0, 0, 25)] },
    { id: 'courriel', cat: 'secu', name: T('Un faux courriel'), txt: () => T('Un message piégé circule dans vos équipes. Personne n\u2019a encore cliqué.'), opt: () => [
      o(T('Former tout le monde'), [['sev', 0.8, 480]], null, 0, 0, 20), o(T('Envoyer un faux piège'), 0, 0.55, [['sev', 0.8, 480], ['rep', 0.06]], [['rep', -0.05]])] }
  ];
  const conOf = (s, q) => q && q.cid != null ? ((s.camps && q.k !== s.cur ? (s.camps[q.k] || {}).con : s.con) || []).find(c => c.id === q.cid) : null;
  // le dossier en cours, avec ses montants : ils sont figés à son arrivée, les chances suivent l'état du moment
  function dosNow(s, d) {
    const q = s.dos, f = q && DOS.find(x => x.id === q.id); if (!f) return null; d = d || derive(s);
    const x = { n: q.n, d, safe: Math.min(d.mp, d.mc) >= 1 / (1 - 0.55 * d.m.sev) - 1 };
    const eff = l => l.map(z => z[0] === 'cash' ? ['cash', Math.round(z[1] * q.u)] : z[0] === 'rep' ? ['rep', Math.round(z[1] * q.r * 10) / 10] : z);
    return { id: f.id, cat: f.cat, name: f.name, txt: f.txt(x), t: q.t, con: conOf(s, q), opts: f.opt(x).map(y => ({ l: y.l, p: y.p, cost: Math.round(y.cost * q.u), sure: eff(y.sure), win: eff(y.win), lose: eff(y.lose) })) };
  }
  function dosNew(s) {
    const live = []; each(s, i => s.con.forEach(c => { if (!(c.grace > 0)) live.push({ k: i, c, left: c.dur - c.t }); }));
    const pool = DOS.filter(f => !s.dosL.includes(f.id) && (!f.con || live.some(z => z.left > f.con))); if (!pool.length) { s.dosL = []; s.dosIn = 30; return; }
    const f = pick(pool), z = f.con ? pick(live.filter(y => y.left > f.con)) : null;
    s.dos = { id: f.id, t: DOS_T, u: Math.max(20, netOf(s, s.camps ? null : derive(s)) || 0), r: repNeed(repLevel(s)), n: z ? z.c.client : pick(CLIENTS[pick(FAM)]), cid: z ? z.c.id : null, k: z ? z.k : 0 };
    s.dosL.push(f.id); if (s.dosL.length > 7) s.dosL.shift(); push(s, { t: 'dos', name: f.name });
  }
  function dosEnd(s) { s.dos = null; s.dosIn = rnd(DOS_WAIT[0], DOS_WAIT[1]); }
  function stepDos(s, dt) {
    for (let i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t -= dt; if (s.fx[i].t <= 0) s.fx.splice(i, 1); }
    if (s.ch < 2) return;
    if (s.dos) { if (!s._read) s.dos.t -= dt; if (s.dos.t <= 0 || s.dos.cid != null && !conOf(s, s.dos)) dosEnd(s); return; }
    let busy = !!(s.hz && s.hz.fin); each(s, () => { if (s.inc) busy = true; });
    s.dosIn -= dt; if (s.dosIn <= 0 && !busy && !gateReady(s)) dosNew(s);
  }
  function dosDo(s, z, q) {
    const [k, v, t] = z, c = conOf(s, q);
    if (k === 'cash') gain(s, v); else if (k === 'rep') s.rep = Math.max(0, s.rep + v);
    else if (k === 'cpay') { if (c) c.pay *= v; } else if (k === 'cdur') { if (c) { const add = (c.dur - c.t) * (v - 1); c.max *= 1 + add / c.dur; c.dur += add; } }
    else if (k === 'cend') each(s, () => { const i = s.con.indexOf(c); if (i >= 0) s.con.splice(i, 1); });
    else if (k === 'inc') { const d = derive(s); if (!s.inc) { s.inc = { id: v, sev: rnd(0.25, 0.45) * d.m.sev, f: pick(FAM.filter(f => d.cap[f] > 0).concat(d.nsrv ? [] : ['web'])), t: 45, dur: 45, cost: Math.max(20, Math.round(d.net * 20 * diffOf(s).fix)), mode: null, tried: false, casc: false, hurt: 0 }; push(s, { t: 'inc', id: v }); } }
    else if (FX.includes(k)) { const i = s.fx.findIndex(x => x.k === k); if (i >= 0) s.fx.splice(i, 1); s.fx.push({ k, v, t, T: t }); }   // un même effet se remplace, il ne se cumule pas
  }
  // réponse au dossier : renvoie ce qui s'est passé, ou null si elle est impossible
  function dosPick(s, i, luck) {
    const n = dosNow(s), y = n && n.opts[i], q = s.dos; if (!y || y.cost > s.cash) return null;
    s.cash -= y.cost; const ok = y.p == null ? null : (luck == null ? Math.random() : luck) < y.p, l = y.sure.concat(ok === null ? [] : ok ? y.win : y.lose);
    dosEnd(s); l.forEach(z => dosDo(s, z, q)); s.st.dos++; return { name: n.name, cat: n.cat, l: y.l, ok, eff: l, cost: y.cost };
  }
  function dosSkip(s) { if (!s.dos) return false; dosEnd(s); return true; }
  // combien de contrats une baisse passagère de capacité mettrait en coupure
  function dosCut(s, v) { const t = load(serialize(s)), bad = q => { const ds = network(q); let n = 0; each(q, i => q.con.forEach(c => { if (!(c.grace > 0) && ds[i].ratio[c.id] < 0.999) n++; })); return n; }, a = bad(t); t.fx.push({ k: 'cap', v, t: 9, T: 9 }); return Math.max(0, bad(t) - a); }

  /* ---------- Absence : au retour, une petite part du revenu habituel, sur quatre heures au plus. Rien d'autre ne bouge. ---------- */
  const AWAY_MAX = 4 * 3600, AWAY_RATE = 0.05;
  function away(s, secs) {
    const old = s.bank; s.bank = 0; if (!(secs >= 60) && !old) return null;   // l'ancien temps en banque est converti une fois pour toutes
    const t = Math.min(AWAY_MAX, (secs >= 60 ? secs : 0) + old), net = Math.max(0, netOf(s, s.camps ? null : derive(s)) || 0), got = Math.round(net * t * AWAY_RATE);
    if (got > 0) gain(s, got); return { secs, t, got, full: t >= AWAY_MAX };
  }

  /* ---------- Conseil : ce qui freine, et quoi faire ---------- */
  function advice(s, d) {
    const inc = s.inc; d = d || derive(s);
    const infraTip = g => {
      const x = infraBest(s, g, d);
      return x ? { act: x.kind, id: x.b.id, label: (x.kind === 'swap' ? T('Remplacer par ') : T('Acheter ')) + x.b.name, cost: x.cost } : { act: 'tab', id: 'rech', label: T('Agrandir les locaux techniques') };
    };
    // le serveur à acheter, ou à mettre à la place d'un ancien, pour un métier qui manque
    const lackTip = lack => {
      const av = SERVERS.filter(b => b.f === lack && unlocked(s, b, d.L)); let b = av[0], sw = false;
      for (const x of av) { const c = room(s, x, d) > 0 ? cost(s, x, 1, d.m) : Infinity; if (c <= s.cash) b = x; }
      if (room(s, b, d) < 1) { const w = av.slice().reverse().map(x => swapInfo(s, x.id, d)).find(w => w && w.cost <= s.cash); if (w) { b = w.to; sw = w; } }
      return sw ? { act: 'swap', id: b.id, label: T('Remplacer par ') + b.name, cost: sw.cost } : room(s, b, d) > 0 ? { act: 'buy', id: b.id, label: T('Acheter ') + b.name, cost: cost(s, b, 1, d.m) } : { act: 'tab', id: 'salle', label: T('Libérer une baie') };
    };
    if (!d.nsrv) return { k: 'start', lvl: 'info', title: T('Aucun serveur'), text: T('Lancez des jobs, puis achetez votre premier serveur.'), tip: { act: 'buy', id: 'web1', label: T('Acheter Serveur 1U'), cost: cost(s, byId.web1, 1, d.m) } };
    if (!inc && d.eff < 0.999) {
      const g = d.supply <= d.cool ? 'power' : 'cool';
      return { k: g, lvl: 'bad', title: g === 'power' ? T('Pas assez d\u2019énergie') : T('Pas assez de froid'), text: T('Vos serveurs tournent à ') + Math.floor(d.eff * 100) + PCT, tip: infraTip(g) };
    }
    const bad = s.con.find(c => d.ratio[c.id] < 0.999);
    if (bad && !inc) {
      if (bad.eco && d.green < ECO_MIN) return { k: 'eco', lvl: 'bad', title: bad.client + T(' exige 70 % décarboné'), text: T('Votre électricité est à ') + Math.floor(d.green * 100) + PCT, tip: { act: 'tab', id: 'infra', label: T('Voir l\u2019énergie') } };
      let lack = Object.keys(bad.need).sort((a, b) => d.avail[a] / bad.need[a] - d.avail[b] / bad.need[b])[0];
      let worst = null, ws = 0; for (const f of FAM) { const tot = s.con.reduce((a, c) => a + (c.need[f] || 0), 0); if (tot > d.avail[f] && tot - d.avail[f] > ws) { ws = tot - d.avail[f]; worst = f; } }
      lack = worst || lack;
      const tip = lackTip(lack);
      return { k: 'lack', lvl: 'bad', title: T('Contrat en danger : ') + FAMILIES[lack].long, text: T('Il manque ') + T.low(FAMILIES[lack].long) + T(' pour ') + bad.client + '.', f: lack, tip };
    }
    const opts = worthRack(options(s, d), s, d).filter(o => matters(o, d)), o = opts[0];
    const useful = o && o.gain > 0 && o.all / o.gain < 900;
    // réseau : signaler d'abord ce qui presse ailleurs, puis les choix en attente
    if (s.camps) {
      const ds = network(s); let far = null;
      each(s, i => { if (!far && !s.inc && (ds[i].eff < 0.999 || s.con.some(c => ds[i].ratio[c.id] < 0.999))) far = { i, n: SITES[s.site].name, e: ds[i].eff }; });
      if (far && far.i !== s.cur) return { k: 'far', lvl: 'bad', title: far.n + T(' a besoin de vous'), text: far.e < 0.999 ? T('Énergie ou froid insuffisant sur ce campus.') : T('Un contrat y manque de capacité.'), tip: { act: 'focus', id: far.i, label: T('Aller à ') + far.n } };
      if (!s.voc) return { k: 'voc', lvl: 'warn', title: T('Choisissez la vocation de ') + SITES[s.site].name, text: T('Un métier y gagnera ') + Math.round((VOC + d.m.voc) * 100) + T(' % de capacité.'), tip: { act: 'sheet', id: 'voc', label: T('Choisir la vocation') } };
    }
    if (s.ch > 3) {
      const ds = network(s); let act = null;
      each(s, i => {
        if (act || chief(s, 'energy')) return; const d2 = ds[i], h = hourAt(s), n = SITES[s.site].name, left = d2.store - s.chg;
        if (s.bat && inPeak(h) && s.bmode !== 'out' && s.chg > 0) act = { k: 'peak', lvl: 'warn', title: T('Pointe du soir : ') + n, text: T('L\u2019électricité y est au plus cher. Videz la batterie pour réussir l\u2019effacement.'), tip: { act: 'bmode', id: 'out:' + i, label: T('Vider la batterie') } };
        else if (s.bat && priceAt(s) < 0.6 && s.bmode !== 'in' && left > d2.store * 0.05) act = { k: 'night', lvl: 'good', title: T('Heures creuses : ') + n, text: T('L\u2019électricité y est peu chère. C\u2019est le moment de charger.'), tip: { act: 'bmode', id: 'in:' + i, label: T('Charger la batterie') } };
      });
      if (act) return act;
      const spot = s.camps.findIndex((c, i) => s.team.filter(t => t.at === i).length < posts(s)), cd = spot >= 0 && s.cands.filter(c => c.cost <= s.cash && !s.team.some(t => t.at === spot && t.role === c.role)).sort((a, b) => b.star - a.star)[0];
      if (cd) return { k: 'hire', lvl: 'good', title: T('Un poste est libre'), text: cd.name + ', ' + T.low(ROLES[cd.role].name) + ', ' + cd.star + T(' étoile') + (cd.star > 1 ? 's' : '') + T(', peut rejoindre ') + SITES[taken(s)[spot]].name + '.', tip: { act: 'tab', id: 'team', label: T('Voir les candidats') } };
      let bt = null; each(s, i => { const w = batFit(ds[i]); if (s.bat < 20 && w < 1.05 && (!bt || w < bt.w)) bt = { i, w, n: SITES[s.site].name, own: s.bat, c: batCost(s) }; });
      if (bt && bt.c < Math.max(s.cash, netOf(s, d) * 120)) return { k: 'bat', lvl: 'warn', title: (bt.own ? T('Batterie trop juste : ') : T('Pas de batterie : ')) + bt.n, text: bt.own ? T('Elle couvre ') + Math.floor(bt.w * 100) + T(' % du besoin de la pointe du soir. Gardez un peu de marge.') : T('Chargée la nuit, elle vous évite de payer l\u2019électricité au plus cher.'), tip: { act: 'bat', id: '' + bt.i, label: bt.own ? T('Ajouter un module') : T('Installer une batterie'), cost: bt.c } };
    }
    if (hzLive(s)) {
      const z = s.hz, ds = network(s);
      if (z.ph >= 5 && !z.ok && !z.fin) {
        const bad = finCheck(s).find(x => !x.ok);
        if (!bad) return z.finIn > 0 ? { k: 'fin', lvl: 'info', title: T('Assemblage final bientôt possible'), text: T('Vos équipes vérifient les résultats avant un nouvel essai.'), tip: null } : { k: 'fin', lvl: 'good', title: T('Lancez l\u2019assemblage final'), text: T('Vos trois campus ont assez de réserve pour absorber les pannes.'), tip: { act: 'fin', id: '', label: T('Lancer l\u2019assemblage') } };
        if (bad.i !== s.cur) return { k: 'fin', lvl: 'warn', title: T('Réserve trop juste : ') + SITES[bad.site].name, text: T('Ce campus ne tiendrait pas pendant l\u2019assemblage final.'), tip: { act: 'focus', id: bad.i, label: T('Aller à ') + SITES[bad.site].name } };
        return { k: 'fin', lvl: 'warn', title: T('Renforcez la réserve ') + (bad.g === 'power' ? T('d\u2019énergie') : T('de froid')), text: T('Il faut +') + Math.ceil(bad.need * 100) + T(' % pour l\u2019assemblage final. Vous avez +') + Math.floor(Math.max(0, bad.have) * 100) + PCT, tip: infraTip(bad.g) };
      }
      if (z.ph < 5 && !z.on) return { k: 'hz', lvl: 'good', title: T('Lancez la phase ') + HZ[z.ph].name, text: HZ[z.ph].desc, tip: { act: 'hzgo', id: '', label: T('Lancer la phase') } };
      if (z.on && z.share === 0) return { k: 'hz', lvl: 'warn', title: T('Horizon est à l\u2019arrêt'), text: T('Confiez-lui une part de votre capacité libre.'), tip: { act: 'share', id: '0.5', label: T('Lui donner 50 %') } };
      const rv = conAll(s) < d.m.cslots && s.offers.find(o => { let ok = false; if (o.riv) each(s, i => { if (cover(s, o, ds[i]) >= 1 && !(o.eco && ds[i].green < ECO_MIN)) ok = true; }); return ok; });
      if (rv) return { k: 'rival', lvl: 'warn', title: T('Ostral convoite ') + rv.client, text: T('Signez avant lui : vous le retardez. Sinon, il prend de l\u2019avance.'), tip: { act: 'tab', id: 'clients', label: T('Voir la demande') } };
    }
    // un campus sans contrat ne peut pas réussir son exercice de bascule
    const cur = current(s);
    if (s.camps && cur && cur.id === 'd7' && conAll(s) < d.m.cslots) {
      sync(s); const e = s.camps.find(c => !(c.dr > 0) && !c.con.length);
      if (e) return { k: 'place', lvl: 'warn', title: T('Placez un contrat : ') + SITES[e.site].name, text: T('Sans contrat, ce campus ne peut pas passer son exercice de bascule.'), tip: { act: 'tab', id: 'clients', label: T('Voir les clients') } };
    }
    const due = WORKS.some(w => workOpen(s, w, d.L) && s.cash >= w.cost);   // une tranche déjà payable passe d'abord
    if (!due && s.big && s.big.st === 'offer' && !(s.inc)) { const n = bigList(s).filter(x => x.r < 0.999).length; return { k: 'big', lvl: 'good', title: T('Très grand contrat : ') + s.big.client, text: n ? T('Il veut vos trois campus à la fois. À préparer : ') + n + T(' campus.') : T('Vos trois campus sont déjà prêts.'), tip: { act: 'bigGo', id: '', label: T('Accepter et préparer') } }; }
    if (!due && s.big && s.big.st === 'prep') {
      const l = bigList(s).filter(x => x.r < 0.999), x = l.find(q => q.i === s.cur) || l[0];
      if (x && x.i !== s.cur) return { k: 'big', lvl: 'warn', title: T('À préparer : ') + SITES[x.site].name, text: T('Il y manque ') + T.low(FAMILIES[x.f].long) + T(' pour ') + s.big.client + '.', tip: { act: 'focus', id: x.i, label: T('Aller à ') + SITES[x.site].name } };
      if (x) return { k: 'big', lvl: 'warn', title: T('Il manque ') + T.low(FAMILIES[x.f].long), text: Math.floor(x.r * 100) + (T.code === 'en' ? '%' : ' %') + T(' de ce que demande ') + s.big.client + T(' ici.'), f: x.f, tip: lackTip(x.f) };
    }
    // chantier finançable : c'est la meilleure dépense, elle fait avancer le chapitre et rapporte tout de suite
    const wk = WORKS.filter(w => workOpen(s, w, d.L)).sort((a, b) => a.cost - b.cost)[0], nt = netOf(s, d);
    if (wk && s.cash >= wk.cost) return { k: 'work', lvl: 'good', title: T('Lancez les travaux : ') + wk.name, text: wk.eff + '.', tip: { act: 'work', id: wk.id, label: T('Financer'), cost: wk.cost } };
    if (wk && s.cash < wk.cost && nt > 0) {
      const left = (wk.cost - s.cash) / nt;
      if (left < 600 && !(o && o.gain > 0 && o.all / o.gain < left)) {
        const sign = s.offers.length && conAll(s) < d.m.cslots;
        return { k: 'save', lvl: 'good', title: T('Prochaine tranche : ') + wk.name, text: wk.eff + T('. Un serveur de plus la retarderait.') + (sign ? T(' Un contrat, lui, l\u2019avancerait.') : ''), wait: left, tip: sign ? { act: 'tab', id: 'clients', label: T('Voir les clients') } : { act: 'work', id: wk.id, label: T('Financer'), cost: wk.cost } };
      }
    }
    if (!useful && d.nsrv > 4) {
      const why = T('Un serveur de plus ne se rembourserait pas : le marché libre n\u2019achète presque plus. ');
      // créneau libre : le contrat est la réponse (au chapitre 1, seulement une fois l'objectif « contrats » ouvert)
      const free = conAll(s) < d.m.cslots && (s.ch > 1 || s.obj.o5); let fit = false;
      if (free) { const ds = network(s); each(s, i => { if (s.offers.some(o => cover(s, o, ds[i]) >= 1 && !(o.eco && ds[i].green < ECO_MIN))) fit = true; }); }
      if (fit) return { k: 'market', lvl: 'warn', title: T('Signez un contrat'), text: why + T('Un client attend et paiera votre capacité invendue.'), tip: { act: 'tab', id: 'clients', label: T('Voir la demande') } };
      if (s.ch === 2 && !(s.drillIn > 0) && !s.con.some(c => c.grace > 0) && testOk(s)) return { k: 'drill', lvl: 'good', title: T('Tentez un test de résilience'), text: T('Votre réserve peut tenir vos contrats. Réussi, il rapporte ') + num1(DRILL_REP * REP_X) + T(' points de réputation et compte comme une panne absorbée.'), tip: { act: 'test', id: '', label: T('Lancer le test') } };
      // rien à acheter, créneaux pleins : l'exercice de bascule est l'action utile
      if (s.camps && d.m.relay) {
        // mis en avant seulement pour un campus jamais testé ; ensuite il reste disponible dans sa fiche
        const ds = network(s); let ok = null, name = ''; each(s, i => { if (ok != null || s.dr > 0 || s.inc || s.drillIn > 0 || s.con.some(c => c.grace > 0)) return; const t = drillTest(s, ds); if (t && t.ok) { ok = i; name = SITES[s.site].name; } });
        if (ok != null) return { k: 'drill', lvl: 'good', title: T('Tentez un exercice de bascule'), text: T('Le reste du réseau peut tenir les contrats de ') + name + T('. Réussi, il rapporte ') + num1(DRILL_REP * REP_X) + T(' points de réputation.'), tip: { act: 'sheet', id: 'camp:' + ok, label: T('Préparer l\u2019exercice') } };
      }
      if (free) return s.offers.length ? { k: 'market', lvl: 'info', title: T('Demandes trop grosses'), text: T('Aucun client en attente ne tient dans votre capacité libre. Refusez une demande pour en recevoir une autre plus vite, ou libérez de la place.'), tip: { act: 'tab', id: 'clients', label: T('Voir les demandes') } }
        : { k: 'market', lvl: 'info', title: T('Attendez un client'), text: why + T('La prochaine demande de contrat arrive d\u2019ici 30 secondes.'), tip: null };
      const left = s.con.length ? Math.min(...s.con.map(c => c.dur - c.t + Math.max(0, c.grace || 0))) : 0;
      const slot = RES.find(r => r.fx && r.fx.cslots && resState(s, r, d.L) === 'open');
      const full = conAll(s) >= d.m.cslots;
      return { k: 'market', lvl: 'info', title: T('Rien à acheter pour l\u2019instant'),
        text: why + (full && s.con.length ? T('Vos ') + (s.camps ? conAll(s) + T(' contrats occupent tous les créneaux') : s.con.length > 1 ? s.con.length + T(' contrats occupent tous les créneaux') : T('contrat occupe le seul créneau')) + T('. Le prochain se termine dans ') + (left < 60 ? T('moins d\u2019une minute') : T('environ ') + Math.round(left / 60) + T(' min')) + T(' : la réputation montera et le marché grandira.') : T('Terminez vos recherches et attendez que la réputation agrandisse le marché.')),
        tip: slot ? { act: 'tab', id: 'rech', label: T('Ajouter un créneau : ') + slot.name } : null };
    }
    if (!o) return { k: 'racks', lvl: 'warn', title: T('Salle pleine'), text: T('Cherchez une extension ou de nouvelles générations.'), tip: { act: 'tab', id: 'rech', label: T('Voir la recherche') } };
    const need = o.kw > 0 && (d.kw + o.kw) > Math.min(d.rawSupply, d.rawCool);
    if (need) { const g = d.rawSupply <= d.rawCool ? 'power' : 'cool'; return { k: g, lvl: 'warn', title: g === 'power' ? T('Énergie à la limite') : T('Froid à la limite'), text: T('Plus de réserve pour un nouveau serveur, ni pour une panne.'), tip: infraTip(g) }; }
    const wait = o.cost > s.cash;
    return { k: 'grow', lvl: wait ? 'info' : 'good', title: wait ? T('Rien ne bloque, il faut du cash') : T('Vous pouvez grandir'), text: T('Meilleur investissement : ') + o.b.name + T(', remboursé en ') + Math.max(1, Math.round(o.all / Math.max(1e-9, o.gain) / 60)) + T(' min.'), wait: wait && nt > 0 ? (o.cost - s.cash) / nt : 0,
      tip: { act: o.kind, id: o.b.id, label: (o.kind === 'buy' ? T('Acheter ') : T('Remplacer par ')) + o.b.name, cost: o.cost } };
  }

  /* ---------- Sauvegarde ---------- */
  function serialize(s) { sync(s); const o = {}; for (const k in s) if (k[0] !== '_') o[k] = s[k]; return JSON.stringify(o); }
  const PCT = T.code === 'en' ? '%.' : ' %.';
  const N = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  function load(txt) {
    const o = typeof txt === 'string' ? JSON.parse(txt) : txt; if (!o || o.v !== 3) throw new Error('format');
    const s = newState();
    ['cash', 'earned', 'chEarned', 'clicks', 'play', 'chPlay', 'rep', 'seq', 'offerIn', 'evIn', 'mktIn', 'h0', 'a0', 'chon', 'drillIn', 'dr', 'clock', 'candIn', 'streak', 'h4', 'bank', 'bigIn', 'fairIn'].forEach(k => { if (k in o) s[k] = Math.max(0, N(o[k], s[k] || 0)); });
    s.ch = o.ch >= 3 && Array.isArray(o.camps) && o.camps.length ? (o.ch >= 5 && o.hz && o.hz.V > 0 ? 5 : o.ch >= 4 ? 4 : 3) : o.ch >= 2 ? 2 : 1; s.site = SITES[o.site] ? o.site : 'home'; s.legacy = Math.min(3, Math.max(0, Math.floor(N(o.legacy, 0))));
    const own = src => { const r = {}; for (const k in src || {}) if (byId[k] && src[k] > 0) r[k] = Math.floor(src[k]); return r; };
    const cnt = (x, l) => { const r = {}; l.forEach(k => { r[k] = Math.max(0, N(x[k], 0)); }); return r; };
    s.s0 = o.s0 && typeof o.s0 === 'object' ? cnt(o.s0, LOGK) : s.ch === 1 ? {} : null;
    s.log = {}; for (let c = 1; c < 6; c++) if (o.log && o.log[c] && typeof o.log[c] === 'object') s.log[c] = Object.assign(cnt(o.log[c], LOGK.concat('t', 'L')), { all: o.log[c].all === true });
    s.diff = DIFF[o.diff] ? o.diff : 'std'; s.low = DIFF[o.low] ? o.low : s.diff;
    s.bank = Math.min(AWAY_MAX, s.bank); for (const k in o.gd || {}) if (/^[a-z]{2,8}$/.test(k)) s.gd[k] = Math.max(-1, Math.min(9, Math.floor(N(o.gd[k], 0))));
    if (Object.keys(s.mast).some(k => s.mast[k].s)) s.gd.spec = -1;   // une spécialité déjà choisie : le guide a servi
    s.fx = (Array.isArray(o.fx) ? o.fx : []).filter(x => x && FX.includes(x.k) && x.v > 0.5 && x.v < 1.5 && x.t > 0).slice(0, 7).map(x => ({ k: x.k, v: x.v, t: Math.min(600, x.t), T: Math.min(600, N(x.T, x.t)) }));
    s.dosIn = Math.max(0, Math.min(300, N(o.dosIn, 60))); s.dosL = (Array.isArray(o.dosL) ? o.dosL : []).filter(x => DOS.some(f => f.id === x)).slice(-7);
    if (o.dos && DOS.some(f => f.id === o.dos.id) && o.dos.t > 0 && o.dos.u > 0 && o.dos.r > 0) s.dos = { id: o.dos.id, t: Math.min(DOS_T, o.dos.t), u: N(o.dos.u, 20), r: N(o.dos.r, 5), n: String(o.dos.n || '').replace(/[<>&"]/g, '').slice(0, 60), cid: typeof o.dos.cid === 'number' ? o.dos.cid : null, k: Math.max(0, Math.floor(N(o.dos.k, 0))) };
    s.owned = own(o.owned); if (FAMILIES[o.voc]) s.voc = o.voc;
    // parties commencées avant le tutoriel : il reste fermé, mais peut être rouvert depuis l'aide
    s.tuto = typeof o.tuto === 'number' && isFinite(o.tuto) ? Math.floor(o.tuto) : -1; s.guide = o.guide === true;
    s.ng = Math.min(20, Math.max(0, Math.floor(N(o.ng, 0)))); s.perk = Math.min(1, Math.max(0, N(o.perk, 0))); s.medal = Math.min(3, Math.max(0, Math.floor(N(o.medal, 0))));
    if (s.ch === 5) {
      const z = o.hz, h = s.hz = newHz(N(z.V, 1e6)); h.ph = Math.min(5, Math.max(0, Math.floor(N(z.ph, 0)))); h.on = z.on === true && h.ph < 5; h.ok = z.ok === true; if ([0, 0.25, 0.5, 0.75, 1].includes(z.share)) h.share = z.share;
      ['riv', 'won', 'back', 'take', 'slow', 'slowIn', 'finIn'].forEach(k => { h[k] = Math.max(0, N(z[k], 0)); }); h.riv = Math.min(5, h.riv); FAM.forEach(f => { if (z.w && z.w[f] > 0) h.w[f] = N(z.w[f], 0) * HZ_T / (z.T > 0 ? z.T : 270); });   // si le calcul a changé de taille, l'avancement en % est conservé
      if (z.fin) h.finIn = 0;   // un assemblage interrompu par la fermeture se relance sans attente
    }
    for (const k in o.ups || {}) if (resById[k] && o.ups[k]) s.ups[k] = true;
    if (o.ups && o.ups.abren) s.cash += 60000;   // recherche retirée en bêta 12 : remboursée (elle n'est plus dans s.ups ensuite)
    for (const k in o.mast || {}) if (byId[k] && o.mast[k]) s.mast[k] = { l: Math.min(MAX_MAST, Math.max(0, Math.floor(N(o.mast[k].l, 0)))), x: Math.max(0, N(o.mast[k].x, 0)), s: ['eco', 'dense'].includes(o.mast[k].s) ? o.mast[k].s : null };
    OBJ.forEach(b => { if (o.obj && o.obj[b.id]) s.obj[b.id] = true; }); ACH.forEach(a => { if (o.ach && o.ach[a.id]) s.ach[a.id] = true; });
    for (const k in s.st) s.st[k] = N((o.st || {})[k], 0);
    FAM.forEach(f => { s.mkt[f] = Math.min(3, Math.max(0.3, N((o.mkt || {})[f], 1))); s.tr[f] = N((o.tr || {})[f], 1); });
    const needOk = n => n && Object.keys(n).length && Object.keys(n).every(f => FAMILIES[f] && n[f] > 0);
    const txtOk = v => String(v || '').replace(/[<>&"]/g, '').slice(0, 60);
    const num = (c, ks) => ks.every(k => typeof c[k] === 'number' && isFinite(c[k]));
    const cons = l => (Array.isArray(l) ? l : []).filter(c => needOk(c.need) && SLA[c.lvl] && num(c, ['id', 'pay', 'dur', 't', 'down', 'max', 'pen', 'rep', 'loss'])).slice(0, 20).map(c => ({ id: c.id, client: txtOk(c.client), f: FAMILIES[c.f] ? c.f : 'web', need: c.need, base: N(c.base, c.pay), pay: c.pay, lvl: c.lvl, dur: c.dur, t: c.t, down: c.down, max: c.max, pen: c.pen, rep: c.rep, loss: c.loss, eco: !!c.eco, grace: N(c.grace, 0) }));
    s.con = cons(o.con);
    s.offers = (o.offers || []).filter(c => needOk(c.need) && num(c, ['id', 'pay', 'dur', 'exp'])).slice(0, 6).map(c => ({ id: c.id, client: txtOk(c.client), f: FAMILIES[c.f] ? c.f : 'web', need: c.need, pay: c.pay, dur: c.dur, exp: c.exp, eco: !!c.eco, pref: SITES[c.pref] ? c.pref : null, riv: c.riv === true }));
    const incOf = q => q && INC[q.id] && q.t > 0 ? { id: q.id, sev: N(q.sev, 0.3), f: FAMILIES[q.f] ? q.f : 'web', t: q.t, dur: N(q.dur, 45), cost: N(q.cost, 20), mode: ['deg', 'fix'].includes(q.mode) ? q.mode : null, tried: !!q.tried, casc: !!q.casc, hurt: N(q.hurt, 0), rel: !!q.rel, half: !!q.half, safe: !!q.safe, hz: !!q.hz } : null;
    s.inc = incOf(o.inc);
    if (o.surge && FAMILIES[o.surge.f] && o.surge.t > 0) s.surge = { f: o.surge.f, t: Math.min(75, o.surge.t) };
    if (o.auto) { ['inf', 'srv', 'con', 'green', 'bat'].forEach(k => { if (typeof o.auto[k] === 'boolean') s.auto[k] = o.auto[k]; }); if ([0, 0.2, 0.5, 0.8].includes(o.auto.margin)) s.auto.margin = o.auto.margin; }
    if (o.done) { s.done = {}; ['play', 'honored', 'lost', 'absorbed', 'crit', 'geo', 'drills', 'shed', 'earned', 'rep', 'medal', 'won', 'back', 'take', 'ng', 'ch5'].forEach(k => { s.done[k] = N(o.done[k], 0); }); s.done.low = DIFF[o.done.low] ? o.done.low : 'std'; }
    if (s.ch === 4 && !o.lic && s.ups.w4d) ['e10', 'e11', 'e12', 'e13'].forEach(k => { s.obj[k] = true; });   // licence déjà payée avant la 0.24 : rien de plus à faire
    if (o.lic && s.ch === 4) { s.lic = {}; ['riv', 'won', 'lost', 'slow', 'slowIn'].forEach(k => { s.lic[k] = Math.max(0, N(o.lic[k], 0)); }); s.lic.riv = Math.min(4, s.lic.riv); }
    if (o.big && s.ch === 4 && ['offer', 'prep', 'run'].includes(o.big.st) && o.big.need && Object.keys(o.big.need).length === 3 && Object.keys(o.big.need).every(k => SITES[k] && o.big.need[k] && FAMILIES[o.big.need[k].f] && o.big.need[k].v > 0)) { const b = o.big, need = {}; Object.keys(b.need).forEach(k => { need[k] = { f: b.need[k].f, v: N(b.need[k].v, 1) }; }); s.big = { client: txtOk(b.client), st: b.st, t: Math.max(1, Math.min(600, N(b.t, 60))), run: Math.max(0, N(b.run, 0)), down: Math.max(0, N(b.down, 0)), need }; }
    s.hist = (o.hist || []).filter(x => typeof x === 'number' && isFinite(x)).slice(-120);
    if (s.ch >= 3) {
      const seen = {};
      s.camps = o.camps.slice(0, MAX_CAMP).filter(c => c && SITES[c.site] && c.site !== 'home' && !seen[c.site] && (seen[c.site] = 1)).map(c => ({ site: c.site, owned: own(c.owned), inc: incOf(c.inc), evIn: Math.max(0, N(c.evIn, 200)), con: cons(c.con), voc: FAMILIES[c.voc] ? c.voc : null, chon: Math.max(0, N(c.chon, 0)), drillIn: Math.max(0, N(c.drillIn, 0)), dr: Math.max(0, N(c.dr, 0)), bat: Math.min(20, Math.max(0, Math.floor(N(c.bat, 0)))), chg: Math.max(0, N(c.chg, 0)), bmode: ['in', 'out'].includes(c.bmode) ? c.bmode : 'idle', pk: Math.max(0, N(c.pk, 0)), pkd: Math.max(0, N(c.pkd, 0)) }));
      if (!s.camps.length) { s.camps = null; s.ch = 2; } else { s.cur = Math.min(s.camps.length - 1, Math.max(0, Math.floor(N(o.cur, 0)))); FK.forEach(k => { s[k] = s.camps[s.cur][k]; }); }
      const ppl = l => (Array.isArray(l) ? l : []).filter(t => t && ROLES[t.role] && num(t, ['id', 'star', 'lvl', 'xp'])).slice(0, 14).map(t => ({ id: t.id, name: txtOk(t.name), role: t.role, star: Math.min(3, Math.max(1, Math.floor(t.star))), lvl: Math.min(MAX_LVL, Math.max(0, Math.floor(t.lvl))), xp: Math.max(0, t.xp), at: null, cost: Math.max(0, N(t.cost, 1e9)), _at: t.at }));
      if (s.ch > 3) { s.cands = ppl(o.cands).slice(0, CANDS); s.cands.forEach(t => { delete t._at; t.cost = Math.min(t.cost, CAND_MAX * t.star); }); s.team = ppl(o.team); s.team.forEach(t => { if (Number.isInteger(t._at)) assign(s, t.id, t._at); delete t._at; }); }
    }
    return s;
  }
  // Héritage d'une partie 2.x : 1 bronze, 2 argent (5 Tiers), 3 or (Projet Horizon réalisé)
  function legacyOf(old) { if (!old || old.v !== 2 || !(old.earnedAll > 1000 || old.tier > 0)) return 0; return old.end ? 3 : old.tier >= 5 ? 2 : 1; }

  root.Engine3 = { teamMax, FAIR, fairOn, fairCost, fair, LIC, BIG, licLive, licMe, licRush, bigOpen, bigList, bigRep, bigCash, bigGo, bigNo, chLog, DIFF, DIFFS, setDiff, rivalOn, rivalRep, DOS, DOS_T, dosNow, dosPick, dosSkip, dosCut, dosNew, infraBest, AWAY_MAX, AWAY_RATE, FAM, FAMILIES, SERVERS, INFRA, SITES, RES, SLA, INC, OBJ, CHAPTERS, ACH, FINAL, FINAL3, FINAL4, ROLES, BAT, HOUR, PEAK, SHED_REP, MAX_LVL, CAND_T, hourAt, curve, priceAt, inPeak, toPeak, batCost, buyBat, setBat, batFit, posts, chief, mgrFx, hire, landing, assign, fire, lvlNeed, train, TRAIN_LVL, trainCost, canTrain, promote, MOVE_COST, WORKS, MAX_CAMP, CAMP_REP, CAMP_COST, VOC, PREF, DRILL_T, DRILL_REP, REP_X, RISK_ODDS, GREEN_MIN, ECO_MIN, GRACE, MAX_MAST, byId, resById, newState, repLevel, repProgress, mastery, mastFx, chooseSpec, mults, network, sum, focus, each, conAll, siteMul, transfer, moveFee, backup, drillTest, drill, testOk, test, TEST_SEV, stopDrill, workOpen, build, paid, taken, campReady, expand, chooseVoc, HZ, RIVAL, FIN, HZ_CP, hzWork, hzFrac, hzNeed, hzGo, hzShare, hzRate, hzEta, hzLive, hzMe, hzEff, HZ_EFF, rivalRush, slow, slowCost, finCheck, finGo, medalOf, medalMax, PERK, again, missing, netOf, depthOf, famOpen, unlocked, derive, cost, room, maxBuy, buy, swapInfo, swapPlan, swap, sell, resState, research, options, terms, sign, decline, quit, cover, repair, soften, risk, riskCost, incHurts, current, gateReady, move, finish, click, clickValue, tick, drain, away, advice, serialize, load, legacyOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Engine3;
})(typeof window !== 'undefined' ? window : globalThis);
