import type { EntryProps } from '../core/types'
import { Dot } from './ui'

interface PlayerChipsProps extends EntryProps {
  scores?: (string | number)[] // default: the numbers typed
}

/** The players with their score of the round; a tap selects the one to fill in. */
export const PlayerChips = ({ game, entry, onChange, scores = entry.v }: PlayerChipsProps) => (
  <div className="who">
    {game.joueurs.map((j, i) => (
      <button key={i} className="chip" aria-pressed={entry.j === i} onClick={() => onChange({ j: i })}>
        <Dot c={j.c} />
        <span>{j.n}</span>
        <b>{scores[i] === '' ? '–' : scores[i]}</b>
      </button>
    ))}
  </div>
)

/** After this player, the next one without a score, or the same player when there is none. */
export function nextPlayer(v: EntryProps['entry']['v'], from: number) {
  const others = v.map((_, d) => (from + d + 1) % v.length)
  return others.find((i) => v[i] === '') ?? from
}
