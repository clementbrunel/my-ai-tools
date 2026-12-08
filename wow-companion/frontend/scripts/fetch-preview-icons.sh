#!/usr/bin/env bash
# Embarque les icônes utilisées par l'app dans dist-preview/icons/*.json (data URI JPEG),
# pour l'aperçu publié en artefact claude.ai où les images distantes sont bloquées.
# À lancer après `npm run build:preview`. Paquets de 150 icônes max par fichier.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist-preview/icons
CACHE=${ICON_CACHE:-.icon-cache}
mkdir -p "$OUT" "$CACHE"
names=$( { grep -ho '"icon": "[^"]*"' src/features/talents/data/*.json | cut -d'"' -f4
           grep -ho "\(ic\|icon\): '[a-z0-9_]*'" src/features/tierlist/data.ts src/lib/classes.ts | cut -d"'" -f2; } | sort -u)
for n in $names; do
  f="$CACHE/$n.jpg"
  [ -s "$f" ] || curl -sSf -o "$f" "https://render.worldofwarcraft.com/eu/icons/56/$n.jpg" \
    || curl -sSf -o "$f" "https://wow.zamimg.com/images/wow/icons/medium/$n.jpg" || { rm -f "$f"; echo "manque: $n" >&2; }
done
python3 - "$OUT" "$CACHE" $names <<'PY'
import base64, json, os, sys
out, cache, names = sys.argv[1], sys.argv[2], sys.argv[3:]
icons = {n: 'data:image/jpeg;base64,' + base64.b64encode(open(f'{cache}/{n}.jpg','rb').read()).decode()
         for n in names if os.path.exists(f'{cache}/{n}.jpg')}
items, files = sorted(icons.items()), []
for i in range(0, len(items), 150):
    name = f'icons-{i // 150}.json'; files.append(name)
    json.dump(dict(items[i:i + 150]), open(f'{out}/{name}', 'w'))
json.dump({'files': files}, open(f'{out}/index.json', 'w'))
print(f'{len(icons)} icônes, {len(files)} fichiers')
PY
