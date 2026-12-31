import type { Lang } from '../../apps'

/** The rounds of the sample game, noted one by one; the highest total wins. */
export const ROUNDS = [[4, 7, 3], [6, 3, 9], [8, 5, 2], [7, 9, 12]]

/** Total at which a stack is at its tallest. */
export const TOP = 26

export const players = [
  { name: 'Ana', color: '#e0443e' },
  { name: 'Hugo', color: '#3d7fe0' },
  { name: 'Lina', color: '#f2b820' },
]

export const txt = {
  fr: { games: 'Jeux pris en charge', save: 'Noter une manche', again: 'Rejouer', round: (n: number) => `Manche ${n}`, wins: (name: string) => `${name} gagne !` },
  en: { games: 'Supported games', save: 'Note a round', again: 'Play again', round: (n: number) => `Round ${n}`, wins: (name: string) => `${name} wins!` },
} satisfies Record<Lang, unknown>

/** Games of the app: ids of board-scores/src/games/, each with its poster in public/scenes/cbl-scores/<id>.webp. */
export const GAMES = [
  { id: 'odin', name: 'Odin' },
  { id: 'seasalt', name: 'Sea Salt & Paper' },
  { id: 'flip7', name: 'Flip 7' },
  { id: 'sevenwonders', name: '7 Wonders' },
  { id: 'pilipili', name: 'Pili Pili' },
]
