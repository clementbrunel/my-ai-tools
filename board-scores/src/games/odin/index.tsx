import './theme.css'
import type { EntryProps, GameDef } from '../../core/types'
import { Keypad } from '../../shared/Keypad'
import { Fjord, Sea, Viking } from './art'

const CARD_COLORS = ['#b5353f', '#2f66b8', '#2f7a3e', '#9a6500', '#7446b3']

function CardsLeft(props: EntryProps) {
  const { v } = props.entry,
    empty = v.filter((x) => +x === 0).length
  return (
    <>
      <Keypad {...props} colors={CARD_COLORS} />
      {v.every((x) => x !== '') && empty !== 1 && (
        <p style={{ marginBottom: 12 }}>
          {empty ? 'Plusieurs personnes sont à 0 carte.' : 'Personne n’est à 0 carte.'} D’habitude, une seule main est
          vide en fin de manche.
        </p>
      )}
    </>
  )
}

export const odin: GameDef = {
  nom: 'Odin',
  tagline: 'Videz votre main avant les autres : chaque carte restante coûte un point.',
  min: 2,
  max: 6,
  sens: 'bas',
  turnOrder: true,
  targets: [
    [10, '10, courte'],
    [15, '15, classique'],
    [20, '20, longue'],
    [0, 'Une seule manche'],
  ],
  defaultTarget: 15,
  extendable: true,
  question: 'Cartes restantes en main',
  rules: [
    'Chaque manche commence avec 9 cartes par personne.',
    'On pose des cartes de même valeur ou de même couleur, en formant un nombre strictement supérieur à celui du centre, avec autant de cartes ou une de plus.',
    'Après avoir posé, on reprend en main une des cartes qui étaient au centre.',
    'La manche s’arrête dès qu’une main est vide. Chaque carte restante vaut 1 point.',
    'La partie s’arrête quand quelqu’un atteint le seuil. Le plus petit total gagne, et une égalité se partage.',
    'À deux, la règle conseille de retirer deux couleurs du paquet.',
  ],
  demo: [0, 0, 0],
  Backdrop: Fjord,
  Piece: Viking,
  Foreground: Sea,
  oneTap: true,
  Fields: CardsLeft,
}
