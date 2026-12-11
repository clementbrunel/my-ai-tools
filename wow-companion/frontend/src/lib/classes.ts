export type ClassId =
  | 'guerrier' | 'mage' | 'chasseur' | 'demoniste' | 'voleur'
  | 'pretre' | 'druide' | 'chaman' | 'paladin'

export interface WowClass {
  id: ClassId
  name: string
  color: string
  icon: string
}

export const CLASSES: Record<ClassId, WowClass> = {
  guerrier: { id: 'guerrier', name: 'Guerrier', color: '#C69B6D', icon: 'classicon_warrior' },
  mage: { id: 'mage', name: 'Mage', color: '#3FC7EB', icon: 'classicon_mage' },
  chasseur: { id: 'chasseur', name: 'Chasseur', color: '#AAD372', icon: 'classicon_hunter' },
  demoniste: { id: 'demoniste', name: 'Démoniste', color: '#8788EE', icon: 'classicon_warlock' },
  voleur: { id: 'voleur', name: 'Voleur', color: '#FFF468', icon: 'classicon_rogue' },
  pretre: { id: 'pretre', name: 'Prêtre', color: '#FFFFFF', icon: 'classicon_priest' },
  druide: { id: 'druide', name: 'Druide', color: '#FF7C0A', icon: 'classicon_druid' },
  chaman: { id: 'chaman', name: 'Chaman', color: '#3d8eff', icon: 'classicon_shaman' },
  paladin: { id: 'paladin', name: 'Paladin', color: '#F48CBA', icon: 'classicon_paladin' },
}

// slug de classe Blizzard (armurerie) → classe de l'app (couleurs, talents)
export const CLASS_BY_SLUG: Record<string, ClassId> = {
  warrior: 'guerrier', mage: 'mage', hunter: 'chasseur', warlock: 'demoniste', rogue: 'voleur',
  priest: 'pretre', druid: 'druide', shaman: 'chaman', paladin: 'paladin',
}
export const classColor = (slug: string) => CLASSES[CLASS_BY_SLUG[slug]]?.color ?? 'var(--ink)'
