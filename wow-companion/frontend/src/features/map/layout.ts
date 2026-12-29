// Fonds de carte : cartes du jeu servies par le CDN de wowhead (version Forever, en français).
// Les continents sont des images 1024×683 ; on n'en affiche que la région utile (viewBox).
// Les pastilles de zones sont placées à la main, en % de cette région.
const PREVIEW = !!import.meta.env.VITE_PREVIEW

/** Maps whose French version is missing or predates Forever: use the English one
 *  (-3 and -6 are the continents). Same list in scripts/fetch-preview-maps.sh. */
export const EN_MAPS = new Set([-3, -6, 616, 16591, 16593, 16651])

/** Carte d'une zone, d'une instance ou d'un continent (ids wowhead). */
export const mapUrl = (id: number) => {
  const en = EN_MAPS.has(id)
  return PREVIEW
    ? `./maps/${id}${en ? '-en' : ''}.jpg`
    : `https://wow.zamimg.com/images/wow/classicplus/maps/${en ? 'enus' : 'frfr'}/original/${id}.jpg`
}

export const MAP_W = 1024
export const MAP_H = 683

/** Instances sans carte chez wowhead. */
export const NO_MAP = new Set([1583, 2159, 16560, 16550, 16842, 16620, 16554, 16667])

type Pins = Record<number, [number, number]>

export const CONTINENTS = {
  ek: {
    name: 'Royaumes de l\'Est',
    image: mapUrl(-3), // carte des Royaumes de l'Est, frontières de zones visibles
    crop: [370, 0, 330, 660] as const,
    pins: {
      85: [18, 22], 130: [15, 33], 28: [45, 27], 139: [65, 20], 36: [31, 30], 267: [33, 36],
      47: [61, 30], 45: [55, 38], 11: [52, 47], 1: [28, 55], 38: [60, 56], 51: [34, 63],
      3: [63, 62], 46: [45, 69], 12: [30, 72], 44: [57, 73], 40: [14, 81], 10: [34, 77],
      41: [45, 82], 8: [61, 78], 4: [58, 87], 33: [33, 91],
      16591: [70, 67],
    } as Pins,
  },
  kalimdor: {
    name: 'Kalimdor',
    image: mapUrl(-6),
    crop: [380, 40, 330, 640] as const,
    pins: {
      141: [18, 8], 148: [27, 26], 493: [46, 18], 618: [67, 14], 361: [41, 23], 16: [77, 28],
      331: [42, 36], 406: [17, 41], 405: [12, 55], 17: [49, 50], 14: [67, 42], 215: [32, 59],
      15: [59, 65], 357: [13, 71], 400: [45, 72], 490: [38, 83], 1377: [17, 86], 440: [58, 86],
      616: [52, 28], 16651: [23, 63],
    } as Pins,
  },
  // Island outside both continents: its own map, with a single pin.
  zephras: {
    name: 'Zéphras',
    image: mapUrl(16593),
    crop: [290, 50, 470, 600] as const,
    pins: { 16593: [62, 76] } as Pins,
  },
}

export type ContinentId = keyof typeof CONTINENTS

// Couleur selon le niveau minimum (tranches de 10).
export const LEVEL_BANDS = [
  { from: 1, to: 9, color: '#3f8f4f' },
  { from: 10, to: 19, color: '#7c9a2e' },
  { from: 20, to: 29, color: '#b58f1f' },
  { from: 30, to: 39, color: '#c56f25' },
  { from: 40, to: 49, color: '#b9432e' },
  { from: 50, to: 60, color: '#8a3a9e' },
]

export const levelColor = (min: number | null) =>
  LEVEL_BANDS[Math.min(LEVEL_BANDS.length - 1, Math.floor((min ?? 1) / 10))].color
