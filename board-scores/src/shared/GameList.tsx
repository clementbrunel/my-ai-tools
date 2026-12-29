import { joinNames, points } from '../core/format'
import { status } from '../core/scoring'
import { go } from '../core/session'
import { deleteGame, saveGame } from '../core/store'
import { canWrite } from '../core/sync'
import { toast } from '../core/toast'
import type { Game } from '../core/types'
import { GAMES, gameName } from '../games'

function summary(g: Game) {
  const e = status(g)
  if (!e.over && GAMES[g.jeu].Breakdown) return `${joinNames(g.joueurs.map((j) => j.n))}, décompte à faire`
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

/** Games to open or delete. */
export function GameList({ games }: { games: Game[] }) {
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
