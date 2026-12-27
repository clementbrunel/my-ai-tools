import { go } from '../../core/session'
import { GAMES } from '../../games'
import { Scene } from '../../shared/Scene'

const DEMO_PLAYERS = [{ c: 0 }, { c: 1 }, { c: 3 }]

/** One illustrated button per game. */
export const Posters = () => (
  <div className="posters">
    {Object.entries(GAMES).map(([id, def]) => (
      <button key={id} className={`poster t-${id}`} onClick={() => go('nouveau-' + id)}>
        <Scene def={def} players={DEMO_PLAYERS} totals={def.demo} target={15} poster />
        <div className="cap">
          <h2>{def.nom}</h2>
          <p>{def.tagline}</p>
        </div>
      </button>
    ))}
  </div>
)
