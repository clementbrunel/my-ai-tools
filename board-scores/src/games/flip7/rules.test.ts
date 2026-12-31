import { expect, test } from 'vitest'
import { correctionOf, status } from '../../core/scoring'
import type { Game } from '../../core/types'
import { chooseLoser, type Flip7Entry, newEntry, tapCard, toRound } from './entry'
import { BUST, handDetail, handScore, hasBusted, toggleCard } from './rules'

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
  const zero = { ...entry, ...tapCard(entry, '0', game) }
  expect(zero.v).toEqual([0, ''])
  expect(hasBusted(zero.c[0])).toBe(false)
  expect(tapCard(zero, '0', game).v).toEqual(['', ''])
})
test('a correction finds the cards again, unless they do not match the scores', () => {
  const entry = correctionOf(game, 0) as Flip7Entry
  // An empty hand was the bust of the first version
  expect(toRound(entry, game)).toEqual({ s: [38, 0], c: ['5 12 +4 x2', BUST] })
  const edited = { ...game, manches: [{ ...game.manches[0], s: [40, 0] }] }
  expect(correctionOf(edited, 0)).toMatchObject({ v: [40, 0], c: ['', ''] })
})
test('a tie at 200 or more goes on until it is broken, or until the players stop', () => {
  expect(after([210, 210])).toMatchObject({ over: false, playOff: true })
  expect(after([210, 205])).toMatchObject({ over: true, winners: ['Ana'] })
  expect(after([210, 210], [0, 12])).toMatchObject({ over: true, winners: ['Bob'] })
  expect(status({ ...game, fini: true, manches: [{ s: [210, 210] }] })).toMatchObject({ over: true, playOff: false })
})

/* Soif de vengeance */
const vengeance = { vengeance: true, merciless: false },
  merciless = { vengeance: true, merciless: true }

test('÷2 halves what is left after the penalties, rounded down, before the 15 points', () => {
  // 48, 44, 22, then 37
  expect(handScore('3 4 5 6 8 9 13 /2 -4', vengeance)).toBe(37)
  expect(handScore('2 11 /2 -4', vengeance)).toBe(4)
  expect(handDetail('2 11 /2 -4', vengeance)).toBe('(2 + 11 − 4)\u00a0÷\u00a02')
  expect(handDetail('12 /2', vengeance)).toBe('12\u00a0÷\u00a02')
})
test('penalties stop at 0, except without mercy', () => {
  expect(handScore('3 -10', vengeance)).toBe(0)
  expect(handScore('3 -10', merciless)).toBe(-7)
  expect(handScore('bust -4', merciless)).toBe(-4)
})
test('the Zero cancels everything but a Flip 7', () => {
  expect(handScore('0 12 13', vengeance)).toBe(0)
  expect(handScore('0 1 2 3 4 5 6', vengeance)).toBe(36)
})
test('a second 13 counts, for the points and for the Flip 7', () => {
  expect(handScore('13 13b', vengeance)).toBe(26)
  expect(handScore('1 2 3 4 5 13 13b', vengeance)).toBe(56)
})
test('only a merciless game leaves the penalties to a busted player', () => {
  expect(toggleCard('5 -4', BUST, vengeance)).toBe(BUST)
  expect(toggleCard('5 -4', BUST, merciless)).toBe('bust -4')
  expect(toggleCard(BUST, '-4', merciless)).toBe('bust -4')
  expect(toggleCard('bust -4', '5', merciless)).toBe('5 -4')
})
test('the 15 points of a Flip 7 can be taken from another player, and the round corrected later', () => {
  const g = { ...game, options: ['vengeance', 'sanspitie'], manches: [] } as Game
  const entry: Flip7Entry = { id: 'flip1', m: null, j: 1, v: [36, ''], c: [seven, ''], p: null }
  const typed = { ...entry, ...tapCard(entry, BUST, g) }
  const taken = { ...typed, ...chooseLoser(typed, 1, g) }
  expect(typed.v).toEqual([36, 0])
  expect(taken.v).toEqual([21, -15])
  expect(chooseLoser(taken, 0, g).v).toEqual([36, 0])
  const round = toRound(taken, g)
  expect(round).toEqual({ s: [21, -15], c: [seven, BUST], p: 1 })
  expect(correctionOf({ ...g, manches: [round] }, 0)).toMatchObject({ v: [21, -15], c: [seven, BUST], p: 1 })
})
