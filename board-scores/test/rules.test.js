import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seaSaltScores, seaSaltTarget } from '../public/rules.js'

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
