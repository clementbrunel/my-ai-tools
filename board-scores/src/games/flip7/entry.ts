import type { Entry, Game, Round } from '../../core/types'
import { cardsOf, handScore, toggleCard } from './rules'

/** Saved while typing, like the fields of a round: never rename them. */
export interface Flip7Entry extends Entry {
  c: string[] // hand of each player, see rules.ts; empty when they busted
}

export const newEntry = (players: number) => ({ c: Array<string>(players).fill('') })

/** A tap on a card of the selected player. Without any card left, the score is to be noted again. */
export function tapCard({ c, v, j }: Flip7Entry, card: string): Partial<Flip7Entry> {
  const hand = toggleCard(c[j], card)
  return { c: c.with(j, hand), v: v.with(j, hand && handScore(hand)) }
}

export const hasBusted = ({ c, v, j }: Flip7Entry) => v[j] === 0 && !c[j]

// Keeps the cards next to the scores, to correct the round later
export const toRound = (e: Flip7Entry): Round => ({ s: e.v.map(Number), c: e.c })

// The cards of a round are optional: without them, a correction starts from its scores
export function fromRound({ s, c }: Round, g: Game): Partial<Flip7Entry> | null {
  if (!Array.isArray(c) || c.length !== g.joueurs.length) return null
  const valid = c.every(
    (hand, i) => typeof hand === 'string' && (cardsOf(hand).length ? handScore(hand) === s[i] : !hand),
  )
  return valid ? { c } : null
}
