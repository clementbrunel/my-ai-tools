import { canAddPlayer } from '../../core/scoring'
import type { Game } from '../../core/types'
import { GAMES } from '../../games'
import { Details } from '../../shared/Details'
import { Rules } from '../../shared/Rules'
import { AddPlayer } from './AddPlayer'
import { finish } from './actions'
import { FinalCount } from './FinalCount'
import { PlayerName } from './PlayerName'
import { RoundTable } from './RoundTable'

interface RoundsPanelProps {
  game: Game
  over: boolean
  onEdit: (round: number) => void
}

/** What was played so far, the rules and the names. */
export const RoundsPanel = ({ game, over, onEdit }: RoundsPanelProps) => (
  <section className="panel">
    {GAMES[game.jeu].Breakdown ? (
      <FinalCount game={game} onEdit={() => onEdit(0)} />
    ) : (
      <>
        <h2>Manches</h2>
        <RoundTable game={game} onEdit={onEdit} />
      </>
    )}
    {canAddPlayer(game) && <AddPlayer game={game} />}
    {!over && game.manches.length > 0 && (
      <div className="row" style={{ marginTop: 12 }}>
        <button className="line" onClick={() => finish(game)}>
          Terminer la partie maintenant
        </button>
      </div>
    )}
    <Rules def={GAMES[game.jeu]} options={game.options} />
    <Details title="Modifier les noms">
      {game.joueurs.map((_, i) => (
        <PlayerName key={i} game={game} index={i} />
      ))}
    </Details>
  </section>
)
