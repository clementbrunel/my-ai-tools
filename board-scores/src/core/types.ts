import type { ComponentType } from 'react'

/* Saved data. The field names are French and must never be renamed: games already on the devices rely on them. */

export type Direction = 'haut' | 'bas' // highest or lowest total wins

export interface Player {
  n: string // name
  c: number // colour index
}

export interface Round {
  s: number[] // score of each player
  [detail: string]: unknown // optional details of one game, written by its GameDef.toRound
}

export interface Game {
  id: string
  jeu: string // key of GAMES, in src/games/index.ts
  titre?: string
  joueurs: Player[]
  manches: Round[]
  cible?: number | null // total that ends the game; 0: a single round; null: the players decide
  sens: Direction
  fini?: boolean // ended by hand
  premier: number // first starter
  gagnant?: number | null // player who won outright, whatever the totals
  cree: number
  maj: number
  options?: string[] // GameDef.options in play
}

/** The round being typed. Kept in localStorage, so a reload loses nothing. */
export interface Entry {
  id: string // game
  m: number | null // round being corrected, or null for a new one
  v: (string | number)[] // value typed for each player
  j: number // selected player
  before?: Round | number[] // the corrected round when the correction started; older versions kept its scores only
}

/** The « Nouvelle partie » form. */
export interface GameForm {
  jeu: string
  names: string[]
  cible: string | number
  sens: Direction
  titre: string
  options?: string[]
}

/* What a game provides: see src/games/ */

export interface EntryProps<E extends Entry = Entry> {
  game: Game
  entry: E
  onChange: (patch: Partial<E>) => void
}

export interface BreakdownProps {
  players: Player[]
  round: Round
}

/** An expansion or a variant, chosen for each game. */
export interface GameOption {
  id: string // saved in Game.options
  nom: string
  rules: string[]
  standalone?: boolean // its rules replace those of the game
  needs?: string // id of the option it goes with
}

export interface GameDef<E extends Entry = Entry> {
  nom: string
  tagline: string
  min: number
  max: number
  sens?: Direction // when the rules fix it
  turnOrder?: boolean // players sit in order and the starter changes every round
  rules?: string[]
  options?: GameOption[]
  configurable?: boolean // the players choose the name, who wins and the target

  // End of the game
  targets?: [number, string][] // choices offered by the default settings
  defaultTarget?: number
  targetFor?: (players: number) => number // when the rules fix it
  extendable?: boolean
  instantWin?: string // how an outright win (Game.gagnant) is told: « gagne avec … »
  playOnTie?: boolean // a tie at the top once the target is reached: the game goes on until it is broken
  tieBreak?: (tied: number[], lastRound: Round) => number[] // winners among the players tied at the end
  tieBrokenBy?: string // what tieBreak looks at: « départagée par … »

  // Drawings
  demo: number[] // totals shown on the home poster
  Backdrop: ComponentType
  Piece: ComponentType<{ color: string; index: number }>
  Pedestal?: ComponentType // under the piece
  Foreground?: ComponentType // in front of the pieces, behind the totals

  // Round entry. A game scored once, at the end, gets all of this from finalCount(), in src/shared/final-count/
  Breakdown?: ComponentType<BreakdownProps> // the game is a single final count, shown this way instead of rounds
  question?: string
  oneTap?: boolean // one tap notes a player, then the next one is selected: see Keypad
  Fields?: ComponentType<EntryProps<E>> // default: one number per player
  newEntry?: (players: number) => Omit<E, keyof Entry> // extra fields of the entry
  isComplete?: (entry: E, game: Game) => boolean // default: one number per player
  toRound?: (entry: E, game: Game) => Round // default: the numbers typed
  fromRound?: (round: Round, game: Game) => Partial<E> | null // to correct a round; null: start from its scores
  winnerOf?: (entry: E) => number | null // player who wins outright with this entry
  nextStarter?: (previous: Round, game: Game) => number | null // null: clockwise from the first starter
}
