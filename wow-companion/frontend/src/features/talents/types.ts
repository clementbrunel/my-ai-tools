import type { ClassId } from '../../lib/classes'

export interface Talent {
  id: string
  name: string
  icon: string
  /** Ligne (0 = haut de l'arbre). Débloquée à 5 × row points dans l'arbre. */
  row: number
  /** Colonne 0..3 */
  col: number
  maxRank: number
  /** Description par rang (index 0 = rang 1). Une seule entrée si identique. */
  ranks: string[]
  /** Talent devant être au rang max avant de pouvoir investir ici (flèche). */
  requires?: string
  /** Id du sort de rang 1 (lien wowhead). */
  spell?: number
  /** Id du talent dans l'armurerie Blizzard (pour importer le build d'un personnage). */
  definition?: number
}

export interface TalentTree {
  id: string
  name: string
  icon: string
  talents: Talent[]
}

export interface ClassTalents {
  classId: ClassId
  /** true pour des données d'exemple non issues du jeu. */
  placeholder?: boolean
  /** Provenance des données (voir scripts/import-talents.mjs). */
  source?: string
  importedAt?: string
  trees: [TalentTree, TalentTree, TalentTree]
}

/** Rangs investis : treeIndex → talentId → rang */
export type Build = Record<string, number>[]
