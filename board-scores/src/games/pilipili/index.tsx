import './theme.css'
import type { GameDef } from '../../core/types'
import { Flame, Pepper, Sunset } from './art'
import { Pilis } from './Pilis'

export const pilipili: GameDef = {
  nom: 'Pili Pili',
  tagline: 'Pariez sur vos plis : chaque pli d’écart pique d’un Pili.',
  min: 2,
  max: 8,
  sens: 'bas',
  turnOrder: true,
  targets: [
    [6, '6, courte'],
    [7, '7, classique'],
    [8, '8, Extra Spicy'],
  ],
  defaultTarget: 7,
  oneTap: true,
  question: 'Pilis reçus dans la manche',
  rules: [
    'La carte Mission donne le nombre de cartes à distribuer et la règle spéciale de la manche. Pour une première partie, jouez sans mission, avec 5 cartes par personne.',
    'En commençant par le donneur, chacun parie sur le nombre de plis qu’il va remporter.',
    'Le total des paris ne peut pas être égal au nombre de cartes distribuées à chacun : la dernière personne à parier s’adapte. Dans Extra Spicy, les paris sont libres.',
    'La carte la plus haute remporte le pli, quelle que soit sa couleur, et la personne qui l’a jouée commence le suivant.',
    'Le Joker prend la valeur de votre choix, de 0 à 56.',
    'Un pari exact ne coûte rien. Sinon, chaque pli d’écart, en plus ou en moins, vaut 1 Pili.',
    'Certaines missions ajoutent des Pilis ou en font défausser : notez le résultat de la manche, mission comprise.',
    'La partie s’arrête dès que quelqu’un atteint 7 Pilis, ou 8 dans Extra Spicy. Le plus petit total gagne, et une égalité se partage.',
  ],
  demo: [1, 6, 3],
  Backdrop: Sunset,
  Piece: Pepper,
  Pedestal: Flame,
  Fields: Pilis,
}
