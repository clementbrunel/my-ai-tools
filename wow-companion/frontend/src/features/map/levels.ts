// Tranches de niveau des zones et instances.
export type Range = { min: number | null; max: number | null }

/** « 10-20 », « 60 », ou « — » si le niveau est inconnu. */
export const levels = (o: Range) => (o.min == null ? '—' : o.min === o.max ? `${o.min}` : `${o.min}-${o.max}`)

/** Le niveau du joueur est-il dans la tranche ? (pas de filtre ou niveau inconnu → oui) */
export const fits = (o: Range, lvl: number | null) =>
  lvl == null || o.min == null || (lvl >= o.min && lvl <= (o.max ?? o.min))

export const sortByLevel = (a: Range, b: Range) => (a.min ?? 0) - (b.min ?? 0) || (a.max ?? 0) - (b.max ?? 0)
