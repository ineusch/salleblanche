/* Langue : le français est écrit dans le code, les autres langues sont des dictionnaires { phrase française: traduction }.
   T('phrase') ou T`phrase avec ${valeur}` ; dans un dictionnaire, les valeurs s'écrivent {0}, {1}… et peuvent changer d'ordre. */
(function (root) {
  'use strict';
  const LANGS = {}, keys = new WeakMap(); let dict = null, hook = null;
  function keyOf(s) { let k = keys.get(s); if (k == null) { k = s.reduce((a, x, i) => a + '{' + (i - 1) + '}' + x); keys.set(s, k); } return k; }
  const plain = (s, v) => { let r = s[0]; for (let i = 1; i < s.length; i++) r += v[i - 1] + s[i]; return r; };
  const fill = (t, v) => t.replace(/\{(\d+)\}/g, (m, i) => i < v.length ? v[i] : m);
  function T(s, ...v) {
    const tpl = typeof s !== 'string';
    if (!dict && !hook) return tpl ? plain(s, v) : s;
    const k = tpl ? keyOf(s) : s, d = hook ? hook(k) : dict[k];
    return d == null ? tpl ? plain(s, v) : s : tpl ? fill(d, v) : d;
  }
  T.add = (code, d) => { LANGS[code] = d; }; T.code = 'fr'; T.use = code => { dict = LANGS[code] || null; T.code = dict ? code : 'fr'; };
  // minuscule en milieu de phrase, sans toucher aux sigles : « Panne » devient « panne », « IA » reste « IA »
  T.low = s => /^.[a-zà-ÿ ’']/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
  T.dec = s => T.code === 'fr' ? s.replace('.', ',') : s; T.hook = f => { hook = f; };
  root.T = T; if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
