import { deleted, dirty, games, saveLocal } from './store'
import { pushAll } from './sync'
import type { Game } from './types'
import { validGame } from './valid-game'

/* Copy and paste of the games, from one device to another */
export const exportGames = () => JSON.stringify({ parties: games })

/** Returns the number of games added or updated, or -1 when the text holds none. */
export function importGames(text: string): number {
  let x: { parties?: Record<string, Game> } | null
  try {
    x = JSON.parse(text)
  } catch {
    return -1
  }
  const found = Object.values(x?.parties || {}).filter(validGame)
  let added = 0
  for (const g of found) {
    if (games[g.id]?.maj >= g.maj) continue
    // Pasting back a game deleted here restores it
    if (deleted[g.id] >= g.maj) g.maj = deleted[g.id] + 1
    delete deleted[g.id]
    games[g.id] = g
    dirty[g.id] = 1
    added++
  }
  saveLocal()
  pushAll()
  return found.length ? added : -1
}
