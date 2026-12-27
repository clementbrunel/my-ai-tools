import { isCount } from '../../core/numbers'
import type { Entry, Game, Round } from '../../core/types'
import { awardEvent, betWon, EVENTS, heldEvents, isEvent, seaSaltScores } from './rules'

/** Saved while typing, like the fields of a round: never rename them. */
export interface SeaSaltEntry extends Entry {
  fin: 'stop' | 'chance' | 'sirenes' // how the round ended
  par: number | null // who ended it
  b: (string | number)[] // colour bonuses
  ev: string // Extra Pepper: event card of the round
  garde: boolean // Extra Pepper: its future owner prefers the card they already have
}

export const hasPepper = (g: Game) => !!g.options?.includes('pepper')

export const newEntry = (players: number) => ({
  fin: 'stop' as const,
  par: null,
  b: Array(players).fill(''),
  ev: '',
  garde: false,
})

export function isComplete(e: SeaSaltEntry) {
  if (!Number.isInteger(e.par)) return false
  return e.fin === 'sirenes' || (e.v.every(isCount) && (e.fin === 'stop' || e.b.every(isCount)))
}

const scoresOf = (e: SeaSaltEntry) => seaSaltScores(e.fin, e.par!, e.v.map(Number), e.b.map(Number))

// Keeps what was typed next to the scores, to correct the round later
export function toRound(e: SeaSaltEntry, g: Game): Round {
  const m: Round = { s: scoresOf(e), fin: e.fin, par: e.par, c: e.v.map(Number) }
  if (e.fin === 'chance') m.b = e.b.map(Number)
  if (hasPepper(g) && e.ev) {
    m.ev = e.ev
    // The choice may have been made before the scores were changed
    if (e.garde && award(g, e, m.s)?.other) m.garde = true
  }
  return m
}

// The details of a round are optional: without them, a correction starts from its scores
export function fromRound(m: Round, g: Game): Partial<SeaSaltEntry> {
  const { fin, par, c, b } = m as Partial<{ fin: SeaSaltEntry['fin']; par: number; c: number[]; b: number[] }>,
    n = g.joueurs.length,
    isList = (a?: number[]) => Array.isArray(a) && a.length === n && a.every(Number.isFinite)
  const event = hasPepper(g) ? { ev: isEvent(m.ev) ? m.ev : '', garde: !!m.garde } : {}
  const valid =
    (fin === 'stop' || (fin === 'chance' && isList(b))) && Number.isInteger(par) && !!g.joueurs[par!] && isList(c)
  return valid ? { fin, par, v: c, ...(b && { b }), ...event } : event
}

/** What the round will score, shown while typing. */
export function preview(g: Game, e: SeaSaltEntry): { scores: number[] | null; note: string } {
  if (e.fin === 'sirenes' || !isComplete(e)) return { scores: null, note: '' }
  const scores = scoresOf(e),
    caller = e.par!,
    name = g.joueurs[caller].n,
    cards = e.v.map(Number)
  if (e.fin === 'chance')
    return { scores, note: betWon(cards, caller) ? `Pari gagné pour ${name}.` : `Pari perdu pour ${name}.` }
  const rules = hasPepper(g) ? [e.ev, eventsHeld(g, e)[caller]] : [],
    min = rules.includes('coffre') ? 10 : 7
  let note = ''
  if (rules.includes('diodon'))
    note = `Avec le diodon, ${name} ne peut pas dire stop, seulement tenter la dernière chance.`
  else if (cards[caller] < min)
    note = `Il faut au moins ${min} points pour dire stop, et ${name} en a ${cards[caller]}.`
  return { scores, note }
}

// Rounds played before the one being noted or corrected
const roundsBefore = (g: Game, e: Entry) => (e.m === null ? g.manches : g.manches.slice(0, e.m))

/** Extra Pepper: the event card of each player when the round starts. */
export const eventsHeld = (g: Game, e: Entry) => heldEvents(roundsBefore(g, e), g.joueurs.length)

/** Extra Pepper: who gets the event card of this round. Null while it is not known. */
export function award(g: Game, e: SeaSaltEntry, scores: number[] | null) {
  if (!scores || !Object.hasOwn(EVENTS, e.ev)) return null
  const totals = scores.map((x, i) => roundsBefore(g, e).reduce((a, m) => a + m.s[i], x))
  return awardEvent(eventsHeld(g, e), totals, e.ev)
}
