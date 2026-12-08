import type { ClassId } from '../../../lib/classes'
import type { ClassTalents } from '../types'

// Chargement paresseux : un fichier par classe, ajouté au fur et à mesure.
export const TALENT_DATA: Partial<Record<ClassId, () => Promise<{ default: ClassTalents }>>> = {
  guerrier: () => import('./guerrier'),
}
