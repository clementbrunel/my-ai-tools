/* Flip 7. A hand is saved as text, its cards separated by spaces: « 5 12 +4 x2 ». */

/** Which deck is played: Flip 7, or Flip 7 Vengeance with its optional merciless mode. */
export interface Variant {
  vengeance: boolean
  merciless: boolean
}
export const CLASSIC: Variant = { vengeance: false, merciless: false }

export const BUST = 'bust'
const upTo = (max: number) => Array.from({ length: max + 1 }, (_, n) => String(n))
const LUCKY_13 = '13b' // the only number that can be held twice
const ALL_NUMBERS = [...upTo(13), LUCKY_13]
const BONUSES = ['+2', '+4', '+6', '+8', '+10', 'x2']
const PENALTIES = ['-2', '-4', '-6', '-8', '-10', '/2']
const CARDS = [BUST, ...ALL_NUMBERS, ...BONUSES, ...PENALTIES]
const FLIP = 7 // numbers that end the round
export const FLIP_BONUS = 15

export const deckOf = ({ vengeance }: Variant) =>
  vengeance ? { numbers: ALL_NUMBERS, modifiers: PENALTIES } : { numbers: upTo(12), modifiers: BONUSES }

export const cardsOf = (hand: string) => CARDS.filter((c) => hand.split(' ').includes(c))
const numbersOf = (hand: string) => cardsOf(hand).filter((c) => ALL_NUMBERS.includes(c))
const pointsOf = (hand: string, sign: string) =>
  cardsOf(hand)
    .filter((c) => c.startsWith(sign))
    .map((c) => +c.slice(1))
const add = (numbers: number[]) => numbers.reduce((a, n) => a + n, 0)
export const valueOf = (card: string) => parseInt(card)
export const isFlip7 = (hand: string) => numbersOf(hand).length === FLIP
export const hasBusted = (hand: string) => cardsOf(hand).includes(BUST)

/** Adds or removes a card, or the bust. A hand never holds more than seven numbers. */
export function toggleCard(hand: string, card: string, { merciless } = CLASSIC) {
  const cards = cardsOf(hand),
    isNumber = ALL_NUMBERS.includes(card)
  if (cards.includes(card)) return cards.filter((c) => c !== card).join(' ')
  if (isFlip7(hand) && isNumber) return hand
  // Without mercy, a busted player keeps the penalties
  const kept = cards.filter((c) =>
    card === BUST ? merciless && PENALTIES.includes(c) : c !== BUST || (merciless && !isNumber),
  )
  return cardsOf([...kept, card].join(' ')).join(' ')
}

const isZeroed = (hand: string, { vengeance }: Variant) => vengeance && numbersOf(hand).includes('0') && !isFlip7(hand)

/**
 * ×2 and ÷2 apply to the numbers only, before the other modifiers; the 15 points of a Flip 7 come last.
 * bonus: false when these 15 points are taken from someone else instead.
 */
export function handScore(hand: string, variant = CLASSIC, bonus = true) {
  if (isZeroed(hand, variant)) return 0
  const cards = cardsOf(hand),
    numbers = add(numbersOf(hand).map(valueOf)),
    multiplied = cards.includes('x2') ? numbers * 2 : cards.includes('/2') ? Math.floor(numbers / 2) : numbers,
    score = multiplied + add(pointsOf(hand, '+')) - add(pointsOf(hand, '-'))
  return (variant.merciless ? score : Math.max(0, score)) + (bonus && isFlip7(hand) ? FLIP_BONUS : 0)
}

/** How the score is made up: « (5 + 12) × 2 + 4 ». */
export function handDetail(hand: string, variant = CLASSIC, bonus = true) {
  if (isZeroed(hand, variant)) return 'Le Zéro sans Flip 7'
  const cards = cardsOf(hand),
    numbers = numbersOf(hand).map(valueOf),
    sum = numbers.join(' + ') || '0',
    factor = cards.includes('x2') ? '\u00a0×\u00a02' : cards.includes('/2') ? '\u00a0÷\u00a02' : ''
  return [
    factor && numbers.length > 1 ? `(${sum})${factor}` : sum + factor,
    ...pointsOf(hand, '+').map((n) => ` + ${n}`),
    ...pointsOf(hand, '-').map((n) => ` − ${n}`),
    ...(bonus && isFlip7(hand) ? [` + ${FLIP_BONUS}`] : []),
  ].join('')
}
