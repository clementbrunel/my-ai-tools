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

test('the order of the fields does not matter: the online database sorts them', () => {
  const round = { s: [9, 3], fin: 'stop', par: 0, c: [9, 3] },
    sorted = { c: [9, 3], fin: 'stop', par: 0, s: [9, 3] }
  const start = game(1, [], { manches: [round], joueurs: [{ n: 'A', c: 0 }] })
  const { game: g, conflict } = mergeGame(
    game(2, [], { manches: [round, { s: [1, 2] }], joueurs: [{ n: 'Ana', c: 0 }] }),
    game(3, [], { manches: [sorted], joueurs: [{ c: 0, n: 'A' }], cible: 20 }),
    start,
  )
  assert.equal(conflict, false)
  assert.equal(g.manches.length, 2)
  assert.equal(g.joueurs[0].n, 'Ana')
  assert.equal(g.cible, 20)
})

test('a player added here and a round noted there without them: both versions are kept', () => {
  const joueurs = [0, 1].map((c) => ({ n: 'P' + c, c })),
    start = game(1, [], { joueurs }),
    remote = game(3, [[0, 1]], { joueurs })
  const { game: g, conflict } = mergeGame(game(2, [], { joueurs: [...joueurs, { n: 'P2', c: 2 }] }), remote, start)
  assert.equal(conflict, true)
  assert.deepEqual(g.joueurs, joueurs)
  assert.deepEqual(rounds(g), [[0, 1]])
})
