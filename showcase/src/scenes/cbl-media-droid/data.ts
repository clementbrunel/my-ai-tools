import type { L10n, Lang } from '../../apps'

export type PictureKind = 'sea' | 'mountain' | 'balloons' | 'snow' | 'flowers' | 'city'

export interface MediaFile { name: L10n; picture: PictureKind; video?: boolean }
export interface Folder { name: L10n; files: MediaFile[] }

const same = (s: string): L10n => ({ fr: s, en: s })

export const COLS = 4

/** Sample drive: folders first, then files, like the app sorts them. */
export const folders: Folder[] = [
  { name: { fr: 'Bord de mer', en: 'Seaside' }, files: [
    { name: same('IMG_0101.jpg'), picture: 'sea' },
    { name: same('IMG_0102.jpg'), picture: 'flowers' },
    { name: same('IMG_0103.mp4'), picture: 'sea', video: true },
  ] },
  { name: { fr: 'Montagne', en: 'Mountains' }, files: [
    { name: same('DSC_0001.jpg'), picture: 'mountain' },
    { name: same('DSC_0002.jpg'), picture: 'snow' },
    { name: same('DSC_0003.jpg'), picture: 'flowers' },
    { name: same('DSC_0004.jpg'), picture: 'balloons' },
  ] },
]

export const rootFiles: MediaFile[] = [
  { name: { fr: 'Ballons.jpg', en: 'Balloons.jpg' }, picture: 'balloons' },
  { name: { fr: 'En mer.mp4', en: 'Sailing.mp4' }, picture: 'sea', video: true },
  { name: { fr: 'Fleurs.jpg', en: 'Flowers.jpg' }, picture: 'flowers' },
  { name: { fr: 'Neige.jpg', en: 'Snow.jpg' }, picture: 'snow' },
  { name: { fr: 'Sommet.jpg', en: 'Summit.jpg' }, picture: 'mountain' },
  { name: { fr: 'Ville.jpg', en: 'City.jpg' }, picture: 'city' },
]

export const txt = {
  fr: { drive: 'Clé USB', tv: 'Écran de la télé', remote: 'Télécommande', up: 'Haut', down: 'Bas', left: 'Gauche', right: 'Droite', back: 'Retour' },
  en: { drive: 'USB drive', tv: 'TV screen', remote: 'Remote control', up: 'Up', down: 'Down', left: 'Left', right: 'Right', back: 'Back' },
} satisfies Record<Lang, Record<string, string>>
