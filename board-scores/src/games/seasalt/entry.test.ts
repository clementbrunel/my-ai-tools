import { expect, test } from 'vitest'
import { correctionOf, isStale } from '../../core/scoring'
import type { Entry, Game } from '../../core/types'
import { newEntry, type SeaSaltEntry, toRound } from './entry'

const game = {
  id: 'salt1',
  jeu: 'seasalt',
  options: ['pepper'],
  joueurs: [
    { n: 'Ana', c: 0 },
    { n: 'Bob', c: 1 },
  ],
  manches: [{ s: [9, 3], fin: 'stop', par: 0, c: [9, 3], ev: 'kraken' }],
} as unknown as Game

test('a correction is stale when a detail of the round changed, even with the same scores', () => {
  const entry = correctionOf(game, 0)
  expect(isStale(game, entry)).toBe(false)
  expect(isStale({ ...game, manches: [{ ...game.manches[0], ev: 'coffre' }] }, entry)).toBe(true)
  // Corrections started in the previous version only remember the scores
  const older = { ...entry, before: [9, 3] } as Entry
  expect(isStale(game, older)).toBe(false)
  expect(isStale({ ...game, manches: [{ ...game.manches[0], s: [8, 3] }] }, older)).toBe(true)
})

test('« keep the former card » is only saved when the question is asked', () => {
  const entry: SeaSaltEntry = {
    ...newEntry(2),
    ...{ id: 'salt1', m: null, j: 0, par: 0, ev: 'coffre', garde: true },
    v: [8, 5],
  }
  expect(toRound(entry, game).garde).toBe(true)
  // Bob takes the lead and holds no card: there is nothing to choose
  expect(toRound({ ...entry, v: [7, 20] }, game).garde).toBeUndefined()
})
