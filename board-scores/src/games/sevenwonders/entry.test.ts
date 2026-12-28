import { expect, test } from 'vitest'
import { correctionOf, entryFor, isComplete, status, toRound } from '../../core/scoring'
import type { Game } from '../../core/types'
import type { CountEntry } from '../../shared/final-count/lines'

const game = {
  id: 'wonders1',
  jeu: 'sevenwonders',
  cible: 0,
  sens: 'haut',
  premier: 0,
  joueurs: [
    { n: 'Ana', c: 0 },
    { n: 'Bob', c: 1 },
  ],
  manches: [],
} as unknown as Game

const typing = (lignes: CountEntry['lignes']) => {
  const e = entryFor(game, null) as CountEntry
  return { ...e, lignes: { ...e.lignes, ...lignes } }
}

test('an empty field counts for nothing, but nobody can be forgotten', () => {
  expect(isComplete(game, typing({ civil: [12, ''] }))).toBe(false)
  const e = typing({ civil: [12, ''], conflits: ['', '-6'], tresor: ['8', ''] })
  expect(isComplete(game, e)).toBe(true)
  expect(toRound(game, e).s).toEqual([14, -6])
})

test('only conflicts can be negative, and only digits are numbers', () => {
  expect(isComplete(game, typing({ civil: [-1, 3] }))).toBe(false)
  expect(isComplete(game, typing({ conflits: ['-', 3] }))).toBe(false)
  expect(isComplete(game, typing({ choix: ['1e9', 3] }))).toBe(false)
})

test('the count ends the game, coins break the tie, and it can be corrected', () => {
  const round = toRound(game, typing({ civil: [20, 19], tresor: [1, 5] }))
  const over = { ...game, manches: [round] }
  expect(status(over)).toMatchObject({ t: [20, 20], over: true, winners: ['Bob'], tieBroken: true })
  expect(toRound(over, correctionOf(over, 0))).toEqual(round)
})

test('a count saved without its details keeps its totals', () => {
  const over = { ...game, manches: [{ s: [20, 20] }] }
  expect(status(over).winners).toEqual(['Ana', 'Bob'])
  expect(isComplete(over, correctionOf(over, 0))).toBe(false)
})
