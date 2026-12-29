import { joinNames, points } from '../../core/format'
import { status } from '../../core/scoring'
import type { Game } from '../../core/types'
import { GAMES } from '../../games'
import { extend, rematch, reopen } from './actions'

/** Who won, and what to do next. */
export function Result({ game }: { game: Game }) {
  const e = status(game),
    def = GAMES[game.jeu],
    extendable = def.extendable && !!game.cible
  return (
    <section className="win">
      <h1>
        {joinNames(e.winners)} {e.winners.length > 1 ? 'se partagent la victoire' : 'gagne la partie'}
      </h1>
      {e.tieBroken && <p>Égalité à {points(e.best)}, départagée par {def.tieBrokenBy}.</p>}
      <div className="row">
        <button className="go" onClick={() => rematch(game)}>
          Revanche
        </button>
        {game.fini || game.gagnant != null ? (
          <button className="line" onClick={() => reopen(game)}>
            Reprendre la partie
          </button>
        ) : (
          extendable && (
            <button className="line" onClick={() => extend(game)}>
              Prolonger de 5 points
            </button>
          )
        )}
      </div>
    </section>
  )
}
