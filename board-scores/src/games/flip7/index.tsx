import './theme.css'
import type { GameDef } from '../../core/types'
import { CardFace, Stage } from './art'
import { type Flip7Entry, fromRound, newEntry, toRound } from './entry'
import { Hand } from './Hand'

export const flip7: GameDef<Flip7Entry> = {
  nom: 'Flip 7',
  tagline: 'Encore une carte ? Le premier doublon fait tout perdre, et il faut 200 points.',
  min: 2,
  max: 8,
  sens: 'haut',
  turnOrder: true,
  targets: [
    [100, '100, courte'],
    [200, '200, classique'],
  ],
  defaultTarget: 200,
  playOnTie: true,
  question: 'Cartes devant chaque joueur',
  rules: [
    'La règle est prévue pour 3 joueurs ou plus.',
    'À son tour, on demande une carte de plus, ou on s’arrête pour garder ses points.',
    'Un numéro que l’on a déjà fait sauter : on sort de la manche avec 0 point.',
    'Score : la somme des numéros, doublée par la carte ×2, puis les bonus de +2 à +10.',
    'Sept numéros différents, c’est un Flip 7 : 15 points de plus, jamais doublés, et la manche s’arrête pour tout le monde.',
    'Stop : la personne qui reçoit la carte marque ses points et sort de la manche.',
    'Trois à la suite : la personne qui reçoit la carte en pioche trois, une par une.',
    'Seconde Chance : défaussez-la avec un doublon pour ne pas sauter. On ne peut en avoir qu’une.',
    'La partie s’arrête à la fin de la manche où quelqu’un atteint 200 points. Le plus haut total gagne, et une égalité se joue sur une manche de plus.',
  ],
  demo: [6, 13, 9],
  Backdrop: Stage,
  Piece: CardFace,
  Pedestal: () => <div className="pile" />,
  Fields: Hand,
  newEntry,
  toRound,
  fromRound,
}
