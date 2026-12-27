import './theme.css'
import type { GameDef } from '../../core/types'

const Meeple = ({ color }: { color: string }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path
      d="M32 4c7 0 11 5 11 11 0 3-1 5-2 7 9 2 20 6 20 11 0 4-7 5-14 5 2 7 8 13 8 18 0 3-2 4-5 4H39c-2 0-3-9-7-9s-5 9-7 9H14c-3 0-5-1-5-4 0-5 6-11 8-18-7 0-14-1-14-5 0-5 11-9 20-11-1-2-2-4-2-7 0-6 4-11 11-11z"
      fill={color}
      stroke="#1d1a10"
      strokeWidth="2.500"
    />
    <path d="M24 12q2 -5 8 -5" stroke="#fff9" strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>
)

const DICE = [
  [120, 60, -14],
  [330, 40, 10],
  [520, 86, -6],
  [740, 50, 16],
  [880, 120, -10],
  [20, 150, 12],
]
const Dice = () => (
  <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g opacity=".13" fill="var(--ink)">
      {DICE.map(([x, y, angle]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) rotate(${angle})`}
          fillRule="evenodd"
          d="M-24 -32h48a8 8 0 0 1 8 8v48a8 8 0 0 1 -8 8h-48a8 8 0 0 1 -8 -8v-48a8 8 0 0 1 8 -8zM-14 -20a6 6 0 1 0 .1 0zM14 8a6 6 0 1 0 .1 0zM0 -6a6 6 0 1 0 .1 0z"
        />
      ))}
    </g>
  </svg>
)

/** Any other game: the players set the rules themselves. */
export const libre: GameDef = {
  nom: 'Autre jeu',
  tagline: 'Une feuille à régler vous-même : le plus haut ou le plus bas total gagne.',
  min: 1,
  max: 8,
  configurable: true,
  question: 'Points de la manche',
  demo: [3, 9, 5],
  Backdrop: Dice,
  Piece: Meeple,
  Pedestal: () => <div className="stack" />,
}
