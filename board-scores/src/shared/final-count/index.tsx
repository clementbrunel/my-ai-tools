import type { GameDef } from '../../core/types'
import { Breakdown } from './Breakdown'
import { CountFields } from './CountFields'
import { type Category, type CountEntry, fromRound, isComplete, newEntry, toRound } from './lines'

/** For a game scored once, at the end, category by category. To spread in its GameDef. */
export const finalCount = (categories: Category[]) =>
  ({
    targetFor: () => 0,
    Fields: (props) => <CountFields {...props} categories={categories} />,
    Breakdown: (props) => <Breakdown {...props} categories={categories} />,
    newEntry: (players) => newEntry(categories, players),
    isComplete: (entry) => isComplete(categories, entry),
    toRound: (entry) => toRound(categories, entry),
    fromRound: (round, game) => fromRound(categories, round, game),
  }) satisfies Partial<GameDef<CountEntry>>
