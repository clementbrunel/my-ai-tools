import type { EntryProps } from '../../core/types'
import { Choices, Dot } from '../../shared/ui'
import { CardPoints } from './CardPoints'
import { hasPepper, type SeaSaltEntry } from './entry'
import { EventChoice } from './EventCards'

/** The form of a round: how it ended, who ended it, then the points of the cards. */
export function RoundEnding({ game, entry, onChange }: EntryProps<SeaSaltEntry>) {
  const pepper = hasPepper(game),
    mermaids = entry.fin === 'sirenes',
    chance = entry.fin === 'chance',
    endings: [SeaSaltEntry['fin'], string][] = [
      ['stop', 'Stop'],
      ['chance', 'Dernière chance'],
    ]
  if (entry.m === null) endings.push(['sirenes', pepper ? 'Sirènes' : 'Quatre sirènes'])
  const who = mermaids
    ? pepper
      ? 'Qui gagne avec ses sirènes ?'
      : 'Qui a posé les quatre sirènes ?'
    : chance
      ? 'Qui a parié ?'
      : 'Qui a dit stop ?'
  return (
    <>
      {pepper && <EventChoice entry={entry} onChange={onChange} />}
      <p className="ask">Comment finit la manche ?</p>
      <Choices name="fin" options={endings} value={entry.fin} onChange={(fin) => onChange({ fin })} />
      <p className="ask">{who}</p>
      <Choices
        name="par"
        options={game.joueurs.map((j, i) => [
          i,
          <>
            <Dot c={j.c} />
            {j.n}
          </>,
        ])}
        value={entry.par}
        onChange={(par) => onChange({ par })}
      />
      {mermaids ? (
        <p className="ask">La partie s’arrête tout de suite.</p>
      ) : (
        <CardPoints game={game} entry={entry} onChange={onChange} />
      )}
    </>
  )
}
