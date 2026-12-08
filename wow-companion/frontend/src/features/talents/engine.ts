// Règles du calculateur, façon arbres classiques :
// - 1 point par niveau à partir du 10 (51 points au niveau 60) ;
// - la ligne n d'un arbre demande 5 × n points déjà investis dans cet arbre ;
// - un talent avec `requires` exige que le prérequis soit au rang max ;
// - on ne peut retirer un point que si ça ne casse aucune de ces règles.
import type { Build, ClassTalents, Talent, TalentTree } from './types'

export const MAX_LEVEL = 60
export const POINTS_PER_ROW = 5
export const pointsForLevel = (level: number) => Math.max(0, level - 9)

export const emptyBuild = (data: ClassTalents): Build => data.trees.map(() => ({}))

export const treePoints = (build: Build, tree: number) =>
  Object.values(build[tree] ?? {}).reduce((a, b) => a + b, 0)

export const totalPoints = (build: Build) => build.reduce((sum, _, i) => sum + treePoints(build, i), 0)

/** Niveau minimum pour ce build. */
export const requiredLevel = (build: Build) => {
  const t = totalPoints(build)
  return t === 0 ? 1 : t + 9
}

const rank = (build: Build, tree: number, id: string) => build[tree]?.[id] ?? 0

function pointsBelowRow(build: Build, tree: TalentTree, treeIdx: number, row: number) {
  return tree.talents.filter((t) => t.row < row).reduce((s, t) => s + rank(build, treeIdx, t.id), 0)
}

export function canAdd(data: ClassTalents, build: Build, treeIdx: number, talent: Talent, budget = pointsForLevel(MAX_LEVEL)) {
  if (totalPoints(build) >= budget) return false
  if (rank(build, treeIdx, talent.id) >= talent.maxRank) return false
  if (treePoints(build, treeIdx) < talent.row * POINTS_PER_ROW) return false
  if (talent.requires) {
    const req = data.trees[treeIdx].talents.find((t) => t.id === talent.requires)
    if (req && rank(build, treeIdx, req.id) < req.maxRank) return false
  }
  return true
}

export function canRemove(data: ClassTalents, build: Build, treeIdx: number, talent: Talent) {
  if (rank(build, treeIdx, talent.id) === 0) return false
  const tree = data.trees[treeIdx]
  // un talent qui dépend de celui-ci (flèche) est investi
  if (tree.talents.some((t) => t.requires === talent.id && rank(build, treeIdx, t.id) > 0)) return false
  // simuler le retrait puis vérifier chaque ligne encore investie
  const next = withRank(build, treeIdx, talent.id, rank(build, treeIdx, talent.id) - 1)
  return tree.talents.every(
    (t) => rank(next, treeIdx, t.id) === 0 || pointsBelowRow(next, tree, treeIdx, t.row) >= t.row * POINTS_PER_ROW,
  )
}

export function withRank(build: Build, treeIdx: number, id: string, value: number): Build {
  return build.map((tree, i) => {
    if (i !== treeIdx) return tree
    const copy = { ...tree }
    if (value <= 0) delete copy[id]
    else copy[id] = value
    return copy
  })
}

export const addPoint = (data: ClassTalents, build: Build, treeIdx: number, talent: Talent) =>
  canAdd(data, build, treeIdx, talent) ? withRank(build, treeIdx, talent.id, rank(build, treeIdx, talent.id) + 1) : build

export const removePoint = (data: ClassTalents, build: Build, treeIdx: number, talent: Talent) =>
  canRemove(data, build, treeIdx, talent) ? withRank(build, treeIdx, talent.id, rank(build, treeIdx, talent.id) - 1) : build

// --- Partage par lien : un chiffre par talent (ordre ligne/colonne), arbres séparés par « - » ---

const ordered = (tree: TalentTree) => [...tree.talents].sort((a, b) => a.row - b.row || a.col - b.col)

export function encodeBuild(data: ClassTalents, build: Build): string {
  return data.trees
    .map((tree, i) => ordered(tree).map((t) => rank(build, i, t.id)).join('').replace(/0+$/, ''))
    .join('-')
    .replace(/-+$/, '')
}

export function decodeBuild(data: ClassTalents, code: string): Build {
  const parts = code.split('-')
  let build = emptyBuild(data)
  data.trees.forEach((tree, i) => {
    const digits = parts[i] ?? ''
    ordered(tree).forEach((t, j) => {
      const r = Math.min(Number(digits[j] ?? 0) || 0, t.maxRank)
      if (r > 0) build = withRank(build, i, t.id, r)
    })
  })
  return build
}
