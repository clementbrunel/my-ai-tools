#!/usr/bin/env bash
# Copie les images Blizzard de la fiche de démonstration (preview-fixture.json) dans
# dist-preview/persos/, pour l'aperçu en artefact où les images distantes sont bloquées.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist-preview/persos
CACHE=${PERSO_CACHE:-.perso-cache}
mkdir -p "$OUT" "$CACHE"
for url in $(grep -o 'https://render\.worldofwarcraft\.com/[^"]*' src/features/characters/preview-fixture.json | sort -u); do
  f=$(echo "${url#https://render.worldofwarcraft.com/}" | tr / _)
  [ -s "$CACHE/$f" ] || curl -sSf -o "$CACHE/$f" "$url" || { rm -f "$CACHE/$f"; echo "manque: $url" >&2; continue; }
  cp "$CACHE/$f" "$OUT/$f"
done
echo "$(ls "$OUT" | wc -l) images de personnage"
