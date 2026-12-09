// Données de la carte « mon niveau » (Forever Companion) : Royaumes de l'Est.
// Niveaux WoW Forever (tooltips wowhead, comme dans l'app). Coordonnées dans un repère 100 × 200.
import type { Lang, L10n } from '../../apps'

export interface Zone { id: number; name: L10n; min: number; max: number; x: number; y: number }
export interface Dungeon { name: L10n; min: number; max: number; zone: number }

/** Silhouette du continent, tracée d'après sa forme générale (dessin maison, pas l'image du jeu). */
export const COAST = 'M60.5 12.5 L96.5 12.5 L96.5 21.5 L94.5 22.5 L93.5 27.5 L90.5 30.5 L85.5 30.5 L82.5 33.5 L84.5 36.5 L84.5 40.5 L82.5 44.5 L82.5 54.5 L74.5 57.5 L69.5 62.5 L68.5 72.5 L65.5 76.5 L65.5 81.5 L59.5 86.5 L60.5 88.5 L63.5 88.5 L67.5 92.5 L70.5 101.5 L76.5 107.5 L76.5 110.5 L72.5 115.5 L75.5 117.5 L75.5 122.5 L70.5 124.5 L70.5 126.5 L73.5 131.5 L73.5 133.5 L70.5 138.5 L70.5 142.5 L72.5 144.5 L72.5 148.5 L71.5 149.5 L67.5 147.5 L64.5 147.5 L63.5 148.5 L63.5 151.5 L66.5 154.5 L66.5 160.5 L62.5 165.5 L64.5 166.5 L64.5 167.5 L63.5 168.5 L63.5 171.5 L60.5 175.5 L58.5 175.5 L55.5 178.5 L52.5 178.5 L51.5 181.5 L46.5 185.5 L36.5 187.5 L32.5 191.5 L15.5 191.5 L16.5 190.5 L16.5 180.5 L15.5 178.5 L18.5 177.5 L19.5 175.5 L17.5 173.5 L13.5 172.5 L13.5 165.5 L7.5 163.5 L7.5 161.5 L10.5 159.5 L10.5 158.5 L7.5 156.5 L10.5 156.5 L12.5 153.5 L12.5 151.5 L14.5 150.5 L13.5 146.5 L14.5 145.5 L14.5 141.5 L16.5 139.5 L14.5 137.5 L12.5 137.5 L8.5 131.5 L6.5 132.5 L3.5 131.5 L4.5 129.5 L9.5 129.5 L11.5 127.5 L10.5 125.5 L6.5 123.5 L5.5 117.5 L8.5 116.5 L10.5 118.5 L13.5 115.5 L13.5 112.5 L11.5 110.5 L11.5 106.5 L13.5 104.5 L18.5 105.5 L20.5 103.5 L23.5 103.5 L25.5 101.5 L25.5 99.5 L26.5 99.5 L25.5 101.5 L27.5 103.5 L29.5 103.5 L33.5 97.5 L35.5 97.5 L37.5 95.5 L37.5 92.5 L39.5 90.5 L37.5 87.5 L38.5 86.5 L39.5 87.5 L40.5 85.5 L37.5 80.5 L38.5 78.5 L35.5 74.5 L33.5 75.5 L33.5 77.5 L29.5 77.5 L26.5 74.5 L23.5 74.5 L17.5 80.5 L18.5 87.5 L16.5 90.5 L12.5 91.5 L8.5 88.5 L7.5 86.5 L7.5 77.5 L14.5 70.5 L14.5 68.5 L13.5 67.5 L13.5 64.5 L10.5 62.5 L10.5 60.5 L4.5 56.5 L4.5 53.5 L3.5 52.5 L4.5 46.5 L11.5 41.5 L10.5 39.5 L15.5 39.5 L17.5 40.5 L18.5 39.5 L18.5 38.5 L16.5 37.5 L17.5 36.5 L20.5 36.5 L25.5 38.5 L27.5 37.5 L34.5 38.5 L37.5 35.5 L40.5 35.5 L50.5 30.5 L59.5 30.5 L60.5 29.5 Z'

const z = (id: number, fr: string, en: string, min: number, max: number, x: number, y: number): Zone =>
  ({ id, name: { fr, en }, min, max, x, y })

export const zones: Zone[] = [
  z(85, 'Clairières de Tirisfal', 'Tirisfal Glades', 1, 12, 18, 44),
  z(130, 'Forêt des Pins argentés', 'Silverpine Forest', 10, 20, 12, 82),
  z(28, 'Maleterres de l’ouest', 'Western Plaguelands', 46, 57, 45, 54),
  z(139, 'Maleterres de l’est', 'Eastern Plaguelands', 54, 59, 65, 40),
  z(36, 'Montagnes d’Alterac', 'Alterac Mountains', 27, 39, 31, 60),
  z(267, 'Contreforts de Hautebrande', 'Hillsbrad Foothills', 20, 31, 33, 72),
  z(47, 'Les Hinterlands', 'The Hinterlands', 41, 56, 61, 60),
  z(45, 'Hautes-terres Arathies', 'Arathi Highlands', 30, 40, 55, 76),
  z(11, 'Les Paluns', 'Wetlands', 20, 30, 52, 94),
  z(1, 'Dun Morogh', 'Dun Morogh', 1, 10, 28, 110),
  z(38, 'Loch Modan', 'Loch Modan', 10, 18, 60, 112),
  z(51, 'Gorge des Vents brûlants', 'Searing Gorge', 43, 56, 34, 126),
  z(3, 'Terres ingrates', 'Badlands', 36, 45, 63, 124),
  z(46, 'Steppes ardentes', 'Burning Steppes', 50, 59, 45, 138),
  z(12, 'Forêt d’Elwynn', 'Elwynn Forest', 1, 10, 30, 144),
  z(44, 'Les Carmines', 'Redridge Mountains', 15, 25, 57, 146),
  z(40, 'Marche de l’Ouest', 'Westfall', 9, 18, 14, 162),
  z(10, 'Bois de la Pénombre', 'Duskwood', 10, 30, 34, 154),
  z(41, 'Défilé de Deuillevent', 'Deadwind Pass', 50, 60, 45, 164),
  z(8, 'Marais des Chagrins', 'Swamp of Sorrows', 36, 43, 61, 156),
  z(4, 'Terres foudroyées', 'Blasted Lands', 46, 60, 58, 174),
  z(33, 'Vallée de Strangleronce', 'Stranglethorn Vale', 30, 50, 33, 182),
]

const d = (fr: string, en: string, min: number, max: number, zone: number): Dungeon => ({ name: { fr, en }, min, max, zone })

export const dungeons: Dungeon[] = [
  d('Les Mortemines', 'The Deadmines', 15, 25, 40),
  d('La Prison', 'The Stockade', 22, 32, 12),
  d('Donjon d’Ombrecroc', 'Shadowfang Keep', 22, 30, 130),
  d('Gnomeregan', 'Gnomeregan', 26, 36, 1),
  d('Monastère écarlate', 'Scarlet Monastery', 26, 45, 85),
  d('Uldaman', 'Uldaman', 42, 52, 3),
  d('Temple d’Atal’Hakkar', 'Sunken Temple', 50, 60, 8),
  d('Profondeurs de Rochenoire', 'Blackrock Depths', 52, 60, 51),
  d('Pic Rochenoire', 'Blackrock Spire', 55, 60, 46),
  d('Scholomance', 'Scholomance', 55, 60, 28),
  d('Stratholme', 'Stratholme', 48, 58, 139),
]

/** Couleur d'une zone selon son niveau minimum (mêmes tranches que l'app). */
export const BANDS = ['#5f9a4f', '#93a73a', '#c99a2e', '#d07a33', '#c24f35', '#8f4aa3']
export const bandColor = (min: number) => BANDS[Math.min(BANDS.length - 1, Math.floor(min / 10))]

export const fits = (o: { min: number; max: number }, lvl: number) => lvl >= o.min && lvl <= o.max

export const txt: Record<Lang, { level: string; region: string; zones: (n: number) => string; dungeons: string; none: string }> = {
  fr: {
    level: 'Mon niveau', region: 'Royaumes de l’Est',
    zones: (n) => (n > 1 ? `${n} zones à ta portée` : n === 1 ? '1 zone à ta portée' : 'Aucune zone à ce niveau'),
    dungeons: 'Donjons', none: 'Aucun donjon à ce niveau : continue à monter !',
  },
  en: {
    level: 'My level', region: 'Eastern Kingdoms',
    zones: (n) => (n > 1 ? `${n} zones for you` : n === 1 ? '1 zone for you' : 'No zone at this level'),
    dungeons: 'Dungeons', none: 'No dungeon at this level yet: keep levelling!',
  },
}
