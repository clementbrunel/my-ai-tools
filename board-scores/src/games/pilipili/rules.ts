import type { Game } from '../../core/types'

/** Pilis in front of each player when this round starts: a mission cannot make them discard more. */
export const pilisBefore = ({ joueurs, manches }: Game, round = manches.length) =>
  joueurs.map((_, i) => manches.slice(0, round).reduce((sum, m) => sum + m.s[i], 0))
