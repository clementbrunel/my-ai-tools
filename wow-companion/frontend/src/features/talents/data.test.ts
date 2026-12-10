import { describe, expect, it } from 'vitest'
import { CLASSES, type ClassId } from '../../lib/classes'
import { TALENT_DATA } from './data'

// Contrôle de cohérence des données importées de wowhead (scripts/import-talents.mjs).
describe.each(Object.keys(CLASSES) as ClassId[])('arbres de talents : %s', (classId) => {
  it('sont complets et cohérents', async () => {
    const { default: data } = await TALENT_DATA[classId]!()
    expect(data.classId).toBe(classId)
    expect(data.trees).toHaveLength(3)
    for (const tree of data.trees) {
      const cells = new Set<string>()
      const ids = new Map(tree.talents.map((t) => [t.id, t]))
      expect(tree.talents.length).toBeGreaterThan(10)
      for (const t of tree.talents) {
        expect(t.row).toBeGreaterThanOrEqual(0)
        expect(t.row).toBeLessThanOrEqual(6)
        expect(t.col).toBeGreaterThanOrEqual(0)
        expect(t.col).toBeLessThanOrEqual(3)
        expect(cells.has(`${t.row}:${t.col}`), `case occupée deux fois : ${t.name}`).toBe(false)
        cells.add(`${t.row}:${t.col}`)
        expect(t.ranks).toHaveLength(t.maxRank)
        expect(t.ranks.every((r) => r.length > 0 && !r.includes('<'))).toBe(true)
        if (t.requires) {
          const req = ids.get(t.requires)
          expect(req, `prérequis absent pour ${t.name}`).toBeDefined()
          // flèche vers le bas, ou horizontale sur la même ligne (ex. Fouet mental → Fouet mental amélioré)
          expect(req!.row).toBeLessThanOrEqual(t.row)
          if (req!.row === t.row) expect(Math.abs(req!.col - t.col)).toBe(1)
        }
      }
    }
  })

  it('ont des ids armurerie (definition) uniques', async () => {
    const { default: data } = await TALENT_DATA[classId]!()
    const defs = data.trees.flatMap((t) => t.talents.map((x) => x.definition))
    expect(defs.every((d) => typeof d === 'number')).toBe(true)
    expect(new Set(defs).size).toBe(defs.length)
  })
})
