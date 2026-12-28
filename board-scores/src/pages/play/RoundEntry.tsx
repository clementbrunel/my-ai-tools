import { type KeyboardEvent, useRef } from 'react'
import { isComplete, status } from '../../core/scoring'
import { setEntry } from '../../core/session'
import type { Entry, Game } from '../../core/types'
import { GAMES } from '../../games'
import { ScoreFields } from '../../shared/ScoreFields'
import { deleteRound, submitRound } from './actions'
import { Starter } from './Starter'

// Enter goes to the next field, then submits
function onEnter(e: KeyboardEvent<HTMLElement>, submit: () => void) {
  const field = e.target as HTMLInputElement
  if (e.key !== 'Enter' || !field.matches('input[type=text]')) return
  const fields = [...e.currentTarget.querySelectorAll<HTMLInputElement>('input[type=text]')],
    next = fields[fields.indexOf(field) + 1]
  if (next) next.focus()
  else submit()
}

/** The round being noted or corrected. */
export function RoundEntry({ game, entry }: { game: Game; entry: Entry }) {
  const submitButton = useRef<HTMLButtonElement>(null),
    def = GAMES[game.jeu],
    editing = entry.m !== null,
    index = entry.m ?? game.manches.length,
    Fields = def.Fields ?? ScoreFields,
    { playOff, best } = status(game)
  const submitLabel = editing
    ? 'Enregistrer'
    : def.Breakdown || def.winnerOf?.(entry) != null
      ? 'Terminer la partie'
      : 'Valider la manche'
  return (
    <section className="panel" onKeyDown={(e) => onEnter(e, () => submitButton.current!.click())}>
      <h2>
        {def.Breakdown
          ? editing
            ? 'Corriger le décompte'
            : 'Décompte'
          : `${editing ? 'Corriger la manche' : 'Manche'} ${index + 1}`}
      </h2>
      {def.turnOrder && <Starter game={game} round={index} />}
      {playOff && !editing && <p className="ask">Égalité à {best} : cette manche départage.</p>}
      {def.question && (
        <p style={{ marginTop: 10 }}>
          <b>{def.question}</b>
        </p>
      )}
      <Fields game={game} entry={entry} onChange={(patch) => setEntry({ ...entry, ...patch })} />
      <div className="row">
        <button
          className="go"
          id="ok"
          ref={submitButton}
          onClick={() => submitRound(game, entry)}
          disabled={!isComplete(game, entry)}
        >
          {submitLabel}
        </button>
        {editing && (
          <>
            <button onClick={() => setEntry(null)}>Annuler</button>
            {!def.Breakdown && <button onClick={() => deleteRound(game, index)}>Supprimer la manche</button>}
          </>
        )}
      </div>
    </section>
  )
}
