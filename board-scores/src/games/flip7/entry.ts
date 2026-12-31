import type { Entry, Game, Round } from '../../core/types'
import { BUST, FLIP_BONUS, handScore, isFlip7, toggleCard, type Variant } from './rules'

/** Saved while typing, like the fields of a round: never rename them. */
export interface Flip7Entry extends Entry {
  c: string[] // hand of each player, see rules.ts; empty when it is not noted
  p: number | null // merciless mode: player who loses the 15 points of a Flip 7, instead of its author scoring them
}

export const newEntry = (players: number) => ({ c: Array<string>(players).fill(''), p: null })

export function variantOf({ options }: Game): Variant {
  const vengeance = !!options?.includes('vengeance')
  return { vengeance, merciless: vengeance && !!options?.includes('sanspitie') }
}

type Hands = Pick<Flip7Entry, 'c' | 'p'>

/** Who made a Flip 7, or -1. */
export const flipperOf = ({ c }: Pick<Hands, 'c'>) => c.findIndex(isFlip7)

/** Who loses the 15 points of the Flip 7, or null when its author scores them. */
export function loserOf({ c, p }: Hands, { merciless }: Variant) {
  const flipper = flipperOf({ c })
  return merciless && flipper >= 0 && p !== flipper ? p : null
}

// The Flip 7 of one player can change the score of another. A score noted without its cards stays as it is.
function scoresOf(hands: Hands, v: Flip7Entry['v'], variant: Variant) {
  const loser = loserOf(hands, variant)
  return v.map((score, i) => {
    const hand = hands.c[i]
    return hand ? handScore(hand, variant, loser === null) - (loser === i ? FLIP_BONUS : 0) : score
  })
}

/** A tap on a card, or on the bust, of the selected player. Without any card left, the score is to be noted again. */
export function tapCard({ c, v, j, p }: Flip7Entry, card: string, g: Game) {
  const variant = variantOf(g),
    hands = { c: c.with(j, toggleCard(c[j], card, variant)), p }
  return { c: hands.c, v: scoresOf(hands, v.with(j, ''), variant) }
}

export const chooseLoser = ({ c, v }: Flip7Entry, p: number, g: Game) => ({ p, v: scoresOf({ c, p }, v, variantOf(g)) })

// Keeps the cards next to the scores, to correct the round later
export function toRound(e: Flip7Entry, g: Game): Round {
  const p = loserOf(e, variantOf(g))
  return { s: e.v.map(Number), c: e.c, ...(p !== null && { p }) }
}

// The cards of a round are optional: without them, a correction starts from its scores
export function fromRound({ s, c, p }: Round, g: Game): Partial<Flip7Entry> | null {
  if (!Array.isArray(c) || c.length !== s.length || !c.every((hand) => typeof hand === 'string')) return null
  // The first version noted a bust as an empty hand
  const hands: Hands = {
      c: c.map((hand, i) => hand || (s[i] === 0 ? BUST : '')),
      p: Number.isInteger(p) && g.joueurs[p as number] ? (p as number) : null,
    },
    scores = scoresOf(hands, Array(s.length).fill(''), variantOf(g))
  return scores.every((score, i) => score === s[i]) ? hands : null
}
