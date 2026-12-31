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
  root.Scene = { draw, thumb, reset: () => { prev = {}; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Scene;
})(typeof window !== 'undefined' ? window : globalThis);
