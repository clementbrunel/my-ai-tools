import type { Category } from '../../shared/final-count/lines'
import { sciencePoints, treasuryPoints } from './rules'

const single = (id: string, label: string) => [{ id, label }]

/** In the order of the rulebook. The ids of the fields are saved in the games: never rename them. */
export const CATEGORIES: Category[] = [
  { nom: 'Merveille', color: '#b98a4a', hint: 'Étapes construites', fields: single('merveille', 'Points de merveille') },
  {
    nom: 'Trésor',
    color: '#e2b32c',
    hint: 'Nombre de pièces',
    fields: single('tresor', 'Pièces'),
    points: treasuryPoints,
  },
  {
    nom: 'Conflits',
    color: '#c8322f',
    hint: 'Victoires moins défaites',
    fields: [{ id: 'conflits', label: 'Points de conflits', signed: true }],
  },
  { nom: 'Civil', color: '#2f6fc4', hint: 'Cartes bleues', fields: single('civil', 'Points des cartes bleues') },
  { nom: 'Commerce', color: '#f08a24', hint: 'Cartes jaunes', fields: single('commerce', 'Points des cartes jaunes') },
  {
    nom: 'Science',
    color: '#2f8a4c',
    hint: 'Nombre de symboles',
    fields: [
      { id: 'tablettes', label: 'Tablettes', symbol: 'Tablette' },
      { id: 'compas', label: 'Compas', symbol: 'Compas' },
      { id: 'rouages', label: 'Rouages', symbol: 'Rouage' },
      { id: 'choix', label: 'Symboles au choix', symbol: 'Au choix' },
    ],
    points: sciencePoints,
  },
  { nom: 'Guildes', color: '#7d4bb0', hint: 'Cartes violettes', fields: single('guildes', 'Points des guildes') },
]
