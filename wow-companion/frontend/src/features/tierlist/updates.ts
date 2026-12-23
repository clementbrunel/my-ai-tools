// Tier list review history, newest first. The weekly-tierlist routine
// (.claude/skills/weekly-tierlist/SKILL.md) prepends one entry per pass in which at least one spec
// moved (no entry, no PR when nothing moved), so the page can say what changed since the previous review.
import type { RoleTab, Tier } from './data'

export interface TierChange {
  tab: RoleTab['key']
  /** Spec id in data.ts. */
  id: string
  /** Display name, kept here so a spec removed from data.ts can still be listed: « Givre (Mage) ». */
  label: string
  /** Tier before this review; null when the spec enters the list. */
  from: Tier | null
  /** Tier after this review; null when the spec leaves the list. */
  to: Tier | null
  /** One sentence, in French, saying why it moved (patch, nerf, new source...). */
  note: string
}

export interface TierUpdate {
  /** Review date, YYYY-MM-DD. */
  date: string
  /** One or two sentences, in French, shown to players in the banner: what changed in the game or
   *  the sources. Never internal details (repo, routine, artifacts, PRs). */
  summary: string
  /** Balance patches or hotfixes taken into account in this review. */
  patches?: { label: string; href: string }[]
  changes: TierChange[]
}

export const UPDATES: TierUpdate[] = [
  {
    date: '2026-12-21',
    summary: "Le réglage du 15 décembre renforce nettement le soin et le mana du Paladin Sacré, ainsi que la Discipline et le Chaman Restauration, et retouche les guerriers Armes et Fureur.",
    patches: [
      { label: 'Réglage des classes du 15 décembre (forum Blizzard)', href: 'https://us.forums.blizzard.com/en/wow/t/wow-forever-class-tuning-incoming-december-15/2447984' },
      { label: 'Correctifs WoW Forever du 15 décembre (forum Blizzard)', href: 'https://eu.forums.blizzard.com/en/wow/t/wow-forever-hotfixes-december-15-2026/639885/25' },
    ],
    changes: [
      { tab: 'soigneurs', id: 'hpal', label: 'Sacré (Paladin)', from: 'C', to: 'B',
        note: "Horion sacré soigne deux fois plus, Éclair lumineux est renforcé et le mana tient bien mieux grâce à l'Illumination et au Serment de lumière gratuit." },
    ],
  },
  {
    date: '2026-12-14',
    summary: "Le réglage des classes du 4 décembre réduit les dégâts de tous les chasseurs et met Salve (Volley) sous un temps de recharge de 30 s. Axeetech a mis à jour sa liste le 8 décembre.",
    patches: [
      { label: 'Réglage des classes des 4 et 7 décembre (forum Blizzard)', href: 'https://us.forums.blizzard.com/en/wow/t/class-tuning-incoming-%E2%80%93-december-4-7/2438971' },
      { label: 'Correctifs WoW Forever jusqu\'au 11 décembre (Blizzard)', href: 'https://news.blizzard.com/en-us/article/24315281/wow-forever-hotfixes-december-11-2026' },
    ],
    changes: [
      { tab: 'dps', id: 'surv', label: 'Survie (Chasseur)', from: 'S', to: 'A',
        note: "Dégâts réduits et Salve limitée à une fois toutes les 30 s : sa zone sur les packs devient moins régulière." },
      { tab: 'dps', id: 'mm', label: 'Précision (Chasseur)', from: 'A', to: 'B',
        note: "Tir des Arcanes perd environ 30 % de dégâts, l'Aura de précision est réduite et Salve passe sous temps de recharge." },
    ],
  },
  {
    date: '2026-11-09',
    summary: "Premier classement, établi à partir des tier lists publiées en octobre et novembre 2026.",
    changes: [],
  },
]

export const latestUpdate = (): TierUpdate => UPDATES[0]

/** The previous review that is older than the latest one, if any. */
export const previousUpdate = (): TierUpdate | undefined => UPDATES[1]

/** Change for a spec in the latest review, if it moved. */
export function latestChange(tab: RoleTab['key'], id: string): TierChange | undefined {
  return latestUpdate().changes.find((c) => c.tab === tab && c.id === id)
}

const ORDER: Tier[] = ['C', 'B', 'A', 'S']

/** 'up' | 'down' | 'new' | 'out' for a change, compared on S > A > B > C. */
export function direction(c: TierChange): 'up' | 'down' | 'new' | 'out' {
  if (c.from === null) return 'new'
  if (c.to === null) return 'out'
  return ORDER.indexOf(c.to) > ORDER.indexOf(c.from) ? 'up' : 'down'
}

/** French short date: « 14 déc. 2026 ». */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}
