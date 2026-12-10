// Modèles renvoyés par le backend (/api/characters), miroir de ArmoryModels.java.
export interface Ref { id: number; name: string; slug: string }

export interface CharacterSummary {
  region: string
  slug: string
  name: string
  surname: string
  level: number
  characterClass: Ref
  race: Ref
  faction: string
  ruleset: string
  avatar: string | null
  lastUpdated: string | null
}

export interface GearItem {
  slot: string
  slotName: string
  itemId: number
  name: string
  quality: string
  icon: string | null
  itemClass: string | null
  itemSubclass: string | null
  inventoryType: string | null
  binding: string | null
  armor: number | null
  stats: string[]
  effects: string[]
  weaponDamage: string | null
  weaponSpeed: string | null
  weaponDps: string | null
  set: string | null
  requirements: string | null
  description: string | null
}

export interface SpecTalent { id: number; name: string; icon: string | null; rank: number; description: string | null }
export interface Spec { id: string; name: string; icon: string | null; spentPoints: number; active: boolean; talents: SpecTalent[] }
export interface Stat { key: string; type: string; value: number | null }
export interface StatGroup { name: string; stats: Stat[] }
export interface Profession { name: string; icon: string | null; skill: number; max: number; primary: boolean }

export interface CharacterProfile {
  summary: CharacterSummary
  render: string | null
  background: string | null
  gear: GearItem[]
  specs: Spec[]
  stats: StatGroup[]
  professions: Profession[]
  pvp: { honorableKills: number; rank: number }
  armoryUrl: string
}
