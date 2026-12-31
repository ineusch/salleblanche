/* Sauvegarde : la partie en cours, trois copies espacées dans le temps, et une copie prise avant tout remplacement. */
(function (root) {
  'use strict';
  const KEY = 'salle-blanche-3-beta';   // nom d'origine gardé : les parties commencées pendant la bêta continuent
  const NAMES = ['c1', 'c2', 'c3', 'avant'], EVERY = 600e3, HOUR = 3600e3, DAY = 24 * HOUR;
  // ls : localStorage ou équivalent ; E : moteur
  function Store(ls, E) {
    const k = n => KEY + '-' + n;
    const read = n => { try { const c = JSON.parse(ls.getItem(k(n))); return c && typeof c.d === 'string' && c.t > 0 ? c : null; } catch (e) { return null; } };
    const write = (n, c) => { try { ls.setItem(k(n), JSON.stringify(c)); return true; } catch (e) { return false; } };
    const pack = (s, now) => ({ t: now, ch: s.ch, rep: E.repLevel(s), play: Math.round(s.play), d: E.serialize(s) });
    // la plus récente a moins de 10 min de retard, la deuxième au moins une heure, la troisième au moins un jour
    function copy(s, now, force) {
      const a = read('c1'), b = read('c2'), c = read('c3');
      if (a && !force && now - a.t < EVERY && now >= a.t) return false;
      if (a && (!b || a.t - b.t >= HOUR || a.t < b.t)) { if (b && (!c || b.t - c.t >= DAY || b.t < c.t)) write('c3', b); write('c2', a); }
      return write('c1', pack(s, now));
    }
    const valid = raw => { try { const s = E.load(raw); return s && isFinite(s.cash) ? s : null; } catch (e) { return null; } };
    return {
      KEY, copy,
      before: (s, now) => write('avant', pack(s, now)),
      save: s => { try { ls.setItem(KEY, E.serialize(s)); return true; } catch (e) { return false; } },
      list: () => NAMES.map(n => { const c = read(n); return c && { n, t: c.t, ch: c.ch, rep: c.rep, play: c.play }; }).filter(Boolean),
      restore: n => { const c = read(n); return c ? valid(c.d) : null; },
      // renvoie { s } si la partie est saine, { s, from } si une copie a pris le relais, { broken } si rien n'est lisible
      open: () => {
        let raw = null; try { raw = ls.getItem(KEY); } catch (e) { return {}; }
        if (raw) { const s = valid(raw); if (s) return { s }; try { ls.setItem(k('illisible'), raw); } catch (e) { /* ignoré */ } }
        const L = NAMES.slice(0, 3).map(n => ({ n, c: read(n) })).filter(x => x.c).sort((x, y) => y.c.t - x.c.t);
        for (const x of L) { const s = valid(x.c.d); if (s) return { s, from: x.c.t }; }
        return raw ? { broken: true } : {};
      },
      wipe: () => { const all = []; for (let i = 0; i < ls.length; i++) all.push(ls.key(i)); all.filter(x => x && x.indexOf('salle-blanche') === 0).forEach(x => ls.removeItem(x)); }
    };
  }
  root.Store = Store; if (typeof module !== 'undefined' && module.exports) module.exports = Store;
})(typeof window !== 'undefined' ? window : globalThis);
