#!/usr/bin/env bash
# Builds the "aperçu de main" bundle of one project (see projects.json) from the checked-out
# commit into a staging folder for the Artifact tool.
#
#   prepare-preview.sh <project id> <out-dir>
#
# Prints a JSON object {page, files: {published path: local path}, commit}.
set -euo pipefail
tool=${1:?project id (see projects.json)}
out=${2:?out dir}
here=$(cd "$(dirname "$0")" && pwd)
root=$(git rev-parse --show-toplevel)
commit=$(git -C "$root" rev-parse HEAD)
built=$(date -u +%FT%TZ)

stage_dist() { # <dist dir>: copy a whole build output into $out
  rm -rf "$out" && mkdir -p "$out"
  cp -r "$1"/. "$out/"
}

case "$tool" in
  my-money-hub)
    cd "$root/my-money-hub/frontend"
    [ -d node_modules ] || npm ci --silent >&2
    rm -rf dist-preview
    VITE_PREVIEW_COMMIT=$commit VITE_PREVIEW_BUILT=$built npm run build:preview >&2
    stage_dist dist-preview
    python3 - "$out/index.html" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p).read()
s = re.sub(r'<title>.*?</title>', '<title>My Money Hub — aperçu de main</title>\n    <meta name="claude:search" content="Aperçu cliquable de l\'agrégateur de comptes My Money Hub tel qu\'il est sur la branche principale, avec des données fictives. On y parcourt le patrimoine total, les comptes par banque et leur évolution. Maquette, démo, tableau de bord bancaire perso.">', s, count=1)
open(p, 'w').write(s)
PY
    ;;
  wow-companion)
    # Same bundle as the weekly tier list routine's prod preview (no CDN download: icons/maps/persos
    # stay in the artifact, hence publish_mode "patch").
    "$root/.claude/skills/weekly-tierlist/prepare-preview.sh" prod "$out" >/dev/null
    ;;
  showcase)
    cd "$root/showcase"
    [ -d node_modules ] || npm ci --silent >&2
    npm run build >&2
    stage_dist dist
    ;;
  claude-inbox)
    cd "$root/claude-inbox"
    [ -d node_modules ] || npm ci --silent >&2
    PREVIEW_COMMIT=$commit PREVIEW_BUILT=$built npm run build:preview >&2
    stage_dist dist-preview
    ;;
  cbl-media-droid)
    # Android app: a web reproduction of its screens, built from the app's own resources.
    rm -rf "$out" && mkdir -p "$out"
    PREVIEW_SOURCE=${PREVIEW_SOURCE:-main, commit ${commit:0:8}} node "$root/cbl-media-droid/preview/build.mjs" "$out" >&2
    ;;
  *) echo "unknown project: $tool (see $here/projects.json)" >&2; exit 2 ;;
esac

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
