/* Chaque phrase française du code doit avoir sa traduction anglaise, avec les mêmes valeurs et les mêmes balises. */
const fs = require('fs'), A = require('assert'), path = require('path'); process.chdir(path.join(__dirname, '..'));
const out=new Map();
for(const f of ['engine.js','scene.js','boot.js','save.js','ui.js','icons.js','sound.js']){let src;try{src=fs.readFileSync(f,'utf8')}catch(e){continue}
 const n=src.length;for(let i=0;i<n;i++){ if(src[i]!=='T'||/[\w$.]/.test(src[i-1]||''))continue; let j=i+1,c=src[j];
  if(c==='('&&(src[j+1]==="'"||src[j+1]==='"')){const q=src[j+1];let k=j+2;while(src[k]!==q){if(src[k]==='\\')k++;k++}const s=eval(src.slice(j+1,k+1));out.set(s,(out.get(s)||[]).concat(f))}
  else if(c==='`'){let k=j+1,s='',d=0,idx=0;while(src[k]!=='`'){if(src[k]==='\\'){s+=eval('`'+src.slice(k,k+(src[k+1]==='u'?6:2))+'`');k+=src[k+1]==='u'?6:2;continue}if(src[k]==='$'&&src[k+1]==='{'){let dep=1,m=k+2;const st=[];while(dep){const ch=src[m];if(ch==="'"||ch==='"'){let q=ch;m++;while(src[m]!==q){if(src[m]==='\\')m++;m++}}else if(ch==='`'){let lvl=1;m++;const skip=()=>{while(src[m]!=='`'){if(src[m]==='\\'){m+=2;continue}if(src[m]==='$'&&src[m+1]==='{'){m+=2;let dd=1;while(dd){const h=src[m];if(h==="'"||h==='"'){const q=h;m++;while(src[m]!==q){if(src[m]==='\\')m++;m++}}else if(h==='`'){m++;skip()}else if(h==='{')dd++;else if(h==='}')dd--;m++}continue}m++}};skip()}else if(ch==='{')dep++;else if(ch==='}')dep--;m++}s+='{'+idx+++'}';k=m;continue}s+=src[k];k++}out.set(s,(out.get(s)||[]).concat(f))}
 }}
let D = null; global.window = { T: { add: (c, d) => { D = d; }, use: () => {} }, Prefs: { lang: () => 'en' } }; require('../en.js');
const ph = s => (s.match(/\{\d+\}/g) || []).sort().join(), tg = s => (s.match(/<\/?[a-z0-9]+/g) || []).join(), miss = [...out.keys()].filter(k => !(k in D));
A.deepStrictEqual(miss, [], 'phrases sans traduction anglaise'); A.deepStrictEqual(Object.keys(D).filter(k => !out.has(k)), [], 'traductions qui ne servent plus');
for (const k in D) { A.strictEqual(ph(D[k]), ph(k), k); A.strictEqual(tg(D[k]), tg(k), k); }
console.log('OK langue', out.size);
