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
  options: [
    {
      id: 'vengeance',
      nom: 'Soif de vengeance',
      standalone: true,
      rules: [
        'Le paquet de Soif de vengeance remplace celui de Flip 7. La règle est prévue pour 3 joueurs ou plus.',
        'À son tour, on demande une carte de plus, ou on s’arrête. Même après s’être arrêté, on peut encore être visé par les autres.',
        'Un numéro que l’on a déjà fait sauter : on sort de la manche avec 0 point.',
        'Score : la somme des numéros, moins les malus de −2 à −10, sans descendre sous 0. La carte ÷2 divise ensuite ce total par deux, arrondi à l’inférieur.',
        'Sept cartes numéro, c’est un Flip 7 : 15 points de plus après tout le reste, et la manche s’arrête pour tout le monde.',
        'Les malus se donnent aux autres. Ils ne font jamais sauter.',
        'Le Zéro : aucun point dans la manche, sauf avec un Flip 7. On ne peut pas s’arrêter de soi-même.',
        '7 Porte-malheur : défaussez vos autres numéros et vos malus, et gardez seulement ce 7.',
        '13 Porte-bonheur : on peut avoir un second 13 sans sauter. Les deux comptent, pour les points et pour le Flip 7.',
        'Cartes action : Juste une dernière, Échange, Vol, Défausse et Quatre à la suite.',
        'La partie s’arrête à la fin de la manche où quelqu’un atteint 200 points. Le plus haut total gagne, et une égalité se joue sur une manche de plus.',
      ],
    },
    {
      id: 'sanspitie',
      nom: 'Mode Sans pitié',
      needs: 'vengeance',
      rules: [
        'Le score d’une manche peut descendre sous 0.',
        'Un malus peut viser n’importe qui, même une personne qui a sauté.',
        'Avec un Flip 7, on choisit : gagner les 15 points, ou les faire perdre à une autre personne.',
      ],
    },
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
