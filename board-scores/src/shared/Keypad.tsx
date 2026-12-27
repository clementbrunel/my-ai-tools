import type { EntryProps } from '../core/types'
import { Dot } from './ui'

/** One tap per player, for rounds scored from 0 to 9: the next player without a score is selected by itself. */
export function Keypad({ game, entry, onChange, colors }: EntryProps & { colors: string[] }) {
  function press(k: number) {
    const v = entry.v.with(entry.j, k)
    const others = v.map((_, d) => (entry.j + d + 1) % v.length)
    onChange({ v, j: others.find((i) => v[i] === '') ?? entry.j })
  }
  return (
    <>
      <div className="who">
        {game.joueurs.map((j, i) => (
          <button key={i} className="chip" aria-pressed={entry.j === i} onClick={() => onChange({ j: i })}>
            <Dot c={j.c} />
            <span>{j.n}</span>
            <b>{entry.v[i] === '' ? '–' : entry.v[i]}</b>
          </button>
        ))}
      </div>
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
