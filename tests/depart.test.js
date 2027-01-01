/* L'ancienne adresse retrouve la partie, la copie sans rien changer, et reste muette s'il n'y en a pas. CHROME=/chemin node tests/depart.test.js */
const http = require('http'), fs = require('fs'), path = require('path'), A = require('assert'), { chromium } = require('playwright-core'), E = require('../engine.js'), ROOT = path.join(__dirname, '..'), KEY = 'salle-blanche-3-beta';
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + server.address().port, b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  try {
    const s = E.newState(); s.cash = 12345; s.play = 4000; s.ch = 2; const txt = E.serialize(s);
    for (const [lang, page, word] of [['fr-FR', '/', 'Chapitre 2'], ['en-US', '/', 'Chapter 2'], ['fr-FR', '/beta/', 'Chapitre 2']]) {
      const c = await b.newContext({ locale: lang, viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' }), p = await c.newPage(), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text()); });
      await p.goto(url + page); A.strictEqual(await p.locator('[data-copy]:visible').count(), 0, 'aucune partie');
      await p.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, txt]); await p.reload(); A((await p.locator('[data-info]:visible').innerText()).startsWith(word)); await p.locator('[data-copy]:visible').click();
      const got = await p.evaluate(() => navigator.clipboard.readText()); A.strictEqual(E.load(got).cash, 12345); A.strictEqual(E.load(got).ch, 2); A.strictEqual(await p.evaluate(k => localStorage.getItem(k), KEY), txt, 'partie intacte'); A.strictEqual(await p.locator('a.btn:visible').getAttribute('href'), 'https://uptimopolis.com/');
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); A.deepStrictEqual(bad, []); await c.close();
    }
  } finally { await b.close(); server.close(); }
  console.log('OK départ');
})().catch(e => { console.error(e); process.exit(1); });
