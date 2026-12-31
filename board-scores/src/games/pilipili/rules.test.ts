import { expect, test } from 'vitest'
import { status } from '../../core/scoring'
import type { Game } from '../../core/types'
import { pilisBefore } from './rules'

const game = (...rounds: number[][]): Game => ({
  id: 'p',
  jeu: 'pilipili',
  joueurs: ['Ana', 'Bob', 'Cléo'].map((n, c) => ({ n, c })),
  manches: rounds.map((s) => ({ s })),
  cible: 7,
  sens: 'bas',
  premier: 0,
  cree: 0,
  maj: 0,
})

test('the Pilis held before a round leave out that round and the next ones', () => {
  const g = game([2, 0, 1], [-1, 3, 0], [4, 1, 1])
  expect(pilisBefore(g)).toEqual([5, 4, 2])
  expect(pilisBefore(g, 1)).toEqual([2, 0, 1])
  expect(pilisBefore(g, 0)).toEqual([0, 0, 0])
})

test('the seventh Pili ends the game, and the fewest win, ties included', () => {
  expect(status(game([6, 1, 1])).over).toBe(false)
  expect(status(game([6, 1, 1], [1, 0, 0]))).toMatchObject({ over: true, winners: ['Bob', 'Cléo'] })
})
