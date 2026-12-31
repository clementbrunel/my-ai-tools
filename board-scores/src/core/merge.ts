// Reconciles two versions of a game edited on two devices. No DOM, no storage.
import type { Game, Player } from './types'

// Fields in the same order: the online database sorts them
const sorted = (_: string, x: unknown) =>
  x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
    : x
export const same = (a: unknown, b: unknown) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted)
const startsWith = (long: unknown[], short: unknown[]) =>
  long.length >= short.length && same(long.slice(0, short.length), short)
const copyField = <K extends keyof Game>(to: Game, from: Game, f: K) => void (to[f] = from[f])
const FIELDS = ['titre', 'cible', 'fini', 'premier', 'gagnant', 'joueurs'] as const

// Renames and an added player are combined. Null when each side added someone different.
function mergePlayers(l: Player[], r: Player[], b: Player[]): Player[] | null {
  const added = [l, r].map((players) => players.slice(b.length)).filter((players) => players.length)
  if (added.length > 1 && !same(added[0], added[1])) return null
  const kept = b.slice(0, Math.min(l.length, r.length))
  return [...kept.map((player, i) => (same(r[i], player) ? l[i] : r[i])), ...(added[0] ?? [])]
}

// base is the last version both sides knew, if any. Returns the merged game, and conflict: true when both sides
// changed the rounds or the players in ways that cannot be combined: the remote ones are kept,
// the caller saves the local game apart.
export function mergeGame(local: Game, remote: Game, base?: Game): { game: Game; conflict: boolean } {
  const latest = local.maj > remote.maj ? local : remote
  const game: Game = { ...remote, maj: Math.max(local.maj, remote.maj) + 1 }
  for (const f of FIELDS) {
    if (!base) copyField(game, latest, f)
    else if (same(remote[f], base[f])) copyField(game, local, f)
  }
  const players = base ? mergePlayers(local.joueurs, remote.joueurs, base.joueurs) : game.joueurs
  if (players) game.joueurs = players
  const l = local.manches,
    r = remote.manches,
    b = base?.manches
  let conflict = false
  if (b && same(r, b)) game.manches = l
  else if (same(l, r) || (b && same(l, b))) game.manches = r
  else if (!b || (startsWith(l, b) && startsWith(r, b))) {
    // Only additions: keep the longest when it contains the other
    if (startsWith(l, r)) game.manches = l
    else conflict = !startsWith(r, l)
  } else conflict = true
  // A player added on one side, a round or a winner noted without them on the other: these cannot be combined either
  const { joueurs, manches, gagnant } = game
  if (
    !players ||
    (local.joueurs.length !== remote.joueurs.length &&
      (manches.some((m) => m.s.length !== joueurs.length) || (gagnant != null && !joueurs[gagnant])))
  )
    return { game: { ...structuredClone(remote), maj: game.maj }, conflict: true }
  // JSON drops undefined fields, which the online database refuses
  return { game: JSON.parse(JSON.stringify(game)), conflict }
}
