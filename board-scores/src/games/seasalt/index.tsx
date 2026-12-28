import './theme.css'
import type { GameDef } from '../../core/types'
import { Crane, PaperSea } from './art'
import { fromRound, isComplete, newEntry, type SeaSaltEntry, toRound } from './entry'
import { RoundEnding } from './RoundEnding'
import { seaSaltTarget, seaSaltTie } from './rules'

export const seasalt: GameDef<SeaSaltEntry> = {
  nom: 'Sea Salt & Paper',
  tagline: 'Dites stop, ou tentez la dernière chance : le plus haut total gagne.',
  min: 2,
  max: 4,
  sens: 'haut',
  turnOrder: true,
  targetFor: seaSaltTarget,
  tieBreak: (tied, lastRound) => seaSaltTie(tied, lastRound.s),
  tieBrokenBy: 'la dernière manche',
  instantWin: 'ses sirènes',
  rules: [
    'Avec au moins 7 points, on peut finir la manche à la fin de son tour.',
    'Stop : la manche s’arrête, chacun marque les points de ses cartes.',
    'Dernière chance : les autres jouent encore un tour. Si personne ne dépasse la personne qui a parié, elle marque ses cartes et son bonus couleur, les autres leur seul bonus couleur. Sinon, elle ne marque que son bonus couleur et les autres marquent leurs cartes.',
    'Bonus couleur : 1 point par carte de sa couleur la plus présente.',
    'Paires de crabes, de bateaux, de poissons, ou nageur et requin : 1 point chacune.',
    'Coquillages, de 1 à 6 : 0, 2, 4, 6, 8, 10. Poulpes, de 1 à 5 : 0, 3, 6, 9, 12.',
    'Pingouins, de 1 à 3 : 1, 3, 5. Marins, 1 ou 2 : 0, 5.',
    'Phare : 1 par bateau. Banc de poissons : 1 par poisson. Colonie : 2 par pingouin. Capitaine : 3 par marin.',
    'Sirène : 1 point par carte de sa couleur la plus présente, puis de la suivante pour chaque autre sirène. Quatre sirènes font gagner la partie.',
    'En cas d’égalité finale, la personne qui a marqué le plus de points dans la dernière manche gagne.',
    'Si la pioche est vide à la fin d’un tour, la manche s’arrête et personne ne marque : ne la notez pas.',
  ],
  options: [
    {
      id: 'salt',
      nom: 'Extra Salt',
      rules: [
        'Panier de crabes : 1 point par crabe. Il ne compte pas comme un crabe.',
        'Nageur et méduse : 1 point. Au prochain tour, les autres prennent seulement la première carte de la pioche, sans poser de carte ni finir la manche.',
        'Homard et crabe : 1 point. Regardez les cinq premières cartes de la pioche, gardez-en une, puis mélangez les autres dans la pioche.',
        'Étoile de mer, posée avec une paire : 2 points de plus, donc 3 en tout, mais l’effet de la paire est annulé.',
        'Hippocampe : remplace une carte manquante d’une collection dont vous avez déjà une carte, sans dépasser le maximum de cette collection.',
      ],
    },
    {
      id: 'pepper',
      nom: 'Extra Pepper',
      rules: [
        'Au début de chaque manche, révélez une carte événement : sa règle vaut pour tout le monde pendant la manche.',
        'En fin de manche, la carte marquée + va au plus haut total, la carte marquée − au plus bas. En cas d’égalité, elle est défaussée.',
        'La règle ne vaut alors que pour la personne qui a la carte, tant qu’elle garde sa place. On ne conserve qu’une seule carte.',
      ],
    },
  ],
  demo: [6, 11, 3],
  Backdrop: PaperSea,
  Piece: Crane,
  Fields: RoundEnding,
  newEntry,
  isComplete,
  toRound,
  fromRound,
  winnerOf: (e) => (e.fin === 'sirenes' ? e.par : null),
  // The player after the one who ended the previous round
  nextStarter: ({ par }) => (Number.isInteger(par) ? (par as number) + 1 : null),
}
