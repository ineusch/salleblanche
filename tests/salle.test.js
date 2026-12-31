/* La salle se dessine quel que soit le nombre de baies. node tests/salle.test.js */
const S = require('../scene.js');
for (const slots of [1, 5, 20, 32, 44, 45, 52, 60, 61, 120, 200]) for (const used of [0, 1, slots]) {
  const list = used ? [{ id: 'web1', f: 'web', gen: 1, n: used / 2 }, { id: 'sci6', f: 'sci', gen: 6, n: used / 2 }] : [];
  const h = S.draw({ site: 'paris', slots, used, list, fans: 2, cells: 1, team: ['sales', 'arch'], state: 'ok', hit: '', label: '' }), n = (h.match(/class="rk /g) || []).length, V = Math.min(60, slots);
  if (/NaN|undefined|Infinity/.test(h)) throw new Error('dessin invalide : ' + slots + ' ' + used);
  if (used === 0 && n || used === slots && n !== V) throw new Error('baies dessinées : ' + n + ' pour ' + used + '/' + slots);
}
console.log('OK salle');
