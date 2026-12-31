import type { EntryProps } from '../../core/types'
import { Keypad } from '../../shared/Keypad'
import { nextPlayer } from '../../shared/PlayerChips'
import { pilisBefore } from './rules'

// From mild to burning
const HEAT = ['#2b7a34', '#6b7000', '#8a6400', '#a35200', '#b34300', '#bf3414', '#c1272d', '#a81c3a', '#8c1440', '#6e0f3f']

/** The Pilis received by each player, or discarded thanks to a mission. */
export function Pilis(props: EntryProps) {
  const { game, entry, onChange } = props,
    held = pilisBefore(game, entry.m ?? undefined),
    most = Math.max(...held)
  function discard(k: number) {
    const v = entry.v.with(entry.j, -k)
    onChange({ v, j: nextPlayer(v, entry.j) })
  }
  return (
    <>
      <Keypad {...props} colors={HEAT} />
      {most > 0 && (
        <>
          <p className="ask">Pilis défaussés grâce à une mission</p>
          <div className="discard">
            {Array.from({ length: most }, (_, i) => i + 1).map((k) => (
              <button
                key={k}
                className="line"
                aria-label={`Défausser ${k}`}
                disabled={k > held[entry.j]}
                onClick={() => discard(k)}
              >
                −{k}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
