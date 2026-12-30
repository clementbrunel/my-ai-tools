#!/usr/bin/env bash
# Copie les cartes du jeu (zones, instances, continents) dans dist-preview/maps/ pour l'aperçu
# publié en artefact claude.ai, où les images distantes sont bloquées. Cache local : .map-cache/
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist-preview/maps
CACHE=${MAP_CACHE:-.map-cache}
mkdir -p "$OUT" "$CACHE"
get() { # get <url> <fichier>
  [ -s "$CACHE/$2" ] || curl -sSf -o "$CACHE/$2" "$1" || { rm -f "$CACHE/$2"; echo "manque: $2" >&2; return 0; }
  cp "$CACHE/$2" "$OUT/$2"
}
ids=$(python3 -c "import json;d=json.load(open('src/features/map/zones.json'));print(' '.join(str(x['id']) for x in d['zones']+d['instances']))")
for id in -3 -6 $ids; do
  case $id in
    1583|2159|16560|16550|16842|16620|16554|16667) continue;; # no map on wowhead (NO_MAP)
    -3|-6|616|16591|16593|16651) lang=enus file=$id-en.jpg;;  # no up-to-date French version (EN_MAPS)
    *) lang=frfr file=$id.jpg;;
  esac
  get "https://wow.zamimg.com/images/wow/classicplus/maps/$lang/original/$id.jpg" "$file"
done
echo "$(ls "$OUT" | wc -l) cartes"
