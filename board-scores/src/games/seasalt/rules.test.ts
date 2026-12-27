import assert from 'node:assert/strict'
import { test } from 'vitest'
import type { Round } from '../../core/types'
import { awardEvent, heldEvents, seaSaltScores, seaSaltTarget, seaSaltTie } from './rules'

test('Sea Salt & Paper: stop scores the cards only', () => {
  assert.deepEqual(seaSaltScores('stop', 0, [8, 11, 3], [4, 4, 4]), [8, 11, 3])
})
test('Sea Salt & Paper: a won last chance scores cards + colour, the others only their colour', () => {
  assert.deepEqual(seaSaltScores('chance', 1, [8, 11, 3], [4, 5, 2]), [4, 16, 2])
})
test('Sea Salt & Paper: a tie wins the bet', () => {
  assert.deepEqual(seaSaltScores('chance', 0, [9, 9], [3, 4]), [12, 4])
})
test('Sea Salt & Paper: a lost last chance scores only the colour, the others their cards', () => {
  assert.deepEqual(seaSaltScores('chance', 0, [8, 11, 3], [4, 5, 2]), [4, 11, 3])
})
test('Sea Salt & Paper: the target depends on the number of players', () => {
  assert.deepEqual([2, 3, 4].map(seaSaltTarget), [40, 35, 30])
})
test('Sea Salt & Paper: a final tie goes to the best last round, among the tied players only', () => {
  assert.deepEqual(seaSaltTie([0, 1], [9, 12, 20]), [1])
  assert.deepEqual(seaSaltTie([0, 2], [9, 12, 9]), [0, 2])
})
test('Extra Pepper: + goes to the highest total, − to the lowest, a tie discards the card', () => {
  assert.equal(awardEvent([null, null, null], [5, 9, 2], 'kraken').to, 1)
  assert.equal(awardEvent([null, null, null], [5, 9, 2], 'corail').to, 2)
  assert.equal(awardEvent([null, null, null], [5, 9, 9], 'kraken').to, null)
})
test('Extra Pepper: a card is lost with its position, and only one can be kept', () => {
  const rounds: Round[] = [
    { s: [8, 3], ev: 'kraken' },
    { s: [7, 4], ev: 'tornade' },
  ]
  assert.deepEqual(heldEvents(rounds, 2), ['tornade', null])
  assert.deepEqual(heldEvents([rounds[0], { ...rounds[1], garde: true }], 2), ['kraken', null])
  assert.deepEqual(heldEvents([rounds[0], { s: [0, 20] }], 2), [null, null])
})
test('Extra Pepper: rounds without an event, or with an unknown one, are ignored', () => {
  assert.deepEqual(heldEvents([{ s: [1, 2] }, { s: [1, 2], ev: 'constructor' }], 2), [null, null])
})
