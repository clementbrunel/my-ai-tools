import { expect, test } from 'vitest'
import { richest, sciencePoints, treasuryPoints } from './rules'

test('science: squares of identical symbols and 7 points per set', () => {
  expect(sciencePoints([0, 0, 0, 0])).toBe(0)
  expect(sciencePoints([3, 0, 0, 0])).toBe(9)
  expect(sciencePoints([1, 1, 1, 0])).toBe(10)
  expect(sciencePoints([2, 2, 3, 0])).toBe(31)
})

test('science: symbols of one’s choice go where they bring the most', () => {
  expect(sciencePoints([1, 1, 0, 1])).toBe(10) // completes a set
  expect(sciencePoints([4, 1, 0, 1])).toBe(26) // 25 + 1 beats 16 + 1 + 1 + 7
  expect(sciencePoints([2, 2, 0, 2])).toBe(26) // two sets
  expect(sciencePoints([0, 0, 0, 1])).toBe(1)
  expect(sciencePoints([0, 0, 0, 1e9])).toBeGreaterThan(0) // must not freeze
})

test('treasury: one point per full set of 3 coins', () => {
  expect([0, 2, 3, 11].map((c) => treasuryPoints([c]))).toEqual([0, 0, 1, 3])
})

test('a tie goes to the most coins, or is shared', () => {
  const s = [50, 50, 50]
  expect(richest([0, 1, 2], { s, lignes: { tresor: [4, 9, 9] } })).toEqual([1, 2])
  expect(richest([0, 2], { s, lignes: { tresor: [4, 12, 9] } })).toEqual([2])
  expect(richest([0, 1], { s })).toEqual([0, 1])
  expect(richest([0, 1], { s, lignes: { tresor: [4] } })).toEqual([0, 1]) // damaged details
})
