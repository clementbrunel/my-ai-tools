import type { Round } from '../../core/types'

const setsOf = (tablets: number, compasses: number, gears: number) =>
  tablets ** 2 + compasses ** 2 + gears ** 2 + 7 * Math.min(tablets, compasses, gears)

/** Science: the square of each symbol, plus 7 per set of three. free: symbols of the player's choice, used at their best. */
export function sciencePoints([tablets, compasses, gears, free]: number[]) {
  let best = 0
  for (let t = 0; t <= free; t++)
    for (let c = 0; c <= free - t; c++) best = Math.max(best, setsOf(tablets + t, compasses + c, gears + free - t - c))
  return best
}

export const treasuryPoints = ([coins]: number[]) => Math.floor(coins / 3)

/** Final tie: the most coins wins. Still tied, or coins unknown, the victory is shared. */
export function richest(tied: number[], round: Round) {
  const coins = (round.lignes as Record<string, number[]> | undefined)?.tresor
  if (!Array.isArray(coins)) return tied
  const best = Math.max(...tied.map((i) => coins[i]))
  return tied.filter((i) => coins[i] === best)
}
