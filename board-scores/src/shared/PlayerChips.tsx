import type { Player } from '../core/types'
import { Dot } from './ui'

interface PlayerChipsProps {
  players: Player[]
  selected: number
  values: (string | number | null)[] // null or empty: nothing typed yet
  onSelect: (player: number) => void
}

/** Whose score is being typed, with what is noted for everyone. */
export const PlayerChips = ({ players, selected, values, onSelect }: PlayerChipsProps) => (
  <div className="who">
    {players.map((j, i) => (
      <button key={i} className="chip" aria-pressed={selected === i} onClick={() => onSelect(i)}>
        <Dot c={j.c} />
        <span>{j.n}</span>
        <b>{values[i] === '' || values[i] === null ? '–' : values[i]}</b>
      </button>
    ))}
  </div>
)
