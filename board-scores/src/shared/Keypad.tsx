import type { EntryProps } from '../core/types'
import { PlayerChips } from './PlayerChips'

/** One tap per player, for rounds scored from 0 to 9: the next player without a score is selected by itself. */
export function Keypad({ game, entry, onChange, colors }: EntryProps & { colors: string[] }) {
  function press(k: number) {
    const v = entry.v.with(entry.j, k)
    const others = v.map((_, d) => (entry.j + d + 1) % v.length)
    onChange({ v, j: others.find((i) => v[i] === '') ?? entry.j })
  }
  return (
    <>
      <PlayerChips players={game.joueurs} selected={entry.j} values={entry.v} onSelect={(j) => onChange({ j })} />
      <div className="pad">
        {Array.from({ length: 10 }, (_, k) => (
          <button key={k} id={'k' + k} style={{ '--k': colors[k % colors.length] }} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </>
  )
}
