import type { EntryProps } from '../../core/types'
import { Choices } from '../../shared/ui'
import { award, eventsHeld, type SeaSaltEntry } from './entry'
import { EVENTS } from './rules'

type Props = EntryProps<SeaSaltEntry>

const inSentence = (nom: string) => nom[0].toLowerCase() + nom.slice(1)

/** Extra Pepper: the event card of the round. */
export function EventChoice({ entry, onChange }: Omit<Props, 'game'>) {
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
export function EventCards({ game, entry, scores, onChange }: Props & { scores: number[] | null }) {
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
