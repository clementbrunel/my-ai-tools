// Scoring rules that need more than an addition. No DOM: tested with node.

// Sea Salt & Paper. cards: points of each player's cards, colours: cards of their most plentiful colour,
// caller: index of the player who ended the round. A tie is won by the caller.
export const betWon = (cards, caller) => cards.every((c) => cards[caller] >= c)
export function seaSaltScores(ending, caller, cards, colours) {
  if (ending !== 'chance') return [...cards]
  const won = betWon(cards, caller)
  return cards.map((c, i) => (won ? (i === caller ? c + colours[i] : colours[i]) : i === caller ? colours[i] : c))
}
export const seaSaltTarget = (players) => ({ 2: 40, 3: 35, 4: 30 })[players]
