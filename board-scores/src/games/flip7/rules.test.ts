import { expect, test } from 'vitest'
import { correctionOf, status } from '../../core/scoring'
import type { Game } from '../../core/types'
import { type Flip7Entry, hasBusted, newEntry, tapCard, toRound } from './entry'
import { handDetail, handScore, toggleCard } from './rules'

const seven = '0 1 2 3 4 5 6'
const game = {
  id: 'flip1',
  jeu: 'flip7',
  cible: 200,
  sens: 'haut',
  joueurs: [
    { n: 'Ana', c: 0 },
    { n: 'Bob', c: 1 },
  ],
  manches: [{ s: [38, 0], c: ['5 12 +4 x2', ''] }],
} as unknown as Game
const after = (...scores: number[][]) => status({ ...game, manches: scores.map((s) => ({ s })) })

test('×2 doubles the numbers, not the bonuses', () => {
  expect(handScore('5 12 +4 x2')).toBe(38)
  expect(handDetail('5 12 +4 x2')).toBe('(5 + 12)\u00a0×\u00a02 + 4')
  expect(handScore('+10 x2')).toBe(10)
})
test('a Flip 7 adds 15 points, never doubled', () => {
  expect(handScore(seven)).toBe(36)
  expect(handScore(seven + ' x2')).toBe(57)
})
test('no eighth number, but a bonus can still be added', () => {
  expect(toggleCard(seven, '9')).toBe(seven)
  expect(toggleCard(seven, '+2')).toBe(seven + ' +2')
  expect(toggleCard(seven, '0')).toBe('1 2 3 4 5 6')
})
test('a player without cards has no score yet, one who holds only the 0 has', () => {
  const entry: Flip7Entry = { id: 'flip1', m: null, j: 0, v: ['', ''], ...newEntry(2) }
  const zero = { ...entry, ...tapCard(entry, '0') }
  expect(zero.v).toEqual([0, ''])
  expect(hasBusted(zero)).toBe(false)
  expect(tapCard(zero, '0').v).toEqual(['', ''])
})
test('a correction finds the cards again, unless they do not match the scores', () => {
  const entry = correctionOf(game, 0) as Flip7Entry
  expect(toRound(entry)).toEqual(game.manches[0])
  const edited = { ...game, manches: [{ ...game.manches[0], s: [40, 0] }] }
  expect(correctionOf(edited, 0)).toMatchObject({ v: [40, 0], c: ['', ''] })
})
test('a tie at 200 or more goes on until it is broken, or until the players stop', () => {
  expect(after([210, 210])).toMatchObject({ over: false, playOff: true })
  expect(after([210, 205])).toMatchObject({ over: true, winners: ['Ana'] })
  expect(after([210, 210], [0, 12])).toMatchObject({ over: true, winners: ['Bob'] })
  expect(status({ ...game, fini: true, manches: [{ s: [210, 210] }] })).toMatchObject({ over: true, playOff: false })
})
