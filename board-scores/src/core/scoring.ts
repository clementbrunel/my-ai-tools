import { GAMES } from '../games'
import { same } from './merge'
import { isNumber } from './numbers'
import type { Entry, Game, Player, Round } from './types'

// Rounded: decimal scores must not add up to 0.30000000000000004
export const totals = (g: Game) =>
  g.joueurs.map((_, i) => Math.round(g.manches.reduce((a, m) => a + (+m.s[i] || 0), 0) * 1e6) / 1e6)

export function status(g: Game) {
  const t = totals(g),
    n = g.manches.length,
    best = g.sens === 'bas' ? Math.min(...t) : Math.max(...t)
  if (g.gagnant != null)
    return { t, n, best, over: true, playOff: false, winners: [g.joueurs[g.gagnant].n], tieBroken: false }
  const cible = g.cible,
    { tieBreak, playOnTie } = GAMES[g.jeu],
    first = n ? t.flatMap((x, i) => (x === best ? [i] : [])) : [],
    reached = n > 0 && cible != null && cible > 0 && t.some((x) => x >= cible),
    playOff = reached && !g.fini && !!playOnTie && first.length > 1
  const over = n > 0 && (!!g.fini || cible === 0 || (reached && !playOff)),
    winners = over && first.length > 1 && tieBreak ? tieBreak(first, g.manches[n - 1]) : first
  return {
    t,
    n,
    best,
    over,
    playOff,
    winners: winners.map((i) => g.joueurs[i].n),
    tieBroken: winners.length < first.length,
  }
}

export function starterOf(g: Game, round: number): Player {
  const previous = g.manches[round - 1],
    forced = previous && GAMES[g.jeu].nextStarter?.(previous, g)
  return g.joueurs[(forced ?? g.premier + round) % g.joueurs.length]
}

/* ---------- Round being typed ---------- */
const newEntry = (g: Game): Entry => ({
  id: g.id,
  m: null,
  v: Array(g.joueurs.length).fill(''),
  j: 0,
  ...GAMES[g.jeu].newEntry?.(g.joueurs.length),
})

export const isComplete = (g: Game, e: Entry) => GAMES[g.jeu].isComplete?.(e, g) ?? e.v.every(isNumber)

/** The round being corrected was changed or deleted meanwhile, on another tab or device. */
export function isStale(g: Game, e: Entry) {
  if (e.m === null) return false
  const now = g.manches[e.m]
  return !same(Array.isArray(e.before) ? now?.s : now, e.before)
}

/** The saved entry when it still fits the game, or an empty one. Fields missing from older versions are filled in. */
export function entryFor(g: Game, saved: Entry | null): Entry {
  const usable = saved?.id === g.id && Array.isArray(saved.v) && saved.v.length === g.joueurs.length
  return usable && !isStale(g, saved) ? { ...newEntry(g), ...saved } : newEntry(g)
}

// Keeps what is typed, with the values of a blank entry for an added player and without those of a removed one
function fit(typed: unknown, blank: unknown): unknown {
  if (Array.isArray(blank)) return blank.map((x, i) => (typed as unknown[])[i] ?? x)
  if (blank && typeof blank === 'object')
    return Object.fromEntries(Object.entries(blank).map(([k, x]) => [k, fit((typed as typeof blank)[k as never], x)]))
  return typed
}

/** The first round being typed, once a last player has joined the game. */
export function withNewPlayer(g: Game, e: Entry): Entry {
  const grown = fit(e, newEntry(g)) as Entry
  // The next tap on a key must not replace a score already typed
  return GAMES[g.jeu].oneTap && e.v[e.j] !== '' ? { ...grown, j: g.joueurs.length - 1 } : grown
}

/** The same round once this player is removed again. before: the entry when they joined. */
export function withoutLastPlayer(g: Game, e: Entry, before: Entry): Entry {
  const blank = newEntry(g),
    removed = g.joueurs.length
  // A field that starts at null holds a player: when it is the removed one, the scores typed since may depend on them
  if (Object.entries(blank).some(([k, x]) => x === null && e[k as keyof Entry] === removed)) return before
  return { ...(fit(e, blank) as Entry), j: e.j < removed ? e.j : before.j }
}

export const canAddPlayer = (g: Game) =>
  !g.manches.length && !status(g).over && g.joueurs.length < GAMES[g.jeu].max

export function correctionOf(g: Game, index: number): Entry {
  const m = g.manches[index]
  return {
    ...newEntry(g),
    m: index,
    v: [...m.s],
    before: structuredClone(m),
    ...GAMES[g.jeu].fromRound?.(structuredClone(m), g),
  }
}

export const toRound = (g: Game, e: Entry): Round => GAMES[g.jeu].toRound?.(e, g) ?? { s: e.v.map(Number) }
