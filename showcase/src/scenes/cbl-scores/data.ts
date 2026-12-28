import type { Lang } from '../../apps'

/** Total that ends the game; the lowest total wins (rules of Odin, see board-scores/src/games/odin/). */
export const TARGET = 15

/** The rounds of the sample game, noted one by one. */
export const ROUNDS = [[0, 5, 2], [3, 4, 0], [0, 3, 6], [2, 5, 0]]

export const players = [
  { name: 'Ana', color: '#e0443e', index: 0 },
  { name: 'Hugo', color: '#3d7fe0', index: 1 },
  { name: 'Lina', color: '#f2b820', index: 3 },
]

export const txt = {
  fr: { save: 'Noter une manche', again: 'Rejouer', round: (n: number) => `Manche ${n}`, wins: (name: string) => `${name} gagne !` },
  en: { save: 'Note a round', again: 'Play again', round: (n: number) => `Round ${n}`, wins: (name: string) => `${name} wins!` },
} satisfies Record<Lang, unknown>
