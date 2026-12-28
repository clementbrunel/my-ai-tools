import type { ComponentType } from 'react'
import type { L10n, Lang } from '../../apps'
import { Crane, Fjord, PaperSea, Sea, Viking } from './art'

export type GameId = 'odin' | 'seasalt'

export interface DemoGame {
  name: string
  /** Total that ends the game, for three players. */
  target: number
  lowWins: boolean
  /** On a final tie, the best last round wins (otherwise the victory is shared). */
  lastRoundBreaksTie: boolean
  /** Highest score of a round in the demo. */
  max: number
  goal: L10n
  question: L10n
  /** Rounds already noted when the demo opens. */
  start: number[][]
  /** Rounds suggested in turn, so that the button alone plays a believable game. */
  suggestions: number[][]
  Backdrop: ComponentType
  Piece: ComponentType<{ color: string; index: number }>
  Foreground?: ComponentType
}

// Rules, drawings and colours come from board-scores/src/games/<id>/
export const games: Record<GameId, DemoGame> = {
  odin: {
    name: 'Odin',
    target: 15,
    lowWins: true,
    lastRoundBreaksTie: false,
    max: 9,
    goal: { fr: 'Fin à 15 points, le plus petit total gagne', en: 'Ends at 15 points, lowest total wins' },
    question: { fr: 'Cartes restantes en main', en: 'Cards left in hand' },
    start: [[0, 5, 2]],
    suggestions: [[3, 4, 0], [0, 3, 6], [2, 5, 0]],
    Backdrop: Fjord,
    Piece: Viking,
    Foreground: Sea,
  },
  seasalt: {
    name: 'Sea Salt & Paper',
    target: 35,
    lowWins: false,
    lastRoundBreaksTie: true,
    max: 40,
    goal: { fr: 'Fin à 35 points, le plus grand total gagne', en: 'Ends at 35 points, highest total wins' },
    question: { fr: 'Points de la manche', en: 'Points this round' },
    start: [[7, 11, 4]],
    suggestions: [[9, 5, 12], [6, 10, 8], [14, 7, 9]],
    Backdrop: PaperSea,
    Piece: Crane,
  },
}

export const players = [
  { name: 'Ana', color: '#e0443e', index: 0 },
  { name: 'Hugo', color: '#3d7fe0', index: 1 },
  { name: 'Lina', color: '#f2b820', index: 3 },
]

export const txt = {
  fr: {
    games: 'Choisir un jeu', save: 'Noter la manche', again: 'Rejouer', round: (n: number) => `Manche ${n}`,
    less: (name: string) => `Un point de moins pour ${name}`, more: (name: string) => `Un point de plus pour ${name}`,
    wins: (names: string[]) => (names.length > 1 ? `Égalité : ${names.join(' et ')}` : `${names[0]} gagne !`),
  },
  en: {
    games: 'Choose a game', save: 'Save the round', again: 'Play again', round: (n: number) => `Round ${n}`,
    less: (name: string) => `One point less for ${name}`, more: (name: string) => `One point more for ${name}`,
    wins: (names: string[]) => (names.length > 1 ? `Tie: ${names.join(' and ')}` : `${names[0]} wins!`),
  },
} satisfies Record<Lang, unknown>
