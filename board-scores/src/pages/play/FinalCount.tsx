import type { Game } from '../../core/types'
import { GAMES } from '../../games'

/** What a game scored in a single final count shows instead of its rounds. */
export function FinalCount({ game, onEdit }: { game: Game; onEdit: () => void }) {
  const { Breakdown } = GAMES[game.jeu],
    round = game.manches[0]
  return (
    <>
      <h2>Détail</h2>
      {round && Breakdown ? (
        <>
          <Breakdown players={game.joueurs} round={round} />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="line" onClick={onEdit}>
              Corriger le décompte
            </button>
          </div>
        </>
      ) : (
        <p style={{ marginTop: 8 }}>Le détail par catégorie s’affichera ici à la fin du décompte.</p>
      )}
    </>
  )
}
