import { joinNames, points } from '../core/format'
import { status } from '../core/scoring'
import { go } from '../core/session'
import { canWrite, deleteGame, saveGame } from '../core/store'
import { toast } from '../core/toast'
import type { Game } from '../core/types'
import { GAMES, gameName } from '../games'

export const newestFirst = (games: Record<string, Game>) => Object.values(games).sort((a, b) => b.cree - a.cree)

function summary(g: Game) {
  const e = status(g)
  if (!e.over)
    return `${joinNames(g.joueurs.map((j) => j.n))}, ${e.n ? e.n + (e.n > 1 ? ' manches jouées' : ' manche jouée') : 'pas encore commencée'}`
  const how = g.gagnant != null ? (GAMES[g.jeu].instantWin ?? 'une victoire immédiate') : points(e.best)
  return `${joinNames(e.winners)} ${e.winners.length > 1 ? 'gagnent' : 'gagne'} avec ${how}`
}

function remove(g: Game) {
  if (!canWrite()) return
  deleteGame(g.id)
  toast('Partie supprimée.', () => saveGame(structuredClone(g)))
}

function GameList({ games }: { games: Game[] }) {
  return (
    <ul className="list">
      {games.map((g) => (
        <li key={g.id}>
          <button className="open" onClick={() => go('p-' + g.id)}>
            <b>{gameName(g)}</b>, {new Date(g.cree).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
            <br />
            {summary(g)}
          </button>
          <button onClick={() => remove(g)} aria-label="Supprimer cette partie">
            Supprimer
          </button>
        </li>
      ))}
    </ul>
  )
}

function Wins({ games }: { games: Game[] }) {
  const players = new Map<string, { won: number; played: number }>()
  for (const g of games) {
    const { winners } = status(g)
    for (const n of new Set(g.joueurs.map((j) => j.n))) {
      const p = players.get(n) ?? { won: 0, played: 0 }
      players.set(n, { won: p.won + +winners.includes(n), played: p.played + 1 })
    }
  }
  const ranking = [...players].sort(([, a], [, b]) => b.won - a.won || a.played - b.played).slice(0, 8)
  return (
    <div className="wins">
      {ranking.map(([n, p]) => (
        <div key={n}>
          <span>{n}</span>
          <div className="bar">
            <i style={{ width: `${(p.won / p.played) * 100}%` }} />
          </div>
          <b>
            {p.won} sur {p.played}
          </b>
        </div>
      ))}
    </div>
  )
}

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
