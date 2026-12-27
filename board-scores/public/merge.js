// Reconciles two versions of a game edited on two devices. No DOM, no storage: tested with node.
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const startsWith = (long, short) => long.length >= short.length && same(long.slice(0, short.length), short)
const FIELDS = ['titre', 'cible', 'fini', 'premier', 'gagnant', 'joueurs']

// base is the last version both sides knew, if any. Returns the merged game, and conflict: true when both sides
// changed the rounds in ways that cannot be combined: the remote rounds are kept, the caller saves the local ones apart.
export function mergeGame(local, remote, base) {
  const latest = local.maj > remote.maj ? local : remote
  const game = { ...remote, maj: Math.max(local.maj, remote.maj) + 1 }
  for (const f of FIELDS) {
    if (!base) game[f] = latest[f]
    else if (same(remote[f], base[f])) game[f] = local[f]
  }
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
  // JSON drops undefined fields, which the online database refuses
  return { game: JSON.parse(JSON.stringify(game)), conflict }
}
