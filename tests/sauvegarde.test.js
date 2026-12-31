/* Copies de secours, reprise après une partie abîmée, texte piégé. node tests/sauvegarde.test.js */
const assert = require('assert'), E = require('../engine.js'), Store = require('../save.js');
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i], get length() { return m.size; } }; };
const MIN = 60e3, T0 = 1.8e12, at = (s, c) => { s.cash = c; return s; };
let ls = mem(), db = Store(ls, E), s = E.newState();
assert.deepStrictEqual(db.open(), {}, 'premier lancement');
// deux jours de jeu, une sauvegarde par minute
for (let i = 0; i <= 2 * 24 * 60; i++) { at(s, 1000 + i); assert(db.save(s)); db.copy(s, T0 + i * MIN); }
const now = T0 + 2 * 24 * 60 * MIN, L = db.list(); assert.deepStrictEqual(L.map(c => c.n), ['c1', 'c2', 'c3']);
assert(now - L[0].t < 10 * MIN, 'copie récente'); assert(now - L[1].t >= 60 * MIN && now - L[1].t < 3 * 60 * MIN, 'copie d’une heure ' + (now - L[1].t) / MIN); assert(now - L[2].t >= 24 * 60 * MIN && now - L[2].t < 52 * 60 * MIN, 'copie d’un jour ' + (now - L[2].t) / MIN);
// partie coupée en plein milieu : la copie la plus récente prend le relais, l'original est mis de côté
const good = ls.getItem(db.KEY); ls.setItem(db.KEY, good.slice(0, 200)); let o = db.open(); assert(o.s && o.from === L[0].t); assert.strictEqual(ls.getItem(db.KEY + '-illisible'), good.slice(0, 200));
// partie disparue mais copies présentes
ls.removeItem(db.KEY); assert(db.open().s, 'copie sans partie'); 
// copie récente abîmée aussi : on passe à la suivante
ls.setItem(db.KEY, '{'); ls.setItem(db.KEY + '-c1', '{"t":9e12,"d":"{"}'); o = db.open(); assert.strictEqual(o.from, L[1].t);
// rien de lisible
ls = mem(); db = Store(ls, E); ls.setItem(db.KEY, 'abc'); assert.deepStrictEqual(db.open(), { broken: true });
// copie avant remplacement, puis retour
at(s, 777); db.before(s, now); assert.strictEqual(db.restore('avant').cash, 777); assert.strictEqual(db.restore('c1'), null);
// horloge de l'appareil reculée : la copie continue de se faire
ls = mem(); db = Store(ls, E); db.copy(s, now); assert(db.copy(s, now - 1e9));
// effacement : tout ce qui est au jeu, rien d'autre
ls.setItem('autre', '1'); ls.setItem('salle-blanche-son', '0'); db.wipe(); assert.strictEqual(ls.length, 1);
// stockage plein ou interdit
const no = Object.assign(mem(), { setItem: () => { throw new Error('plein'); } }); assert.strictEqual(Store(no, E).save(s), false); assert.strictEqual(Store(no, E).before(s, now), false);
// texte piégé dans les noms
const X = '<img src=x onerror=alert(1)>', ev = JSON.parse(E.serialize(E.newState())); ev.offers = [{ id: 1, client: X, f: 'web', need: { web: 1 }, pay: 1, dur: 9, exp: 9 }]; assert(!/[<>"&]/.test(E.load(ev).offers[0].client));
console.log('OK sauvegarde');
