import { status } from '../core/scoring'
import type { Game } from '../core/types'
import { GameList } from './GameList'
import { Wins } from './Wins'

export const newestFirst = (games: Record<string, Game>) => Object.values(games).sort((a, b) => b.cree - a.cree)

export function OngoingGames({ games }: { games: Game[] }) {
  const ongoing = games.filter((g) => !status(g).over)
  if (!ongoing.length) return null
  return (
    <>
      <h2>Reprendre une partie</h2>
      <GameList games={ongoing} />
    </>
  )
}

export function FinishedGames({ games }: { games: Game[] }) {
  const finished = games.filter((g) => status(g).over)
  if (!finished.length) return null
  return (
    <>
      <h2>Parties terminées</h2>
      <GameList games={finished} />
      <h2>Victoires</h2>
      <Wins games={finished} />
    </>
  )
}
