import { Fragment } from 'react'
import type { EntryProps } from '../../core/types'
import { Dot } from '../../shared/ui'
import { hasPepper, preview, type SeaSaltEntry } from './entry'
import { EventCards } from './EventCards'

/** The points of each player, with what the round will score. */
export function CardPoints({ game, entry, onChange }: EntryProps<SeaSaltEntry>) {
  const { scores, note } = preview(game, entry),
    chance = entry.fin === 'chance'
  const field = (key: 'v' | 'b', i: number, label: string) => (
    <input
      type="text"
      inputMode="numeric"
      id={key + i}
      maxLength={3}
      autoComplete="off"
      aria-label={`${label} ${game.joueurs[i].n}`}
      value={entry[key][i]}
      onChange={(e) => onChange({ [key]: entry[key].with(i, e.target.value.trim()) })}
    />
  )
  return (
    <>
      <div className={chance ? 'count two' : 'count'}>
        <b />
        <b>Cartes</b>
        {chance && <b>Couleur</b>}
        <b />
        {game.joueurs.map((j, i) => (
          <Fragment key={i}>
            <span className="nm">
              <Dot c={j.c} />
              <span>{j.n}</span>
            </span>
            {field('v', i, 'Points des cartes de')}
            {chance && field('b', i, 'Bonus couleur de')}
            <output>{scores && '+' + scores[i]}</output>
          </Fragment>
        ))}
      </div>
      <p className="note" role="status">
        {note}
      </p>
      {hasPepper(game) && <EventCards game={game} entry={entry} scores={scores} onChange={onChange} />}
    </>
  )
}
