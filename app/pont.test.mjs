/* Vérifie native.js dans un navigateur, avec un faux iPhone : reprise d'une partie vidée, deux fichiers alternés, effacement, partage.
   ESSAI absent : node www.mjs && CHROME=… node pont.test.mjs */
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert';
const { chromium } = createRequire(import.meta.url)('playwright-core'), here = dirname(fileURLToPath(import.meta.url)), www = join(here, 'www'), KEY = 'salle-blanche-3-beta', T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = join(www, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); } if (q.url === '/') f = join(www, 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[extname(f)] || 'text/plain' }); r.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`, P = JSON.parse(readFileSync(join(here, '../tests/parties.json'), 'utf8'));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), err = [];
const c = await b.newContext({ viewport: { width: 402, height: 874 }, locale: 'fr-FR', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)' }), disk = {}, calls = [];
await c.exposeFunction('__natif', (p, m, o) => {
  calls.push([p, m, o]); const k = o.directory + '/' + o.path; if (p !== 'Filesystem') return {};
  if (m === 'writeFile') { disk[k] = o.data; return { uri: 'file:///' + k }; } if (m === 'readFile') return k in disk ? { data: disk[k] } : null; if (m === 'deleteFile') { delete disk[k]; return {}; }
});
let lent = 0, panne = false; await c.exposeFunction('__etat', () => [lent, panne]);
await c.addInitScript(() => { window.Capacitor = { nativePromise: async (p, m, o) => { const [lent, panne] = await window.__etat(); if (m === 'readFile' && lent) await new Promise(r => setTimeout(r, lent)); if (m === 'readFile' && panne) throw new Error('verrouillé'); const r = await window.__natif(p, m, o); if (r === null) throw new Error('File does not exist'); return r; } }; });
const open = async () => { const p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); }); await p.goto(url); await p.waitForSelector('#tabs button', { state: 'attached' }); return p; };
const play = s => Math.round(JSON.parse(s).play), file = t => JSON.stringify({ v: 1, t, keys: { [KEY]: JSON.stringify(P['chapitre 4']), [KEY + '-t']: String(t), 'autre-site': 'non' } });
// 1. stockage web vide, un fichier abîmé et un bon : la partie revient
disk['LIBRARY/racktopia-b.json'] = file(Date.now() - 5000); disk['LIBRARY/racktopia-a.json'] = '{"v":1,"t":99';
let p = await open(); assert.equal(await p.evaluate(() => Native.start), 'partie reprise du fichier'); assert.equal(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).ch, KEY), 4); assert.equal(await p.evaluate(() => localStorage.getItem('autre-site')), null);
assert(calls.some(x => x[1] === 'hide')); assert(calls.some(x => x[1] === 'setStyle' && x[2].style === 'LIGHT'));
// 2. les écritures alternent et chaque fichier est complet
await p.evaluate(() => Native.save(true)); await p.evaluate(() => Native.save(true)); for (const f of ['a', 'b']) assert.equal(JSON.parse(JSON.parse(disk[`LIBRARY/racktopia-${f}.json`]).keys[KEY]).ch, 4);
// 3. réglages : la ligne Vibrations existe, le site n'est plus cité
if (await p.locator('.sheet').count()) await p.click('[data-a=close]'); await p.click('[data-a=sheet][data-i=set]'); assert.equal(await p.locator('[data-a=vib]').count(), 1); await p.click('[data-a=vib]'); const n = calls.filter(x => x[0] === 'Haptics').length; await p.click('[data-a=close]'); await p.click('.tabs [data-i=salle]'); await p.click('[data-a=qty][data-i="10"]'); assert.equal(calls.filter(x => x[0] === 'Haptics').length, n, 'vibrations coupées');
await p.click('[data-a=sheet][data-i=aide]'); assert.equal(await p.locator('.sheet a[href*="mentions"]').count(), 0); await p.click('.sheet a[href*="confidentialite"]'); await p.waitForSelector('h1'); assert.equal(await p.locator('main.fr details').count(), 4); await p.click('main.fr .back'); await p.waitForSelector('#tabs button', { state: 'attached' });
// 4. partage de la partie en fichier
if (await p.locator('.sheet').count()) await p.click('[data-a=close]'); await p.click('[data-a=sheet][data-i=set]'); await p.click('.sheet [data-i=save]'); await p.click('[data-a=fileout]'); await p.waitForTimeout(200); const s = calls.filter(x => x[0] === 'Share').pop(); assert(/^file:.*racktopia-chapitre-4-.*\.txt$/.test(s[2].files[0]));
// 5. stockage web plus récent que le fichier : il garde la main
await p.close(); const old = file(Date.now() - 9e6); disk['LIBRARY/racktopia-a.json'] = old; disk['LIBRARY/racktopia-b.json'] = old; p = await open(); assert.equal(await p.evaluate(() => Native.start), 'stockage web à jour');
// 6. tout supprimer efface aussi les fichiers, et ils ne reviennent pas
if (await p.locator('.sheet').count()) await p.click('[data-a=close]'); await p.click('[data-a=sheet][data-i=set]'); if (!await p.locator('[data-a=wipe]').count()) await p.click('.sheet [data-i=save]'); await p.click('[data-a=wipe]'); await p.click('[data-a=wipe]'); await p.waitForTimeout(800); assert.equal(Object.keys(disk).filter(k => k.startsWith('LIBRARY')).length, 0); assert.equal(await p.evaluate(k => localStorage.getItem(k) && JSON.parse(localStorage.getItem(k)).ch === 4, KEY), null);
// 7. téléphone très lent : le jeu attend la partie au lieu d'en commencer une autre
await p.close(); for (const k in disk) delete disk[k]; disk['LIBRARY/racktopia-a.json'] = file(Date.now()); const vide = async () => { const x = await c.newPage(); await x.goto(url + 'version.txt'); await x.evaluate(() => localStorage.clear()); await x.close(); };
await vide(); lent = 5000; p = await open(); assert.equal(await p.evaluate(() => Native.start), 'partie reprise du fichier'); lent = 0; await p.close();
// 8. fichier présent mais illisible : la nouvelle partie ne l'écrase pas
await vide(); panne = true; const avant = JSON.stringify(disk); p = await open(); assert.equal(await p.evaluate(() => Native.start), 'fichier illisible'); await p.evaluate(() => Native.save(true)); assert.equal(JSON.stringify(disk), avant); panne = false;
assert.deepEqual(err, []); await b.close(); srv.close(); console.log('OK pont de l’app');
