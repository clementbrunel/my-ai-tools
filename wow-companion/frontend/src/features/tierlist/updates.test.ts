import { describe, expect, it } from 'vitest'
import { ROLE_TABS, TIERS } from './data'
import { UPDATES, direction, formatDate } from './updates'

describe('tier list updates', () => {
  it('lists reviews newest first, with valid ISO dates', () => {
    expect(UPDATES.length).toBeGreaterThan(0)
    for (const u of UPDATES) expect(u.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    const dates = UPDATES.map((u) => u.date)
    expect([...dates].sort().reverse()).toEqual(dates)
    expect(new Set(dates).size).toBe(dates.length)
  })

  it('keeps the latest review consistent with data.ts', () => {
    const tiers = new Set(TIERS.map((t) => t.t))
    for (const c of UPDATES[0].changes) {
      const tab = ROLE_TABS.find((t) => t.key === c.tab)
      expect(tab, c.id).toBeDefined()
      const spec = tab!.list.find((s) => s.id === c.id)
      if (c.to === null) {
        expect(spec, `${c.id} is marked removed but still listed`).toBeUndefined()
      } else {
        expect(spec, `${c.id} missing from ${c.tab}`).toBeDefined()
        expect(spec!.t, c.id).toBe(c.to)
        expect(tiers.has(c.to)).toBe(true)
      }
      expect(c.from === null || tiers.has(c.from)).toBe(true)
      expect(c.from, `${c.id}: from and to must differ`).not.toBe(c.to)
      expect(c.note.length).toBeGreaterThan(10)
    }
  })

  it('computes the direction of a change', () => {
    const base = { tab: 'dps' as const, id: 'x', label: 'X', note: 'note de test' }
    expect(direction({ ...base, from: 'B', to: 'A' })).toBe('up')
    expect(direction({ ...base, from: 'S', to: 'B' })).toBe('down')
    expect(direction({ ...base, from: null, to: 'C' })).toBe('new')
    expect(direction({ ...base, from: 'C', to: null })).toBe('out')
  })

  it('formats dates in French', () => {
    expect(formatDate('2026-12-14')).toMatch(/14 déc/)
  })
})
