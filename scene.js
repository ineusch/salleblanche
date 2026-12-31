/* Salle en 3D isométrique, dessinée en SVG à partir de l'état réel du campus. Aucune image, aucune dépendance. */
(function (root) {
  'use strict';
  const FAM = ['web', 'sto', 'ia', 'sci'], W = 390, FLOOR = 182, WALL = 92, TOP = 104;
  const f1 = v => Math.round(v * 10) / 10, pts = a => a.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
  const poly = (a, c, x) => `<polygon points="${pts(a)}" class="${c}"${x || ''}/>`;

  // une baie, posée sur le point (0, 0) ; u : demi-largeur ; gen : génération, donne la silhouette
  function rack(f, gen, u, cls, extra) {
    const v = u / 2, h = u * [0, 2.3, 3.1, 3.3, 3.5, 3.8, 4.1, 4.4][Math.min(7, gen)], n = gen < 2 ? 3 : gen < 4 ? 5 : 6, st = (h - v * 0.6) / n; let led = '', tip = '';
    for (let k = 0; k < n; k++) { const y = -v * 0.55 - st * (k + 0.35), a = -u * 0.84, b = -u * 0.16, len = gen > 3 && k % 2 ? 0.55 : 1; led += `M${f1(a)} ${f1(y + a / 2)}l${f1((b - a) * len)} ${f1((b - a) * len / 2)}`; if (k % 2 === 0) tip += `M${f1(b - u * 0.12)} ${f1(y + (b - u * 0.12) / 2)}l${f1(u * 0.12)} ${f1(u * 0.06)}`; }
    const w = f1(Math.min(3.2, st * 0.42));
    let top = '';
    // dernières générations : un noyau lumineux flotte au-dessus de la baie
    if (gen > 5) top = `<g class="core"><polygon points="${pts([[0, -h - v * 1.35], [u * 0.3, -h - v * 1.95], [0, -h - v * 2.55], [-u * 0.3, -h - v * 1.95]])}" class="lit"/><polygon points="${pts([[0, -h - v * 1.35], [u * 0.3, -h - v * 1.95], [0, -h - v * 2.55]])}" class="shd"/></g>`;
    return `<g class="rk f-${f}${cls || ''}"${extra || ''}>${poly([[-u, -v], [0, 0], [0, -h], [-u, -h - v]], 'l')}${poly([[0, 0], [u, -v], [u, -h - v], [0, -h]], 'r')}${poly([[0, -h], [u, -h - v], [0, -h - 2 * v], [-u, -h - v]], 't')}<path class="led" d="${led}" stroke-width="${w}"/><path class="tip" d="${tip}" stroke-width="${w}"/>${top}</g>`;
  }
  // vignette d'un modèle, pour les fiches
  const thumb = (f, gen) => `<svg class="thumb" viewBox="-19 -88 38 90" aria-hidden="true"><ellipse cx="0" cy="-7" rx="18" ry="8" class="sh"/>${rack(f, gen, 15)}</svg>`;

  const HAT = { tech: '#ffd23f', energy: '#22c48a', sales: '#8f6bff', arch: '#ffffff' };
  function person(role, u) {
    const k = f1(u / 15); return `<g class="who"><g transform="scale(${k})"><ellipse cx="0" cy="0" rx="9" ry="4" class="sh"/><path d="M-3-6V0M3-6V0" stroke="#17384c" stroke-width="4.5" stroke-linecap="round"/><rect x="-6.5" y="-18" width="13" height="14" rx="4.5" fill="#ff7a2f"/><path d="M-6.500-11h13" stroke="#ffe08a" stroke-width="2"/><circle cx="0" cy="-23" r="6.500" fill="#e9b48c"/><path d="M-7.500-23.500a7.500 7.500 0 0 1 15 0z" fill="${HAT[role] || HAT.tech}" stroke="#0f2b3d" stroke-opacity=".25"/></g></g>`;
  }

  // ce que l'on voit par la fenêtre dépend du site ; dessiné dans un carré de 100 sur 60
  const VIEW = {
    home: '<rect width="100" height="60" fill="#a9d4e8"/><path d="M0 60V38h16V26h18v14h14V20h22v24h12V32h18v28z" fill="#7fb0c8"/>',
    paris: '<rect width="100" height="60" fill="#b7dcef"/><path d="M0 60V46h30v-6h12v6h58v14z" fill="#86b3c9"/><path d="M66 6l3 22 5 14 7 14h-8l-7-9-7 9h-8l7-14 5-14z" fill="#5f8ea6"/>',
    norway: '<rect width="100" height="60" fill="#20456b"/><path d="M0 18c24-14 44 8 100-10v10C60 34 30 10 0 30z" fill="#4fe0b0" opacity=".7"/><path d="M0 60V44l22-18 16 14 20-22 24 26 18-10v26z" fill="#e6f3fa"/><path d="M22 26l-9 8 9 4 8-5zM58 18l-9 10 9 5 9-6z" fill="#ffffff"/>',
    andalusia: '<rect width="100" height="60" fill="#ffd79a"/><circle cx="72" cy="20" r="10" fill="#ff9d1c"/><path d="M0 60V44c26-14 44-2 60-6s26-8 40-4v26z" fill="#d98a4b"/><path d="M12 48h20l-4 8H8zM40 46h20l-4 8H36z" fill="#2b5fd9"/>',
    quebec: '<rect width="100" height="60" fill="#c6e3f2"/><path d="M0 60V46l100-8v22z" fill="#ffffff"/><path d="M14 50l9-24 9 24zM36 48l8-20 8 20zM74 46l9-26 9 26z" fill="#2c7a5e"/>',
    singapore: '<rect width="100" height="60" fill="#8fd8e6"/><path d="M0 60V50h100v10z" fill="#3a9ec0"/><path d="M12 50V18h10v32zM30 50V12h10v38zM48 50V18h10v32z" fill="#4b7f99"/><path d="M8 18c16-8 40-8 56 0l-3 4H11z" fill="#e6f3fa"/><path d="M78 50l-4-20h12l-4 20zM68 32c4-6 20-6 24 0z" fill="#2c9a6a"/>'
  };

  let prev = {};
  /* o : { site, slots, used, list: [{ id, f, gen, n }], fans, cells, team: [métiers], state, hit, label } ; list.n en baies */
  function draw(o) {
    const V = Math.min(60, o.slots), k = V / o.slots, R = V <= 24 ? 3 : V <= 44 ? 4 : 5, L = Math.ceil(V / R), Ui = L + 2, Uj = R * 3 + 1;
    const u = 360 / (Ui + Uj), v = u / 2, x0 = 15 + Uj * u, P = (i, j) => [x0 + (i - j) * u, TOP + (i + j) * v], FH = (Ui + Uj) * v;
    // répartition des baies occupées entre les modèles, au plus fort reste
    const tot = o.list.reduce((a, b) => a + b.n, 0), full = tot > 0 ? Math.max(1, Math.min(V, Math.round(Math.min(o.used, o.slots) * k))) : 0;
    const q = o.list.map(b => { const x = tot ? b.n / tot * full : 0; return { b, c: Math.floor(x), r: x % 1 }; }); let left = full - q.reduce((a, x) => a + x.c, 0);
    q.slice().sort((a, b) => b.r - a.r).forEach(x => { if (left > 0) { x.c++; left--; } });
    const now = {}, seq = []; q.sort((a, b) => FAM.indexOf(a.b.f) - FAM.indexOf(b.b.f) || b.b.gen - a.b.gen).forEach(x => { now[x.b.id] = x.c; const old = prev.site === o.site && prev.V === V ? prev.n[x.b.id] || 0 : x.c; for (let i = 0; i < x.c; i++) seq.push({ f: x.b.f, g: x.b.gen, neu: i >= old && x.c - old <= 8 }); });
    prev = { site: o.site, V, n: now };

    const C = P(0, 0), E = P(Ui, 0), S = P(Ui, Uj), O = P(0, Uj), up = (p, h) => [p[0], p[1] - h]; let h = '';
    h += poly([O, C, up(C, WALL), up(O, WALL)], 'wl') + poly([C, E, up(E, WALL), up(C, WALL)], 'wr') + poly([up(O, WALL), up(C, WALL), up(E, WALL), up(E, WALL + 7), up(C, WALL + 7), up(O, WALL + 7)], 'wt');
    // mur de droite : fenêtre du site, puis ventilateurs
    const wx = t => C[0] + (E[0] - C[0]) * t, wy = t => C[1] + (E[1] - C[1]) * t, ww = (E[0] - C[0]) * 0.42;
    h += `<g transform="matrix(${(ww / 100).toFixed(3)} ${(ww / 200).toFixed(3)} 0 .9 ${f1(wx(0.07))} ${f1(wy(0.07) - WALL + 13)})"><g clip-path="url(#scw)">${VIEW[o.site] || VIEW.home}</g><path d="M50 0v60" class="fr"/><rect width="100" height="60" class="fr"/></g>`;
    for (let n = 0; n < 3; n++) { const t = 0.58 + n * 0.135; h += `<g transform="matrix(1 .5 0 1 ${f1(wx(t))} ${f1(wy(t) - WALL + 34)})" class="fan${n < o.fans ? '' : ' off'}"><rect x="-10" y="-14" width="20" height="28" rx="2" class="fb"/><circle r="8.500" class="fh"/><g class="bl"><path d="M0 0C4-7 8-4 7 0 4 1 2 1 0 0-1 6-5 8-7 4-4 1-2 0 0 0-6-1-8-5-4-7-1-4-1-2 0 0Z"/></g></g>`; }
    // mur de gauche : écran de suivi et armoires électriques
    const lx = t => O[0] + (C[0] - O[0]) * t, ly = t => O[1] + (C[1] - O[1]) * t;
    h += `<g transform="matrix(1 -.5 0 1 ${f1(lx(0.62))} ${f1(ly(0.62) - WALL + 16)})"><rect width="54" height="34" rx="3" class="sc"/><polyline points="5,27 14,20 21,22 29,12 37,15 49,6" class="cv"/></g>`;
    for (let n = 0; n < o.cells; n++) h += `<g transform="matrix(1 -.5 0 1 ${f1(lx(0.08 + n * 0.12))} ${f1(ly(0.08 + n * 0.12) - 44)})"><rect width="${f1(u * Uj * 0.105)}" height="42" rx="2" class="pb"/><path transform="translate(${f1(u * Uj * 0.0525)} 20)" d="M2-11L-5 2h4l-2 9 8-13H1z" class="bo"/></g>`;
    h += poly([C, E, S, O], 'flr'); let g = '';
    for (let i = 1; i < Ui; i++) { const a = P(i, 0), b = P(i, Uj); g += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`; } for (let j = 1; j < Uj; j++) { const a = P(0, j), b = P(Ui, j); g += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`; }
    h += `<path d="${g}" class="gd"/>` + poly([O, S, up(S, -13), up(O, -13)], 'el') + poly([S, E, up(E, -13), up(S, -13)], 'er');
    // rangées de l'arrière vers l'avant, avec les personnes dans les allées
    let sh = '', b = '', n = 0; const team = ['tech'].concat(o.team || []).slice(0, R + 1);
    for (let r = 0; r < R; r++) {
      const j = r * 3 + 1;
      for (let i = 1; i <= L && n < V; i++, n++) {
        const p = P(i + 1, j + 1), at = ` transform="translate(${f1(p[0])} ${f1(p[1])})"`, s = seq[n];
        if (!s) { sh += `<polygon points="${pts([[0, 0], [u, -v], [0, -2 * v], [-u, -v]].map(z => [z[0] * 0.86, z[1] * 0.86 - v * 0.14]))}" class="emp"${at}/>`; continue; }
        sh += `<polygon points="${pts([[-u, -v], [0, 0], [-u * 0.95, u * 0.475], [-u * 1.95, -u * 0.025]])}" class="sh"${at}/>`;
        b += `<g${at} data-a="sheet" data-i="fam:${s.f}">${rack(s.f, s.g, u, (s.neu ? ' in' : '') + (o.hit === s.f ? ' hit' : '') + (n % 3 === 0 ? ' bk' : ''))}</g>`;
      }
      if (team[r + 1] && r < R - 1) { const p = P(2 + (r * 5) % L, j + 2.1); b += `<g transform="translate(${f1(p[0])} ${f1(p[1])})">${person(team[r + 1], u)}</g>`; }
    }
    // la personne de l'allée avant est un calque à part : son déplacement ne redessine pas la salle
    const H = Math.ceil(TOP + FH + 16), w0 = P(2, Uj - 0.7), w1 = P(L, Uj - 0.7), pc = (x, t) => (x / t * 100).toFixed(2) + '%', pw = u * 1.5, ph = u * 2.4;
    const man = `<div class="walker" style="width:${pc(w1[0] - w0[0] + pw, W)};height:${pc(w1[1] - w0[1] + ph, H)};left:${pc(w0[0] - pw / 2, W)};top:${pc(w0[1] - ph * 0.9, H)}"><div class="walk" style="--mx:${pc(w1[0] - w0[0], w1[0] - w0[0] + pw)};--my:${pc(w1[1] - w0[1], w1[1] - w0[1] + ph)}"><svg viewBox="-11 -32 22 35.2" aria-hidden="true" style="width:${pc(pw, w1[0] - w0[0] + pw)}">${person(team[0], 15)}</svg></div></div>`;
    return `<div class="box" style="aspect-ratio:${W}/${H}"><svg class="room st-${o.state || 'ok'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label}"><defs><clipPath id="scw"><rect width="100" height="60"/></clipPath></defs>${h}${sh}${b}</svg>${man}</div>`;
  }

  /* ---------- Carte des campus : une parcelle par site, vue d'ensemble ---------- */
  const LAND = { home: ['#b9c9d1', '#8fa5b0', '#768d99'], paris: ['#a9cf9a', '#86a878', '#6f9163'], norway: ['#e9f3f8', '#a9c3d1', '#8daabb'], andalusia: ['#efc98a', '#cf9f5d', '#b5864a'], quebec: ['#dfecd9', '#a3bd9c', '#87a481'], singapore: ['#9adcae', '#6fb586', '#5a9c70'] };
  const DECO = {
    home: '<path d="M20 62l8 4 8-4-8-4z" fill="#8297a2"/><path d="M28 66v-9" stroke="#5f7683" stroke-width="2"/><circle cx="28" cy="56" r="2.500" fill="#ffd23f"/>',
    paris: '<g transform="translate(14 28)"><path d="M10 0l1.800 13 3 9 5 9h-5.500L10 25l-4.300 6H.2l5-9 3-9z" fill="#5f8ea6"/><path d="M6 14h8M4 22h12" stroke="#a9cbdb" stroke-width="1.500"/></g>',
    norway: '<path d="M6 63L22 30l9 15 5-6 9 14-18 14z" fill="#8fb0c4"/><path d="M22 30l-6 12 5-2 4 4 4-3z" fill="#fff"/>',
    andalusia: '<g fill="#2b5fd9" stroke="#a9c2ff" stroke-width=".8"><path d="M12 62l9-4 3-9-9 4zM22 67l9-4 3-9-9 4zM22 53l9-4 3-9-9 4z"/></g>',
    quebec: '<g fill="#2c7a5e"><path d="M12 60l7-20 7 20zM23 66l6-18 6 18z"/></g><path d="M19 60v4M29 66v4" stroke="#6b4a2f" stroke-width="2.500"/>',
    singapore: '<path d="M22 64c1-9 1-15-1-22" stroke="#8a6a45" stroke-width="3" fill="none"/><path d="M21 42c-8-6-14-3-16 2 6-3 11-3 16-2zM21 42c6-8 13-6 16-1-6-2-11-1-16 1zM21 42c-3-8-9-10-14-8 6 1 10 4 14 8zM21 42c2-8 8-11 13-9-6 1-9 5-13 9z" fill="#1f9a63"/>'
  };
  // pavé isométrique : (x, y) est le coin avant, a et b les longueurs vers la gauche et la droite, h la hauteur
  const slab = (x, y, a, b, h, c) => `<polygon points="${pts([[x - a, y - a / 2], [x, y], [x, y - h], [x - a, y - a / 2 - h]])}" ${c[1]}/><polygon points="${pts([[x, y], [x + b, y - b / 2], [x + b, y - b / 2 - h], [x, y - h]])}" ${c[2]}/><polygon points="${pts([[x, y - h], [x + b, y - b / 2 - h], [x + b - a, y - (a + b) / 2 - h], [x - a, y - a / 2 - h]])}" ${c[0]}/>`;
  /* o : { site, size: 0 à 3, voc, bad, build: null ou avancement de 0 à 1, on } */
  function plot(o) {
    const L = (LAND[o.site] || LAND.home).map(c => `fill="${c}"`); let h = slab(60, 98, 54, 54, 7, o.build == null ? L : ['class="pt"', 'class="pl"', 'class="pr"']);
    if (o.build != null) {
      // chantier : le bâtiment monte avec les tranches payées, sous une grue
      const k = o.build, H = 30 * k; h += `<path d="M60 84L30 69l30-15 30 15z" class="pz"/>` + (k > 0 ? slab(60, 82, 26, 26, H, ['class="ct"', 'class="cl"', 'class="cr"']) : '') + `<path d="M34 69v-${f1(34 - 0)}M60 82v-34M86 69v-34M34 35l26 13 26-13" class="cs"/><path d="M96 70V12M96 16H52M96 16h10M96 12L60 16M70 16v14" class="cg"/><path d="M66 30h8v6h-8z" fill="#ffb21f"/>`;
      return `<svg class="plot" viewBox="0 0 120 106" aria-hidden="true">${h}</svg>`;
    }
    h += DECO[o.site] || DECO.home; const z = Math.max(0, Math.min(3, o.size)), a = [18, 22, 26, 30][z], b = [20, 26, 30, 34][z], H = [15, 21, 27, 33][z], x = 66 - (b - a) / 2, y = 90, B = ['class="wt"', 'class="wl"', 'class="wr"'];
    h += slab(x, y, a, b, H, B);
    // bandeau aux couleurs du métier, fenêtres éclairées, groupes froids sur le toit
    h += `<g class="f-${o.voc || 'web'}"><polygon points="${pts([[x, y - H + 6], [x + b, y - b / 2 - H + 6], [x + b, y - b / 2 - H + 1], [x, y - H + 1]])}" class="bd"/><polygon points="${pts([[x - a, y - a / 2 - H + 6], [x, y - H + 6], [x, y - H + 1], [x - a, y - a / 2 - H + 1]])}" class="bd b2"/></g>`; let w = '';
    for (let r = 0; r <= z; r++) for (let c = 0; c < 3; c++) { const t = 0.14 + c * 0.29, wx = x + b * t, wy = y - b * t / 2 - 4 - r * 6; if (wy > y - b * t / 2 - H + 9) w += `<path d="M${f1(wx)} ${f1(wy)}l${f1(b * 0.17)} ${f1(-b * 0.085)}" class="${(r + c) % 3 ? 'wi' : 'wi lo'}"/>`; }
    h += w + `<path d="M${f1(x - a * 0.62)} ${f1(y - a * 0.31)}v-9l${f1(a * 0.28)} ${f1(a * 0.14)}v9z" fill="#17384c"/>`;
    for (let n = 0; n <= z; n++) { const gx = x + (b - a) / 2 + (n - z / 2) * 11, gy = y - H - (a + b) / 4 + 1; h += `<g transform="translate(${f1(gx - 3)} ${f1(gy - 2)})">${slab(4, 3, 4, 4, 4, ['class="wt"', 'class="el"', 'class="er"'])}</g>`; }
    if (o.bad) h += `<g transform="translate(${f1(x)} ${f1(y - H - 32)})"><path d="M0-9l11 19h-22z" fill="#e0342f" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M0-2v5M0 6v.500" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/></g>`;
    return `<svg class="plot" viewBox="0 0 120 106" aria-hidden="true">${h}</svg>`;
  }

  /* ---------- Portraits des responsables : casque du métier, traits tirés du nom ---------- */
  const SKIN = ['#f6d3b3', '#eab68e', '#cf9468', '#9a6340', '#6f4429'], HAIR = ['#2a1d17', '#5a3a22', '#a8642c', '#d9b36a', '#1b1b24'], TINT = { tech: '#ffe9a8', energy: '#bff0dc', sales: '#dcd2ff', arch: '#d3e6f1' };
  function portrait(role, name) {
    let n = 0; for (const c of String(name || '')) n = (n * 31 + c.charCodeAt(0)) % 9973; const sk = SKIN[n % 5], ha = HAIR[(n >> 3) % 5], LONG = ['Inès', 'Sofia', 'Aiko', 'Priya', 'Amina', 'Chloé', 'Carmen', 'Nora'], st = LONG.indexOf(String(name || '').split(' ')[0]) < 0 ? 0 : 1 + (n >> 5) % 2, hat = HAT[role] || HAT.tech;
    const back = ['', '<path d="M12.500 18h23c2.500 7 2.500 13 .500 17h-24c-2-4-2-10 .500-17z"/>', '<path d="M13 18h22v11c-1 2-3 2.500-5 2.500H18c-2 0-4-.500-5-2.500z"/>'][st], front = st ? '<path d="M15 17h18v5l-2-2.500H17L15 22z"/>' : '<path d="M14.500 17h19v6.500L32 20H16l-1.500 3.500z"/>';
    return `<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${TINT[role] || TINT.tech}"/><g fill="${ha}">${back}</g><path d="M7 45c1-9 8-12 17-12s16 3 17 12a24 24 0 0 1-34 0z" fill="#ff7a2f"/><path d="M15 34l3 12M33 34l-3 12" stroke="#ffe08a" stroke-width="3"/><path d="M20 27h8v7a4 4 0 0 1-8 0z" fill="${sk}"/><path d="M20 30c2.500 2 5.500 2 8 0v2c-2.500 2-5.500 2-8 0z" fill="#000" opacity=".12"/><rect x="15" y="13" width="18" height="18" rx="8.500" fill="${sk}"/><g fill="${ha}">${front}</g><path d="M20.500 22.500v1.200M27.500 22.500v1.200" stroke="#2a1d17" stroke-width="2" stroke-linecap="round"/><path d="M21 27c2 1.600 4 1.600 6 0" fill="none" stroke="#7a3f2a" stroke-width="1.500" stroke-linecap="round"/><path d="M12.500 18a11.500 11.500 0 0 1 23 0z" fill="${hat}"/><path d="M10.500 18h27" stroke="${hat}" stroke-width="3" stroke-linecap="round"/><path d="M10.500 19.200h27" stroke="#0f2b3d" stroke-opacity=".18" stroke-width="1"/><path d="M24 7v9" stroke="#0f2b3d" stroke-opacity=".15" stroke-width="3"/></svg>`;
  }

  /* ---------- Ostral, le rival : son humeur suit la course ---------- */
  function rival(m) {
    const br = m === 'win' ? 'M14.500 15.500l7-.8M26 14.700l7 .8' : m === 'lose' ? 'M14.500 13.500l7 2.600M26 16.100l7-2.600' : 'M14.500 14.800h7M26 14.800h7', mo = m === 'win' ? 'M19 27.500c3.500 3 8 2.500 11-1' : m === 'lose' ? 'M19.500 29c3-2.400 7-2.200 9.500.2' : 'M20.500 28c2.500.8 5 .5 7.500-.5';
    return `<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#c9bdf2"/><path d="M6 44c2-10 9-13 18-13s16 3 18 13A24 24 0 0 1 6 44z" fill="#3a2a5e"/><path d="M19 30.500l5 8 5-8z" fill="#fff"/><path d="M23 33.500h2l2 11h-6z" fill="#e0452f"/><rect x="20" y="26" width="8" height="8" rx="3" fill="#dfa985"/><path d="M14 17c0-7 4-10 10-10s10 3 10 10c0 9-4 14.500-10 14.500S14 26 14 17z" fill="#f0c3a0"/><path d="M12 19C10 8 17 3 26 4c8 1 11 7 10 15-2-1-2-5-4-7-6 1-13 0-16-2-2 2-2 6-4 9z" fill="#e8ecf5"/><path d="M15 18.500h7V22a2.500 2.500 0 0 1-2.500 2.500h-2A2.500 2.500 0 0 1 15 22zM26 18.500h7V22a2.500 2.500 0 0 1-2.500 2.500h-2A2.500 2.500 0 0 1 26 22zM22 19.500h4" fill="#1b2440" stroke="#1b2440"/><path d="${br}" fill="none" stroke="#a9aec2" stroke-width="1.800" stroke-linecap="round"/><path d="${mo}" fill="none" stroke="#9a5a3c" stroke-width="1.600" stroke-linecap="round"/></svg>`;
  }
  root.Scene = { draw, thumb, plot, rival, portrait, reset: () => { prev = {}; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Scene;
})(typeof window !== 'undefined' ? window : globalThis);
