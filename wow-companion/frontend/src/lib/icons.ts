import type { SyntheticEvent } from 'react'

// Icônes servies par le CDN officiel de Blizzard (mêmes noms de fichiers que dans le jeu).
// Le service worker les met en cache (voir vite.config.ts) : elles restent dispo hors-ligne.
export const iconUrl = (name: string, size: 36 | 56 = 56) =>
  `https://render.worldofwarcraft.com/eu/icons/${size}/${name}.jpg`

// Icône de secours (hors-ligne, icône inconnue, ou aperçu en artefact où les images distantes sont bloquées).
const FALLBACK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3442"/><stop offset="1" stop-color="#16131a"/></linearGradient></defs><rect width="56" height="56" fill="url(#g)"/><path d="M28 10l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#e2b857" opacity=".8"/></svg>',
  )

export function iconFallback(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  if (img.src !== FALLBACK) img.src = FALLBACK
}
