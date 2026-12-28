import type { EntryProps } from '../../core/types'
import { nextPlayer, PlayerChips } from '../../shared/PlayerChips'
import { type Flip7Entry, hasBusted, tapCard } from './entry'
import { cardsOf, handDetail, isFlip7, MODIFIERS, NUMBERS } from './rules'

const COLORS = ['#5b5566', '#8a6a00', '#a8481c', '#c02a4b', '#0d7a72', '#2b7a34', '#a1307f']
const colorOf = (card: string) => (card === 'x2' ? '#b3261e' : card.startsWith('+') ? '#9a4a00' : COLORS[+card % 7])

/** The cards in front of each player: the score follows from them. */
export function Hand({ game, entry, onChange }: EntryProps<Flip7Entry>) {
  const hand = entry.c[entry.j],
    held = cardsOf(hand),
    full = isFlip7(hand),
    busted = hasBusted(entry)
  function bust() {
    const v = entry.v.with(entry.j, busted ? '' : 0)
    onChange({ v, c: entry.c.with(entry.j, ''), j: busted ? entry.j : nextPlayer(v, entry.j) })
  }
  const card = (id: string, label: string) => (
    <button
      key={id}
      aria-label={label}
      aria-pressed={held.includes(id)}
      disabled={full && NUMBERS.includes(id) && !held.includes(id)}
      style={{ '--k': colorOf(id) }}
      onClick={() => onChange(tapCard(entry, id))}
    >
      {id.replace('x', '×')}
    </button>
  )
  return (
    <>
      <PlayerChips game={game} entry={entry} onChange={onChange} />
      <div className="hand">
        {NUMBERS.map((n) => card(n, `Carte ${n}`))}
        <button className="bust" aria-pressed={busted} onClick={bust}>
          Sauté, 0&nbsp;point
        </button>
      </div>
      <div className="hand modifiers">
        {MODIFIERS.map((m) => card(m, m === 'x2' ? 'Multiplicateur ×2' : `Bonus ${m}`))}
      </div>
      <p className="hand-score" role="status">
        {hand && (
          <>
            {full && <b>Flip 7 ! </b>}
            {handDetail(hand)} = <b>{entry.v[entry.j]}</b>
          </>
        )}
      </p>
    </>
  )
}
