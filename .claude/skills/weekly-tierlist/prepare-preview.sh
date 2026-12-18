#!/usr/bin/env bash
# Builds wow-companion's preview bundle (no CDN download) into a staging folder for the Artifact tool.
#
#   prepare-preview.sh review <pr-number> <out-dir>   # MR preview: opens on the tier list, title « Tier list — aperçu MR #N »
#   prepare-preview.sh prod <out-dir>                  # production preview of main: title « WoW Forever Companion »
#
# Only the page, JS/CSS and the latin fonts are staged: icons/, maps/ and persos/ are not rebuilt
# (their download scripts need Blizzard's CDN, blocked from the cloud sandbox) — the caller copies
# them server side from the production artifact with `files: {path: {artifact, path}}`.
# Prints a JSON object {published path: local path} for the local files, plus the commit built.
set -euo pipefail
mode=${1:?mode: review|prod}
if [ "$mode" = review ]; then pr=${2:?pr number}; out=${3:?out dir}; else out=${2:?out dir}; fi
root=$(git rev-parse --show-toplevel)
cd "$root/wow-companion/frontend"
[ -d node_modules ] || npm ci --silent
npx tsc >&2
VITE_PREVIEW=1 npx vite build >&2
rm -rf "$out" && mkdir -p "$out/assets"
cp dist-preview/index.html dist-preview/icon.svg "$out/"
cp dist-preview/assets/*.js dist-preview/assets/*.css "$out/assets/"
cp dist-preview/assets/*-latin-*.woff2 "$out/assets/"
if [ "$mode" = review ]; then
  python3 - "$out/index.html" "$pr" <<'PY'
import re, sys
p, pr = sys.argv[1], sys.argv[2]
s = open(p).read()
s = re.sub(r'<title>.*?</title>', f'<title>Tier list — aperçu MR #{pr}</title>', s, count=1)
if 'location.hash' not in s:
    s = s.replace('<script type="module"', '<script>if(!location.hash)location.hash="#/tierlist/dps"</script>\n    <script type="module"', 1)
open(p, 'w').write(s)
PY
fi
commit=$(git rev-parse HEAD)
printf '{"commit":"%s","built":"%s"}\n' "$commit" "$(date -u +%FT%TZ)" > "$out/preview-version.json"
python3 - "$out" <<'PY'
import json, os, sys
out = sys.argv[1]
files = {}
for d, _, names in os.walk(out):
    for n in sorted(names):
        full = os.path.join(d, n)
        rel = os.path.relpath(full, out)
        if rel != 'index.html':
            files[rel] = full
print(json.dumps({'page': os.path.join(out, 'index.html'), 'files': files}, indent=1))
PY
