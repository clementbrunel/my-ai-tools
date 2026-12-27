import { Fragment } from 'react'
import type { EntryProps } from '../../core/types'
import { Choices, Dot } from '../../shared/ui'
import { award, eventsHeld, hasPepper, preview, type SeaSaltEntry } from './entry'
import { EVENTS } from './rules'

type Props = EntryProps<SeaSaltEntry>

const inSentence = (nom: string) => nom[0].toLowerCase() + nom.slice(1)

/** The form of a round: how it ended, who ended it, then the points of the cards. */
export function RoundEnding({ game, entry, onChange }: Props) {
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
        <Cards game={game} entry={entry} onChange={onChange} />
      )}
    </>
  )
}

function Cards({ game, entry, onChange }: Props) {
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

function EventChoice({ entry, onChange }: Omit<Props, 'game'>) {
  return (
    <>
      <p className="ask">
        <label htmlFor="ev">Carte événement de la manche</label>
      </p>
      <select id="ev" value={entry.ev} onChange={(e) => onChange({ ev: e.target.value })}>
        <option value="">À choisir</option>
        {Object.entries(EVENTS).map(([id, e]) => (
          <option key={id} value={id}>
            {e.nom} ({e.most ? '+' : '−'})
          </option>
        ))}
      </select>
      {Object.hasOwn(EVENTS, entry.ev) && <p className="effect">{EVENTS[entry.ev].effet}</p>}
    </>
  )
}

/** The event cards players hold, and who gets the one of this round. */
function EventCards({ game, entry, scores, onChange }: Props & { scores: number[] | null }) {
  const given = award(game, entry, scores)
  return (
    <div className="event-cards">
      {eventsHeld(game, entry).map(
        (id, i) =>
          id && (
            <p key={i}>
              <b>
                {game.joueurs[i].n} a {inSentence(EVENTS[id].nom)}.
              </b>{' '}
              {EVENTS[id].effet}
            </p>
          ),
      )}
      {given && <Award game={game} entry={entry} onChange={onChange} given={given} />}
    </div>
  )
}

function Award({ game, entry, onChange, given }: Props & { given: NonNullable<ReturnType<typeof award>> }) {
  if (given.to === null) return <p>Après cette manche, égalité : la carte événement est défaussée.</p>
  const name = game.joueurs[given.to].n
  if (!given.other)
    return (
      <p>
        Après cette manche, {name} prend {inSentence(EVENTS[entry.ev].nom)}.
      </p>
    )
  return (
    <>
      <p className="ask">{name} ne peut avoir qu’une carte événement. Laquelle garder ?</p>
      <Choices
        name="garde"
        options={[
          ['non', EVENTS[entry.ev].nom],
          ['oui', EVENTS[given.other].nom],
        ]}
        value={entry.garde ? 'oui' : 'non'}
        onChange={(v) => onChange({ garde: v === 'oui' })}
      />
    </>
  )
}
