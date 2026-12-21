#!/usr/bin/env bash
# Builds my-money-hub's preview bundle (fictitious data, in-browser mock API) from the checked-out
# commit into a staging folder for the Artifact tool.
#
#   prepare-preview.sh my-money-hub <out-dir>
#
# Prints a JSON object {page, files: {published path: local path}, commit}.
set -euo pipefail
tool=${1:?tool (my-money-hub)}
out=${2:?out dir}
root=$(git rev-parse --show-toplevel)
case "$tool" in
  my-money-hub) front="$root/my-money-hub/frontend" ;;
  *) echo "unknown tool: $tool" >&2; exit 2 ;;
esac
commit=$(git -C "$root" rev-parse HEAD)
built=$(date -u +%FT%TZ)
cd "$front"
[ -d node_modules ] || npm install --silent --no-package-lock >&2
rm -rf dist-preview
VITE_PREVIEW_COMMIT=$commit VITE_PREVIEW_BUILT=$built npm run build:preview >&2
rm -rf "$out" && mkdir -p "$out"
cp -r dist-preview/. "$out/"
python3 - "$out/index.html" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p).read()
s = re.sub(r'<title>.*?</title>', '<title>My Money Hub — aperçu de main</title>\n    <meta name="claude:search" content="Aperçu cliquable de l\'agrégateur de comptes My Money Hub tel qu\'il est sur la branche principale, avec des données fictives. On y parcourt le patrimoine total, les comptes par banque et leur évolution. Maquette, démo, tableau de bord bancaire perso.">', s, count=1)
open(p, 'w').write(s)
PY
printf '{"commit":"%s","built":"%s"}\n' "$commit" "$built" > "$out/preview-version.json"
python3 - "$out" "$commit" <<'PY'
import json, os, sys
out, commit = sys.argv[1], sys.argv[2]
files = {}
for d, _, names in os.walk(out):
    for n in sorted(names):
        full = os.path.join(d, n)
        rel = os.path.relpath(full, out)
        if rel != 'index.html':
            files[rel] = full
print(json.dumps({'page': os.path.join(out, 'index.html'), 'files': files, 'commit': commit}, indent=1))
PY
