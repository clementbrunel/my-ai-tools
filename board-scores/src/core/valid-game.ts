import { GAMES } from '../games'
import type { Game } from './types'

// Saved games can come from a paste, the shared database or another page of the same origin: check every field we display.
export const validGame = (x: unknown): x is Game => {
  const g = x as Game | null
  return (
    !!g &&
    typeof g.id === 'string' &&
    /^[a-z0-9]{4,40}$/.test(g.id) &&
    Object.hasOwn(GAMES, g.jeu) &&
    Number.isFinite(g.maj) &&
    Number.isFinite(g.cree) &&
    (g.titre == null || typeof g.titre === 'string') &&
    (g.cible == null || Number.isFinite(g.cible)) &&
    Number.isInteger(g.premier) &&
    (g.options == null || (Array.isArray(g.options) && g.options.every((o) => typeof o === 'string'))) &&
    (g.gagnant == null || (Number.isInteger(g.gagnant) && !!g.joueurs?.[g.gagnant])) &&
    Array.isArray(g.joueurs) &&
    g.joueurs.length > 0 &&
    g.joueurs.every((j) => j && typeof j.n === 'string' && Number.isInteger(j.c)) &&
    Array.isArray(g.manches) &&
    g.manches.every((m) => Array.isArray(m?.s) && m.s.length === g.joueurs.length && m.s.every(Number.isFinite))
  )
}
