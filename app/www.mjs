/* Copie le jeu dans app/www, sans ce qui n'a de sens que sur le site : cache hors ligne, manifeste, mentions de l'hébergeur.
   ESSAI=1 ajoute essai.js, qui parcourt le jeu tout seul pendant les tests sur simulateur. */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), www = join(here, 'www'), read = f => readFileSync(join(root, f), 'utf8');
rmSync(www, { recursive: true, force: true }); mkdirSync(join(www, 'icons'), { recursive: true }); mkdirSync(join(www, 'confidentialite'));
let html = read('index.html');
const js = [...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>\n?/g)].map(m => m[1]), need = ['boot.js', 'engine.js', 'save.js', 'ui.js'];
if (need.some(f => !js.includes(f)) || js[0] !== 'boot.js' || js.at(-1) !== 'ui.js') throw new Error('index.html a changé : ' + js);
for (const f of [...js, 'style.css', 'pages.css']) cpSync(join(root, f), join(www, f));
cpSync(join(root, 'fonts'), join(www, 'fonts'), { recursive: true }); for (const f of ['icon-192.png', 'logo.svg']) cpSync(join(root, 'icons', f), join(www, 'icons', f));
cpSync(join(here, 'native.js'), join(www, 'native.js')); 
// les licences des logiciels embarqués, telles que leurs auteurs les fournissent
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), lic = (n, f) => `<details><summary>${n}</summary><pre>${esc(readFileSync(f, 'utf8').trim())}</pre></details>`, mod = n => join(here, 'node_modules/@capacitor', n, 'LICENSE');
const all = [['Capacitor', mod('ios')], ['Capacitor Filesystem, ion-ios-filesystem', mod('filesystem')], ['Capacitor Haptics, Share, Splash Screen', mod('haptics')], ['Rubik', join(root, 'fonts/OFL-Rubik.txt')]].map(x => lic(...x)).join('\n');
const conf = readFileSync(join(here, 'confidentialite.html'), 'utf8'); if (conf.split('<!--LICENCES-->').length !== 3) throw new Error('confidentialite.html');
writeFileSync(join(www, 'confidentialite/index.html'), conf.replaceAll('<!--LICENCES-->', () => all).replace('</head>', '<style>details{margin:0 0 10px}summary{min-height:44px;display:flex;align-items:center;font-weight:600}pre{white-space:pre-wrap;font-size:.75em}</style>\n</head>'));
const suite = [...js]; if (process.env.ESSAI) { suite.push('essai.js'); cpSync(join(here, 'essai.js'), join(www, 'essai.js')); }
html = html.replace(/<script src=[^>]+><\/script>\n?/g, '').replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta name="(apple-)?mobile-web-app[^>]*>\n?/g, '').replace(/\?v=[\d.]+/g, '').replace("manifest-src 'self'; ", '').replace("worker-src 'self'; ", '')
  .replace('</body>', `<script src="native.js" data-suite="${suite.join(' ')}"></script>\n</body>`);
writeFileSync(join(www, 'index.html'), html);
const version = /VERSION = '([\d.]+)'/.exec(read('ui.js'))[1]; writeFileSync(join(www, 'version.txt'), version); console.log(version);
