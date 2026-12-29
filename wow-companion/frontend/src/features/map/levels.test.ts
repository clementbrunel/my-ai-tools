import { describe, expect, it } from 'vitest'
import { CONTINENTS } from './layout'
import { fits, levels, sortByLevel } from './levels'
import data from './zones.json'

describe('tranches de niveau', () => {
  it('affiche la tranche', () => {
    expect(levels({ min: 10, max: 20 })).toBe('10-20')
    expect(levels({ min: 60, max: 60 })).toBe('60')
    expect(levels({ min: null, max: null })).toBe('—')
  })

  it('filtre selon le niveau du joueur', () => {
    expect(fits({ min: 10, max: 20 }, null)).toBe(true)
    expect(fits({ min: 10, max: 20 }, 10)).toBe(true)
    expect(fits({ min: 10, max: 20 }, 20)).toBe(true)
    expect(fits({ min: 10, max: 20 }, 21)).toBe(false)
    expect(fits({ min: 10, max: 20 }, 9)).toBe(false)
    expect(fits({ min: null, max: null }, 30)).toBe(true)
  })

  it('trie par niveau minimum puis maximum', () => {
    const list = [{ min: 20, max: 30 }, { min: 10, max: 25 }, { min: 10, max: 15 }]
    expect([...list].sort(sortByLevel)).toEqual([{ min: 10, max: 15 }, { min: 10, max: 25 }, { min: 20, max: 30 }])
  })
})

describe('données de la carte', () => {
  const zoneIds = new Set(data.zones.map((z) => z.id))

  it('rattache chaque instance et chaque capitale à une zone connue', () => {
    for (const i of data.instances) expect(zoneIds.has(i.parent!), i.name).toBe(true)
    for (const c of data.cities) expect(zoneIds.has(c.parent), c.name).toBe(true)
  })

  it('place une pastille dans le cadre pour chaque zone de chaque continent', () => {
    for (const z of data.zones) {
      const pin = CONTINENTS[z.continent as keyof typeof CONTINENTS].pins[z.id]
      expect(pin, z.name).toBeDefined()
      expect(pin.every((v) => v >= 0 && v <= 100)).toBe(true)
    }
  })

  it('contient les nouveautés de WoW Forever', () => {
    for (const id of [16591, 616, 16651, 16593]) expect(zoneIds.has(id), `zone ${id}`).toBe(true)
    const inst = new Map(data.instances.map((i) => [i.id, i]))
    for (const id of [16919, 16611, 16732, 16560, 16550, 16842, 16620, 16554, 16667]) expect(inst.get(id)?.type, `donjon ${id}`).toBe('Donjon')
    for (const id of [16597, 16871]) expect(inst.get(id)?.type, `raid ${id}`).toBe('Raid')
    for (const i of data.instances) expect(i.min, i.name).not.toBeNull()
  })

  it('a des niveaux pour toutes les zones', () => {
    for (const z of data.zones) {
      expect(z.min, z.name).not.toBeNull()
      expect(z.max!).toBeGreaterThanOrEqual(z.min!)
    }
  })
})
