import { starterOf } from '../../core/scoring'
import type { Game } from '../../core/types'
import { nextStarter } from './actions'

export const Starter = ({ game, round }: { game: Game; round: number }) => (
  <div className="row">
    <span>{starterOf(game, round).n} commence.</span>
    {!game.manches.length && <button onClick={() => nextStarter(game)}>Changer</button>}
  </div>
)
