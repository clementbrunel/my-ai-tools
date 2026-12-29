/* Flip 7. A hand is saved as text, its cards separated by spaces: « 5 12 +4 x2 ». */

export const NUMBERS = Array.from({ length: 13 }, (_, n) => String(n))
export const MODIFIERS = ['+2', '+4', '+6', '+8', '+10', 'x2']
const CARDS = [...NUMBERS, ...MODIFIERS]
const FLIP = 7 // different numbers that end the round
const FLIP_BONUS = 15

export const cardsOf = (hand: string) => CARDS.filter((c) => hand.split(' ').includes(c))
const numbersOf = (hand: string) => cardsOf(hand).filter((c) => NUMBERS.includes(c))
export const isFlip7 = (hand: string) => numbersOf(hand).length === FLIP

/** Adds or removes a card. A hand never holds more than seven numbers. */
export function toggleCard(hand: string, card: string) {
  const cards = cardsOf(hand)
  if (cards.includes(card)) return cards.filter((c) => c !== card).join(' ')
  if (isFlip7(hand) && NUMBERS.includes(card)) return hand
  return cardsOf([...cards, card].join(' ')).join(' ')
}

/** ×2 doubles the numbers only; the bonuses and the 15 points of a Flip 7 come after. */
export function handScore(hand: string) {
  const cards = cardsOf(hand),
    numbers = numbersOf(hand).reduce((a, c) => a + +c, 0),
    bonus = cards.filter((c) => c.startsWith('+')).reduce((a, c) => a + +c, 0)
  return numbers * (cards.includes('x2') ? 2 : 1) + bonus + (isFlip7(hand) ? FLIP_BONUS : 0)
}

/** How the score is made up: « (5 + 12) × 2 + 4 ». */
export function handDetail(hand: string) {
  const cards = cardsOf(hand),
    numbers = numbersOf(hand),
    doubled = cards.includes('x2'),
    sum = numbers.join(' + ') || '0'
  return [
    doubled ? `${numbers.length > 1 ? `(${sum})` : sum}\u00a0×\u00a02` : sum,
    ...cards.filter((c) => c.startsWith('+')).map((c) => c.slice(1)),
    ...(isFlip7(hand) ? [FLIP_BONUS] : []),
  ].join(' + ')
}
