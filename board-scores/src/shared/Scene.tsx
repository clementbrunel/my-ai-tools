import { colorOf } from '../core/format'
import type { GameDef } from '../core/types'

interface SceneProps {
  def: GameDef
  players: { c: number; n?: string }[]
  totals: number[]
  target?: number | null
  best?: number | null // leading total, once a round is noted
  poster?: boolean // no names nor totals
}

/** The illustration of a game: each player's piece moves with --p, from 0 (lowest total) to 1 (target reached). */
export function Scene({ def, players, totals, target, best, poster }: SceneProps) {
  const lo = Math.min(0, ...totals),
    hi = Math.max(1, target || 0, ...totals)
  const lead = (i: number) => (!poster && totals[i] === best ? 'col lead' : 'col')
  const { Backdrop, Piece, Pedestal, Foreground } = def
  return (
    <div className={players.length > 5 ? 'scene many' : 'scene'}>
      <Backdrop />
      <div className="guys">
        {players.map((j, i) => {
          const p = Math.min(1, (totals[i] - lo) / (hi - lo)).toFixed(3),
            color = colorOf(j.c)
          return (
            <div key={i} className={lead(i)} style={{ '--p': p, '--c': color }}>
              <div className="guy">
                <Piece color={color} index={j.c} />
              </div>
              {Pedestal && <Pedestal />}
            </div>
          )
        })}
      </div>
      {Foreground ? <Foreground /> : <div className="floor" />}
      {!poster && (
        <div className="guys">
          {players.map((j, i) => (
            <div key={i} className={lead(i)}>
              <div className="tag">
                <span className="num">{totals[i]}</span>
                <span className="nm">{j.n}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
