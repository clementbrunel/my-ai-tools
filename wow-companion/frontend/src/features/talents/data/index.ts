import type { ClassId } from '../../../lib/classes'
import type { ClassTalents } from '../types'

// Généré par scripts/import-talents.mjs (wowhead, calculateur WoW Forever, en français).
// Chargement paresseux : un fichier par classe.
type Loader = () => Promise<{ default: unknown }>

const LOADERS: Record<ClassId, Loader> = {
  guerrier: () => import('./guerrier.json'),
  mage: () => import('./mage.json'),
  voleur: () => import('./voleur.json'),
  pretre: () => import('./pretre.json'),
  chaman: () => import('./chaman.json'),
  druide: () => import('./druide.json'),
  demoniste: () => import('./demoniste.json'),
  chasseur: () => import('./chasseur.json'),
  paladin: () => import('./paladin.json'),
}

export const TALENT_DATA: Partial<Record<ClassId, () => Promise<{ default: ClassTalents }>>> =
  LOADERS as Record<ClassId, () => Promise<{ default: ClassTalents }>>
