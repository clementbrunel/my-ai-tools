import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { GAMES } from '.'

test.each(Object.entries(GAMES))('%s has its theme and a complete definition', (id, def) => {
  expect(readFileSync(`src/games/${id}/theme.css`, 'utf8')).toContain(`.t-${id} {`)
  expect(def.demo).toHaveLength(3)
  // Someone has to say who wins and when the game ends
  expect(def.configurable || def.sens).toBeTruthy()
  expect(def.configurable || def.targetFor || def.targets?.some(([t]) => t === def.defaultTarget)).toBeTruthy()
})
