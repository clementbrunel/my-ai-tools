import { isNumber } from '../../core/numbers'
import type { Entry, Game, Round } from '../../core/types'

/** A number to type. The id is saved in the games: never rename it. */
export interface CountField {
  id: string
  label: string // read out before the name of the player
  symbol?: string // short name shown above the field, when a category has several
  signed?: boolean // may be negative
}

/** One line of a final count. */
export interface Category {
  nom: string
  color: string
  hint?: string
  fields: CountField[]
  points?: (values: number[]) => number // default: the sum of the fields
}

/** Values of every field, for each player. */
type Lines<T> = Record<string, T[]>

/** Saved while typing, like the « lignes » of a round: never rename it. */
export interface CountEntry extends Entry {
  lignes: Lines<string | number>
}

export const typed = (e: CountEntry, field: string, player: number) => e.lignes[field]?.[player] ?? ''

const fieldsOf = (categories: Category[]) => categories.flatMap((c) => c.fields)
const isValid = (x: string | number, signed?: boolean) =>
  x === '' || (isNumber(x) && Number.isInteger(+x) && (signed || +x >= 0))

/** Points of a category. A field left empty, or not valid yet, counts for nothing. */
export function categoryPoints({ fields, points }: Category, value: (field: string) => string | number) {
  const values = fields.map((f) => (isValid(value(f.id), f.signed) ? Number(value(f.id)) : 0))
  return points ? points(values) : values.reduce((a, b) => a + b, 0)
}

/** Total of a player, or null when nothing is typed for them yet. */
export function playerTotal(categories: Category[], e: CountEntry, player: number) {
  const value = (id: string) => typed(e, id, player)
  if (fieldsOf(categories).every((f) => value(f.id) === '')) return null
  return categories.reduce((sum, c) => sum + categoryPoints(c, value), 0)
}

export const newEntry = (categories: Category[], players: number) => ({
  lignes: Object.fromEntries(fieldsOf(categories).map((f) => [f.id, Array(players).fill('')])),
})

/** Something is typed for everyone, and nothing is wrong. */
export const isComplete = (categories: Category[], e: CountEntry) =>
  e.v.every(
    (_, i) =>
      playerTotal(categories, e, i) !== null &&
      fieldsOf(categories).every((f) => isValid(typed(e, f.id, i), f.signed)),
  )

export const toRound = (categories: Category[], e: CountEntry): Round => ({
  s: e.v.map((_, i) => playerTotal(categories, e, i) ?? 0),
  lignes: Object.fromEntries(fieldsOf(categories).map((f) => [f.id, e.v.map((_, i) => Number(typed(e, f.id, i)))])),
})

/** The numbers behind a count. Null when they are missing or damaged: only its totals are known then. */
export function linesOf(round: Round): Lines<number> | null {
  const lines = round.lignes as Lines<number> | undefined
  const valid =
    !!lines &&
    typeof lines === 'object' &&
    Object.values(lines).every((a) => Array.isArray(a) && a.length === round.s.length && a.every(Number.isFinite))
  return valid ? lines : null
}

export function fromRound(categories: Category[], round: Round, g: Game): Partial<CountEntry> | null {
  const lines = linesOf(round)
  return lines && { lignes: { ...newEntry(categories, g.joueurs.length).lignes, ...lines } }
}
