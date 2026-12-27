import type { EntryProps } from '../core/types'
import { Dot } from './ui'

/** One number per player, negative and decimal ones included. The default way to note a round. */
export function ScoreFields({ game, entry, onChange }: EntryProps) {
  const set = (i: number, value: string) => onChange({ v: entry.v.with(i, value) })
  return (
    <div className="free">
      {game.joueurs.map((j, i) => {
        const value = String(entry.v[i])
        return (
          <label key={i}>
            <Dot c={j.c} />
            <span>{j.n}</span>
            <button
              type="button"
              className="line"
              aria-label={`Changer le signe pour ${j.n}`}
              onClick={(e) => {
                e.preventDefault()
                set(i, value.startsWith('-') ? value.slice(1) : '-' + value)
                document.getElementById('v' + i)?.focus()
              }}
            >
              ±
            </button>
            <input
              type="text"
              inputMode="decimal"
              id={'v' + i}
              maxLength={7}
              autoComplete="off"
              aria-label={`Points de ${j.n}`}
              value={value}
              onChange={(e) => set(i, e.target.value.trim().replace(',', '.').replace('−', '-'))}
            />
          </label>
        )
      })}
    </div>
  )
}
