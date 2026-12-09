import { describe, expect, it } from 'vitest'
import {
  addPoint, canAdd, canRemove, decodeBuild, emptyBuild, encodeBuild, pointsForLevel,
  removePoint, requiredLevel, totalPoints, treePoints,
} from './engine'
import type { Build, ClassTalents, Talent } from './types'

// Petit arbre de test : 3 talents par ligne de 5 points, une flèche (deep → mortal)
const t = (id: string, row: number, col: number, maxRank: number, requires?: string): Talent =>
  ({ id, name: id, icon: 'x', row, col, maxRank, ranks: Array(maxRank).fill(id), requires })

const data: ClassTalents = {
  classId: 'guerrier',
  trees: [
    { id: 'a', name: 'A', icon: 'x', talents: [t('a1', 0, 0, 5), t('a2', 0, 1, 3), t('deep', 1, 0, 2), t('mortal', 2, 0, 1, 'deep')] },
    { id: 'b', name: 'B', icon: 'x', talents: [t('b1', 0, 0, 5)] },
    { id: 'c', name: 'C', icon: 'x', talents: [t('c1', 0, 0, 5)] },
  ],
}
const talent = (tree: number, id: string) => data.trees[tree].talents.find((x) => x.id === id)!
const add = (b: Build, tree: number, id: string, times = 1) => {
  for (let i = 0; i < times; i++) b = addPoint(data, b, tree, talent(tree, id))
  return b
}

describe('budget', () => {
  it('donne 1 point par niveau à partir du 10 (51 au niveau 60)', () => {
    expect(pointsForLevel(9)).toBe(0)
    expect(pointsForLevel(10)).toBe(1)
    expect(pointsForLevel(60)).toBe(51)
  })

  it('calcule le niveau requis à partir des points dépensés', () => {
    expect(requiredLevel(emptyBuild(data))).toBe(1)
    expect(requiredLevel(add(emptyBuild(data), 0, 'a1', 3))).toBe(12)
  })

  it('refuse un point au-delà du budget', () => {
    const b = add(emptyBuild(data), 0, 'a1', 2)
    expect(canAdd(data, b, 0, talent(0, 'a2'), 2)).toBe(false)
    expect(canAdd(data, b, 0, talent(0, 'a2'), 3)).toBe(true)
  })
})

describe('ajout de points', () => {
  it('ne dépasse pas le rang max', () => {
    const b = add(emptyBuild(data), 0, 'a2', 5)
    expect(b[0].a2).toBe(3)
  })

  it('bloque une ligne tant que 5 points par ligne ne sont pas investis au-dessus', () => {
    let b = add(emptyBuild(data), 0, 'a1', 4)
    expect(canAdd(data, b, 0, talent(0, 'deep'))).toBe(false)
    b = add(b, 0, 'a2')
    expect(canAdd(data, b, 0, talent(0, 'deep'))).toBe(true)
  })

  it('autorise plus de 5 points sur une même ligne', () => {
    const b = add(add(emptyBuild(data), 0, 'a1', 5), 0, 'a2', 3)
    expect(treePoints(b, 0)).toBe(8)
  })

  it('exige le prérequis (flèche) au rang max', () => {
    let b = add(add(emptyBuild(data), 0, 'a1', 5), 0, 'a2', 3, ) // 8 points
    b = add(b, 0, 'deep', 1)
    b = add(b, 0, 'a2') // 9 pts, ligne 2 demande 10
    b = add(b, 0, 'deep') // deep 2/2 → 10 points
    expect(treePoints(b, 0)).toBe(10)
    expect(canAdd(data, b, 0, talent(0, 'mortal'))).toBe(true)
    const partial = { ...b[0], deep: 1 }
    expect(canAdd(data, [partial, b[1], b[2]], 0, talent(0, 'mortal'))).toBe(false)
  })

  it('compte les arbres séparément', () => {
    const b = add(add(emptyBuild(data), 1, 'b1', 3), 2, 'c1', 2)
    expect(treePoints(b, 1)).toBe(3)
    expect(treePoints(b, 2)).toBe(2)
    expect(totalPoints(b)).toBe(5)
  })
})

describe('retrait de points', () => {
  const full = () => add(add(add(emptyBuild(data), 0, 'a1', 5), 0, 'a2', 3), 0, 'deep', 2) // 10 pts

  it('refuse de retirer un point qui ferait perdre son minimum à une ligne investie', () => {
    const b = full()
    expect(canRemove(data, b, 0, talent(0, 'a1'))).toBe(true) // 9 au-dessus de deep, il en faut 5
    const withMortal = add(b, 0, 'mortal')
    expect(canRemove(data, withMortal, 0, talent(0, 'a1'))).toBe(false) // mortal (ligne 2) demande 10
  })

  it('refuse de retirer un prérequis dont dépend un talent investi', () => {
    const b = add(full(), 0, 'mortal')
    expect(canRemove(data, b, 0, talent(0, 'deep'))).toBe(false)
  })

  it('ne retire rien sur un talent vide', () => {
    const b = emptyBuild(data)
    expect(canRemove(data, b, 0, talent(0, 'a1'))).toBe(false)
    expect(removePoint(data, b, 0, talent(0, 'a1'))).toBe(b)
  })
})

describe('lien de partage', () => {
  it('encode un chiffre par talent (ordre ligne/colonne), arbres séparés par « - »', () => {
    const b = add(add(emptyBuild(data), 0, 'a1', 5), 2, 'c1', 1)
    expect(encodeBuild(data, b)).toBe('5--1')
    expect(encodeBuild(data, emptyBuild(data))).toBe('')
  })

  it('redonne le même build après encodage puis décodage', () => {
    const b = add(add(add(emptyBuild(data), 0, 'a1', 5), 0, 'a2', 3), 1, 'b1', 4)
    expect(decodeBuild(data, encodeBuild(data, b))).toEqual(b)
  })

  it('ignore les valeurs invalides et borne les rangs au maximum', () => {
    const b = decodeBuild(data, '9x-z')
    expect(b[0]).toEqual({ a1: 5 })
    expect(b[1]).toEqual({})
  })
})
