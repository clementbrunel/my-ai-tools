import type { EntryProps } from '../../core/types'
import { nextPlayer, PlayerChips } from '../../shared/PlayerChips'
import { type Flip7Entry, loserOf, tapCard, variantOf } from './entry'
import { FlipBonus } from './FlipBonus'
import { BUST, cardsOf, deckOf, FLIP_BONUS, handDetail, hasBusted, isFlip7, valueOf } from './rules'

const COLORS = ['#5b5566', '#8a6a00', '#a8481c', '#c02a4b', '#0d7a72', '#2b7a34', '#a1307f']

// Text, colour and spoken name of the cards that are not plain numbers
const SPECIAL: Record<string, [string, string, string]> = {
  '13b': ['13', '#2b7a34', 'Second 13'],
  x2: ['×2', '#b3261e', 'Multiplicateur ×2'],
  '/2': ['÷2', '#b3261e', 'Malus ÷2'],
}
function faceOf(card: string) {
  if (SPECIAL[card]) return SPECIAL[card]
  if (card.startsWith('+')) return [card, '#9a4a00', `Bonus ${card}`]
  if (card.startsWith('-')) return [card.replace('-', '−'), '#5a2a8a', `Malus ${card}`]
  return [card, COLORS[valueOf(card) % COLORS.length], `Carte ${card}`]
}

/** The cards in front of each player: the score follows from them. */
export function Hand({ game, entry, onChange }: EntryProps<Flip7Entry>) {
  const hand = entry.c[entry.j],
    score = entry.v[entry.j],
    held = cardsOf(hand),
    full = isFlip7(hand),
    busted = hasBusted(hand),
    variant = variantOf(game),
    loser = loserOf(entry, variant),
    { numbers, modifiers } = deckOf(variant)
  function bust() {
    const next = tapCard(entry, BUST, game)
    onChange({ ...next, j: busted ? entry.j : nextPlayer(next.v, entry.j) })
  }
  const card = (id: string) => {
    const [text, color, label] = faceOf(id)
    return (
      <button
        key={id}
        aria-label={label}
        aria-pressed={held.includes(id)}
        disabled={full && numbers.includes(id) && !held.includes(id)}
        style={{ '--k': color }}
        onClick={() => onChange(tapCard(entry, id, game))}
      >
        {text}
      </button>
    )
  }
  return (
    <>
      <PlayerChips game={game} entry={entry} onChange={onChange} />
      <div className="hand">
        {numbers.map(card)}
        <button className={variant.vengeance ? 'bust wide' : 'bust'} aria-pressed={busted} onClick={bust}>
          {variant.merciless ? 'Sauté' : <>Sauté, 0&nbsp;point</>}
        </button>
      </div>
      <div className="hand modifiers">{modifiers.map(card)}</div>
      <p className="hand-score" role="status">
        {hand && !(busted && score === 0) && (
          <>
            {full && <b>Flip 7 ! </b>}
            {handDetail(hand, variant, loser === null)}
            {loser === entry.j && ` − ${FLIP_BONUS}`} = <b>{score}</b>
          </>
        )}
      </p>
      <FlipBonus game={game} entry={entry} onChange={onChange} />
    </>
  )
}
