import './theme.css'
import type { GameDef } from '../../core/types'
import { finalCount } from '../../shared/final-count'
import type { CountEntry } from '../../shared/final-count/lines'
import { Desert, Wonder } from './art'
import { CATEGORIES } from './categories'
import { richest } from './rules'

export const sevenwonders: GameDef<CountEntry> = {
  nom: '7 Wonders',
  tagline: 'Trois Âges pour bâtir sa cité, puis un seul décompte : le plus haut total gagne.',
  min: 2,
  max: 7,
  sens: 'haut',
  tieBreak: richest,
  tieBrokenBy: 'le trésor',
  ...finalCount(CATEGORIES),
  rules: [
    'La partie dure trois Âges. Les points se comptent une seule fois, à la fin du troisième.',
    'Merveille : les points des étapes construites.',
    'Trésor : 1 point par lot complet de 3 pièces.',
    'Conflits : 1 point par victoire de l’Âge I, 3 de l’Âge II, 5 de l’Âge III, et −1 par défaite.',
    'Cartes bleues : les points inscrits sur chaque carte.',
    'Cartes jaunes : certaines, à l’Âge III, rapportent des points.',
    'Science : pour chaque symbole, le nombre de symboles identiques multiplié par lui-même, plus 7 points par lot de trois symboles différents.',
    'Symbole au choix (guilde des scientifiques, Babylone) : l’appli le place là où il rapporte le plus.',
    'Guildes : elles dépendent souvent de ce que vos deux voisins ont construit.',
    'En cas d’égalité, la cité qui a le plus de pièces gagne. Si l’égalité demeure, la victoire se partage.',
  ],
  demo: [46, 58, 37],
  Backdrop: Desert,
  Piece: Wonder,
  Pedestal: () => <div className="terrace" />,
}
