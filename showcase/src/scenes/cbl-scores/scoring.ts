import type { DemoGame } from './data'

/** Totals, leading total, and the winners (player indexes) once the target is reached. */
export function standings(game: DemoGame, rounds: number[][]) {
  const totals = rounds.reduce((sum, round) => sum.map((t, i) => t + round[i]), rounds[0].map(() => 0))
  const best = game.lowWins ? Math.min(...totals) : Math.max(...totals)
  if (!totals.some((t) => t >= game.target)) return { totals, best, winners: [] }
  const leaders = totals.flatMap((t, i) => (t === best ? [i] : []))
  if (!game.lastRoundBreaksTie) return { totals, best, winners: leaders }
  const last = rounds[rounds.length - 1]
  const top = Math.max(...leaders.map((i) => last[i]))
  return { totals, best, winners: leaders.filter((i) => last[i] === top) }
}
