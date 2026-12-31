import type { EntryProps } from '../../core/types'
import { Choices, Dot } from '../../shared/ui'
import { chooseLoser, type Flip7Entry, flipperOf, loserOf, variantOf } from './entry'
import { FLIP_BONUS } from './rules'

/** Merciless mode: the author of a Flip 7 scores its 15 points, or takes them from someone else. */
export function FlipBonus({ game, entry, onChange }: EntryProps<Flip7Entry>) {
  const flipper = flipperOf(entry),
    variant = variantOf(game)
  if (!variant.merciless || flipper < 0) return null
  return (
    <div className="flip-bonus">
      <p className="ask">
        Les {FLIP_BONUS} points du Flip 7 de {game.joueurs[flipper].n}
      </p>
      <Choices
        name="bonus"
        options={game.joueurs.map((j, i) => [
          i,
          <>
            <Dot c={j.c} />
            {i === flipper ? '+' : '−'}
            {FLIP_BONUS} {j.n}
          </>,
        ])}
        value={loserOf(entry, variant) ?? flipper}
        onChange={(p) => onChange(chooseLoser(entry, p, game))}
      />
    </div>
  )
}
