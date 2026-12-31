#!/bin/bash
# Installe l'app sur un simulateur, dépose une partie dans ses fichiers, puis la laisse parcourir le jeu en prenant une capture à chaque écran.
# simulateur.sh <chemin de App.app> <modèle> <dossier des captures> <partie> <langue> <light|dark> <tout|relance>
set -euo pipefail
APP=$1 MODELE=$2 OUT=$3 PARTIE=$4 LANGUE=$5 FOND=$6 MODE=$7 ID=com.neuschwander.racktopia
mkdir -p "$OUT"; cd "$(dirname "$0")"
U=$(xcrun simctl list devices available -j | node -e 'const d=JSON.parse(require("fs").readFileSync(0)).devices,m=process.argv[1];let r;for(const k of Object.keys(d).filter(k=>/iOS/.test(k)).sort())for(const x of d[k])if(x.name===m)r=x.udid;if(!r){console.error("absent : "+m+"\n"+[...new Set(Object.values(d).flat().map(x=>x.name))].join(", "));process.exit(1)}console.log(r)' "$MODELE")
echo "$MODELE : $U"; xcrun simctl boot "$U" 2>/dev/null || true; xcrun simctl bootstatus "$U" -b > /dev/null
xcrun simctl ui "$U" appearance "$FOND"; xcrun simctl status_bar "$U" override --time 9:41 --batteryState charged --batteryLevel 100 || true
xcrun simctl uninstall "$U" $ID 2>/dev/null || true; xcrun simctl install "$U" "$APP"
for i in 1 2; do xcrun simctl io "$U" screenshot "$OUT/00-accueil.png" > /dev/null 2>&1 || true; done   # le premier écran d'un simulateur est très lent
L="$(xcrun simctl get_app_container "$U" $ID data)/Library"; mkdir -p "$L"
lance() { # mode
  rm -f "$L"/essai-*; echo "$1" > "$L/essai-mode.txt"; xcrun simctl terminate "$U" $ID 2>/dev/null || true
  local a=(-AppleLanguages "($LANGUE)" -AppleLocale "$([ "$LANGUE" = fr ] && echo fr_FR || echo en_US)")
  xcrun simctl launch "$U" $ID "${a[@]}" > /dev/null; sleep 0.8; [ "$1" = tout ] && xcrun simctl io "$U" screenshot "$OUT/00-lancement.png" > /dev/null 2>&1 || true
  local vu="" n=0
  while [ $n -lt 4000 ]; do n=$((n + 1)); local e; e=$(cat "$L/essai-etape.txt" 2>/dev/null || true)
    if [ -n "$e" ] && [ "$e" != "$vu" ]; then vu=$e; [ "$e" = fin ] && break; sleep 0.4; xcrun simctl io "$U" screenshot "$OUT/$1-$e.png" > /dev/null 2>&1; echo "$e" > "$L/essai-ok.txt"; fi; sleep 0.2; done
  if [ "$vu" != fin ]; then echo "l'app ne répond pas, dernier écran : « $vu »"; xcrun simctl io "$U" screenshot "$OUT/$1-bloque.png" || true; ls -la "$L"; xcrun simctl spawn "$U" log show --last 3m --style compact --predicate 'process == "App"' | tail -80; exit 1; fi
  cp "$L/essai-fin.json" "$OUT/$1-fin.json"; cat "$OUT/$1-fin.json"; echo
}
node -e 'const p=require("../tests/parties.json")[process.argv[1]],K="salle-blanche-3-beta",t=Date.now();p.gd={off:1};p.dos=null;require("fs").writeFileSync(process.argv[2],JSON.stringify({v:1,t,keys:{[K]:JSON.stringify(p),[K+"-t"]:String(t)}}))' "$PARTIE" "$L/racktopia-a.json"
lance tout
if [ "$MODE" = relance ]; then ls -la "$L" | grep racktopia; lance relance; fi
node -e 'const f=require("fs"),d=process.argv[1],r=JSON.parse(f.readFileSync(d+"/tout-fin.json")),b=[...r.erreurs];if(r.depart!=="partie reprise du fichier")b.push("départ : "+r.depart);if((r.ecrans||[]).length<9)b.push("écrans : "+r.ecrans);if(f.existsSync(d+"/relance-fin.json")){const x=JSON.parse(f.readFileSync(d+"/relance-fin.json"));b.push(...x.erreurs);if(!(x.jeu>=r.jeu))b.push("la partie a reculé : "+r.jeu+" puis "+x.jeu)}if(b.length){console.error(b.join("\n"));process.exit(1)}console.log("OK "+d)' "$OUT"
xcrun simctl shutdown "$U"
