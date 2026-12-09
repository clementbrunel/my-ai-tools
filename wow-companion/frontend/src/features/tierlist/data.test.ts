import { describe, expect, it } from 'vitest'
import { CLASSES } from '../../lib/classes'
import { ROLE_TABS, TIERS } from './data'

describe('tier list', () => {
  it('référence des classes et des tiers existants, avec des ids uniques', () => {
    const tiers = new Set(TIERS.map((t) => t.t))
    for (const tab of ROLE_TABS) {
      const ids = tab.list.map((s) => s.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const s of tab.list) {
        expect(CLASSES[s.c], s.id).toBeDefined()
        expect(tiers.has(s.t), s.id).toBe(true)
        expect(s.why.length).toBeGreaterThan(20)
        expect(s.plus.length).toBeGreaterThan(0)
      }
    }
  })

  it('classe uniquement des tanks dans l\'onglet tanks et des soigneurs dans l\'onglet soigneurs', () => {
    expect(ROLE_TABS.find((t) => t.key === 'tanks')!.list.every((s) => s.r === 'tank')).toBe(true)
    expect(ROLE_TABS.find((t) => t.key === 'soigneurs')!.list.every((s) => s.r === 'heal')).toBe(true)
  })
})
