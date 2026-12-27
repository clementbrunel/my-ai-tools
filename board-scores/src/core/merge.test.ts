import assert from 'node:assert/strict'
import { test } from 'vitest'
import { mergeGame } from './merge'
import type { Game } from './types'

const game = (maj: number, rounds: number[][], more?: object) =>
  ({
    maj,
    joueurs: [{ n: 'A' }, { n: 'B' }],
    manches: rounds.map((s) => ({ s })),
    cible: 15,
    ...more,
  }) as Game
const rounds = (g: Game) => g.manches.map((m) => m.s)
const base = game(1, [[0, 1]])

test('a round added here and a rename made elsewhere are both kept', () => {
  const names = [{ n: 'A' }, { n: 'Bob' }]
  const { game: g, conflict } = mergeGame(
    game(2, [
      [0, 1],
      [2, 0],
    ]),
    game(3, [[0, 1]], { joueurs: names }),
    base,
  )
  assert.deepEqual(rounds(g), [
    [0, 1],
    [2, 0],
  ])
  assert.deepEqual(g.joueurs, names)
  assert.equal(conflict, false)
  assert.equal(g.maj, 4)
})

test('the same round noted on both sides counts once, and the longest list wins', () => {
  const { game: g, conflict } = mergeGame(
    game(2, [
      [0, 1],
      [2, 0],
    ]),
    game(3, [
      [0, 1],
      [2, 0],
      [0, 4],
    ]),
    base,
  )
  assert.equal(g.manches.length, 3)
  assert.equal(conflict, false)
})

test('different rounds on both sides are a conflict', () => {
  const { game: g, conflict } = mergeGame(
    game(2, [
      [0, 1],
      [2, 0],
    ]),
    game(3, [
      [0, 1],
      [0, 5],
    ]),
    base,
  )
  assert.equal(conflict, true)
  assert.deepEqual(rounds(g), [
    [0, 1],
    [0, 5],
  ])
})

test('a round deleted here stays deleted when nothing else moved', () => {
  assert.deepEqual(rounds(mergeGame(game(2, []), game(3, [[0, 1]], { cible: 20 }), base).game), [])
})
