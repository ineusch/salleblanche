/* Ouvre le jeu dans un vrai navigateur : chaque écran et chaque fenêtre, à plusieurs moments d'une partie, en français et en anglais,
   sur téléphone et sur iPad. Échoue sur toute erreur, tout texte cassé ou tout débordement horizontal.
   « node tests/ecran.test.js safari » fait la même chose avec WebKit, le moteur de Safari.
   En local : npm i --no-save playwright-core@1.61.0, puis CHROME=/chemin/vers/chrome node tests/ecran.test.js */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium, webkit } = require('playwright-core'), SAFARI = process.argv.includes('safari');
const ROOT = path.join(__dirname, '..'), KEY = 'salle-blanche-3-beta', SAVES = Object.assign({ 'nouvelle partie': null }, JSON.parse(fs.readFileSync(path.join(__dirname, 'parties.json'), 'utf8')));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
// tirage reproductible : un échec se rejoue à l'identique
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const src = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'), names = (src.match(/const PEOPLE = \[([^\]]*)\]/) || ['', ''])[1].match(/[A-Za-zÀ-ÿ’-]+/g) || [];
const SKIP = ['wipe', 'reset', 'again', 'restore', 'filein', 'fileout', 'share', 'lang', 'export', 'import', 'theme', 'sound', 'tskip'];   // rien qui sorte de la page ou change le test
const bad = []; let screens = 0;

async function look(p, where, en) {
  screens++;
  const r = await p.evaluate(() => {
    const t = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) if (!n.parentElement.closest('script,textarea')) t.push(n.data);
    document.querySelectorAll('[aria-label]').forEach(e => t.push(e.getAttribute('aria-label')));
    const out = ['.top', '#home', '#view', '#alert', '#tabs', '.sheet'].map(q => document.querySelector(q)).filter(e => e && e.offsetParent !== null && e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.className);
    return { t, out, tabs: document.querySelectorAll('#tabs button').length };
  });
  if (!r.tabs) bad.push(where + ' : écran vide');
  r.out.forEach(x => bad.push(where + ' : déborde en largeur, ' + x));
  for (const x of new Set(r.t)) {
    if (/undefined|NaN|\[object|Infinity|\$\{/.test(x)) bad.push(where + ' : texte cassé « ' + x.trim().slice(0, 80) + ' »');
    if (en && /[éèêàçùûîôœ]/i.test(names.reduce((a, n) => a.split(n).join(''), x).replace('Français', ''))) bad.push(where + ' : français dans la version anglaise « ' + x.trim().slice(0, 80) + ' »');
  }
}
const close = async p => { for (let i = 0; i < 3 && await p.locator('.sheet').count(); i++) { const c = p.locator('.sheet [data-a=close]'); if (!await c.count()) return; await c.last().click(); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + server.address().port + '/';
  const b = SAFARI ? await webkit.launch() : await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  try {
    const jobs = []; let seed = 7;
    for (const lang of ['fr', 'en']) for (const [dev, width, height] of [['téléphone', 390, 844], ['iPad', 1210, 745], ['iPad vertical', 820, 1106]]) for (const name in SAVES) { if (SAFARI && (lang === 'fr') !== (dev === 'iPad')) { seed++; continue; } jobs.push({ lang, dev, width, height, name, seed: seed++ }); }   // WebKit est plus lent : iPad en français, téléphone en anglais
    const run = async j => {
      const c = await b.newContext({ viewport: { width: j.width, height: j.height }, locale: j.lang === 'fr' ? 'fr-FR' : 'en-US', serviceWorkers: 'block', hasTouch: SAFARI, deviceScaleFactor: SAFARI ? 2 : 1 }), p = await c.newPage(), at = `${j.lang}, ${j.dev}, ${j.name}`, en = j.lang === 'en'; let where = at;
      p.setDefaultTimeout(8000); p.on('pageerror', e => bad.push(where + ' : ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(where + ' : ' + m.text()); });
      try {
        const s = SAVES[j.name]; if (s) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(s)]);
        await p.goto(url); await p.waitForSelector('#tabs button', { state: 'attached' }); await look(p, at + ', ouverture', en); await close(p);
        const tabs = await p.locator('#tabs [data-a=tab]').evaluateAll(l => l.filter(e => e.offsetParent).map(e => e.dataset.i));
        for (const t of tabs) {
          await close(p); await p.locator(`#tabs [data-i="${t}"]`).click(); if (t === 'home' && j.width > 739) continue;
          const subs = await p.locator('[data-a=sub], [data-a=hsub]').evaluateAll(l => l.map(e => e.dataset.i));
          for (const u of subs.length ? subs : ['']) {
            if (u) await p.locator(`:is([data-a=sub], [data-a=hsub])[data-i="${u}"]`).click(); where = `${at}, ${t} ${u}`; await look(p, where, en);
            const sheets = await p.locator('[data-a=sheet]').evaluateAll(l => [...new Set(l.filter(e => e.offsetParent && !e.disabled).map(e => e.dataset.i))]);
            for (const i of sheets) { const e = p.locator(`[data-a=sheet][data-i="${i}"]`).first(); if (!await e.count()) continue; await e.evaluate(x => x.dispatchEvent(new MouseEvent('click', { bubbles: true }))); where = `${at}, ${t} ${u}, fenêtre ${i}`; await look(p, where, en); await close(p); }
          }
        }
        // puis des gestes au hasard, comme un enfant pressé
        const r = rng(j.seed); for (let k = 0; k < 60; k++) {
          const d = await p.evaluate(([x, skip]) => { const l = [...document.querySelectorAll('[data-a]')].filter(e => !e.disabled && e.dataset.a !== 'back' && !skip.includes(e.dataset.a) && (document.querySelector('.sheet') ? e.closest('.sheet') : e.offsetParent)); const e = l[Math.floor(x * l.length)]; if (!e) return null; e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return e.dataset.a + ' ' + e.dataset.i; }, [r(), SKIP]);
          where = `${at}, geste ${k + 1} (${d})`; if (k % 6 === 5) await look(p, where, en);
        }
      } catch (e) { bad.push(where + ' : ' + e.message.split('\n')[0]); }
      await c.close();
    };
    await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await run(jobs.shift()); }));
    for (const [lang, h1] of [['fr-FR', ['Confidentialité', 'Mentions légales']], ['en-US', ['Privacy', 'Legal notice']]]) { const c = await b.newContext({ locale: lang, serviceWorkers: 'block' }), p = await c.newPage(), l = ['confidentialite', 'mentions-legales']; for (const i of [0, 1]) { await p.goto(url + l[i] + '/'); const t = await p.locator('h1:visible').allInnerTexts(); if (t.join() !== h1[i]) bad.push(`${lang}, ${l[i]} : « ${t} »`); } await c.close(); }
  } finally { await b.close(); server.close(); }
  const u = [...new Set(bad)]; if (u.length) { console.error(u.slice(0, 40).join('\n') + (u.length > 40 ? `\n… et ${u.length - 40} autres` : '')); process.exit(1); }
  console.log(SAFARI ? 'OK écrans, moteur de Safari' : 'OK écrans', screens);
})();
