import type { Round } from '../../core/types'

// Sea Salt & Paper. cards: points of each player's cards, colours: cards of their most plentiful colour,
// caller: index of the player who ended the round. A tie is won by the caller.
export const betWon = (cards: number[], caller: number) => cards.every((c) => cards[caller] >= c)
export function seaSaltScores(ending: string, caller: number, cards: number[], colours: number[]): number[] {
  if (ending !== 'chance') return [...cards]
  const won = betWon(cards, caller)
  return cards.map((c, i) => (won ? (i === caller ? c + colours[i] : colours[i]) : i === caller ? colours[i] : c))
}
export const seaSaltTarget = (players: number) => ({ 2: 40, 3: 35 })[players] ?? 30
// Final tie: whoever scored the most in the last round wins (current publisher rulebook; the first printing named the
// player who ended that round). tied: indexes of the tied players. Several are returned when even that is a tie.
export const seaSaltTie = (tied: number[], lastRound: number[]) => {
  const best = Math.max(...tied.map((i) => lastRound[i]))
  return tied.filter((i) => lastRound[i] === best)
}

// Extra Pepper: an event card applies to everyone for one round, then goes to one player, for them alone.
// most: goes to the highest total (+ on the card), otherwise to the lowest one (−). The ids are saved in games.
interface EventCard {
  nom: string
  effet: string
  most?: boolean
}
export const EVENTS: Record<string, EventCard> = {
  bernard: { nom: 'Le bernard-l’ermite', effet: 'Une paire de crabes prend une carte dans chaque défausse.' },
  lune: { nom: 'Le poisson lune', effet: 'Une paire de poissons donne les deux premières cartes de la pioche.' },
  rodeo: {
    nom: 'Le rodéo aquatique',
    effet:
      'Deux nageurs échangent une carte avec la main d’un adversaire, deux requins volent une paire posée. Chacune de ces paires vaut 1 point.',
  },
  coquillages: { nom: 'La danse des coquillages', effet: 'Chaque coquillage vaut 2 points.' },
  kraken: { nom: 'Le kraken', effet: 'Chaque poulpe vaut 1 point.', most: true },
  tornade: {
    nom: 'La tornade',
    effet: 'Les sirènes ne rapportent rien, mais en poser quatre fait toujours gagner.',
    most: true,
  },
  sirenes: { nom: 'La danse des sirènes', effet: 'Trois sirènes suffisent pour gagner la partie.' },
  coffre: { nom: 'Le coffre au trésor', effet: 'Il faut 10 points au lieu de 7 pour finir la manche.', most: true },
  diodon: { nom: 'Le diodon', effet: 'Impossible de dire stop, il faut tenter la dernière chance.', most: true },
  ange: {
    nom: 'Le poisson ange',
    effet: 'En fin de tour, si les deux défausses montrent la même couleur, prenez une de ces deux cartes.',
  },
  dauphins: { nom: 'Les dauphins', effet: 'Défausser une carte collection fait piocher la première carte.' },
  corail: {
    nom: 'La barrière de corail',
    effet: 'Un coquillage posé face cachée protège des attaques, mais ne rapporte plus de points.',
  },
}
export const isEvent = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(EVENTS, id)

type Held = (string | null)[]

// Who gets the event of a round, once its scores are added to the totals. held: the card each player already has.
// Returns the new cards, to: index of the player who gets the event (null on a tie: it is discarded),
// other: the card that player already had; only one can be kept, keepOld says which.
export function awardEvent(held: Held, totals: number[], id: unknown, keepOld = false) {
  const extreme = (e: string) => (EVENTS[e].most ? Math.max(...totals) : Math.min(...totals))
  const next = held.map((e, i) => (e && totals[i] === extreme(e) ? e : null))
  if (!isEvent(id)) return { held: next, to: null, other: null }
  const eligible = totals.flatMap((t, i) => (t === extreme(id) ? [i] : []))
  if (eligible.length > 1) return { held: next, to: null, other: null }
  const to = eligible[0],
    other = next[to]
  if (!other || !keepOld) next[to] = id
  return { held: next, to, other }
}
// Cards held after these rounds. Round fields: s (scores), ev (event id), garde (the player kept their former card)
export function heldEvents(rounds: Round[], players: number): Held {
  const totals: number[] = Array(players).fill(0)
  let held: Held = Array(players).fill(null)
  for (const m of rounds) {
    m.s.forEach((x, i) => (totals[i] += x))
    held = awardEvent(held, totals, m.ev, !!m.garde).held
  }
  return held
}
