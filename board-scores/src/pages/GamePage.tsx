import { type FormEvent, useRef } from 'react'
import { go, setForm, useSession } from '../core/session'
import { canWrite, createGame, useStore } from '../core/store'
import { toast } from '../core/toast'
import type { Direction, Game, GameDef, GameForm } from '../core/types'
import { GAMES } from '../games'
import { FinishedGames, newestFirst, OngoingGames } from '../shared/GameLists'
import { Header } from '../shared/Header'
import { Choices, Dot, RuleList } from '../shared/ui'

interface SettingsProps {
  def: GameDef
  form: GameForm
  onChange: (patch: Partial<GameForm>) => void
}

// The players of the last game, whatever it was, and the options of the last game of this kind
function emptyForm(id: string, def: GameDef, last?: Game, lastSame?: Game): GameForm {
  const names = last ? last.joueurs.map((j) => j.n).slice(0, def.max) : ['', '', '']
  while (names.length < def.min) names.push('')
  return { jeu: id, names, cible: def.defaultTarget ?? '', sens: 'haut', titre: '', options: lastSame?.options }
}

function Options({ def, form, onChange }: SettingsProps) {
  if (!def.options) return null
  const chosen = form.options ?? []
  return (
    <fieldset>
      <legend>Extensions</legend>
      <div className="opts">
        {def.options.map(({ id, nom }) => (
          <label key={id}>
            <input
              type="checkbox"
              id={'option-' + id}
              checked={chosen.includes(id)}
              onChange={(e) =>
                onChange({ options: e.target.checked ? [...chosen, id] : chosen.filter((o) => o !== id) })
              }
            />
            <span>{nom}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Target({ def, form, onChange }: SettingsProps) {
  const players = form.names.length
  if (def.targetFor)
    return (
      <p>
        À {players} joueurs, la partie s’arrête à {def.targetFor(players)} points.
      </p>
    )
  if (def.targets)
    return (
      <fieldset>
        <legend>Fin de partie, en points</legend>
        <Choices name="cible" options={def.targets} value={+form.cible} onChange={(cible) => onChange({ cible })} />
      </fieldset>
    )
  return (
    <fieldset>
      <legend>
        <label htmlFor="cible">Fin de partie à</label>
      </legend>
      <input
        type="text"
        inputMode="numeric"
        id="cible"
        maxLength={6}
        placeholder="Laisser vide pour décider vous-même"
        value={form.cible}
        onChange={(e) => onChange({ cible: e.target.value })}
      />
    </fieldset>
  )
}

function Players({ def, form, known, onChange }: SettingsProps & { known: string[] }) {
  const { names } = form,
    list = useRef<HTMLFieldSetElement>(null)
  const setNames = (next: string[]) => onChange({ names: next })
  function add() {
    setNames([...names, ''])
    setTimeout(() => [...list.current!.querySelectorAll('input')].at(-1)?.focus())
  }
  function addKnown(n: string) {
    const i = names.findIndex((x) => !x.trim())
    if (i >= 0) setNames(names.with(i, n))
    else if (names.length < def.max) setNames([...names, n])
    else toast('La table est complète.')
  }
  return (
    <fieldset ref={list}>
      <legend>Joueurs{def.turnOrder && ', dans l’ordre autour de la table'}</legend>
      {names.map((x, i) => (
        <div key={i} className="pl">
          <Dot c={i} />
          <input
            type="text"
            id={'n' + i}
            maxLength={20}
            autoComplete="off"
            aria-label={`Nom du joueur ${i + 1}`}
            placeholder={`Joueur ${i + 1}`}
            value={x}
            onChange={(e) => setNames(names.with(i, e.target.value))}
          />
          <button
            type="button"
            disabled={!i}
            onClick={() => setNames(names.with(i - 1, x).with(i, names[i - 1]))}
            aria-label="Monter"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={names.length <= def.min}
            onClick={() => setNames(names.toSpliced(i, 1))}
            aria-label="Retirer"
          >
            ✕
          </button>
        </div>
      ))}
      <div className="row">
        <button type="button" className="line" onClick={add} disabled={names.length >= def.max}>
          Ajouter un joueur
        </button>
        {known.map((n) => (
          <button key={n} type="button" className="line" onClick={() => addKnown(n)}>
            + {n}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** The page of one game: start a new one, find the previous ones, read the rules. */
export function GamePage({ id }: { id: string }) {
  const { games } = useStore(),
    { form: saved } = useSession(),
    def = GAMES[id],
    all = newestFirst(games),
    mine = all.filter((g) => g.jeu === id)
  const form = saved?.jeu === id ? saved : emptyForm(id, def, all[0], mine[0])
  const change = (patch: Partial<GameForm>) => setForm({ ...form, ...patch })
  const known = [...new Set(all.flatMap((g) => g.joueurs.map((j) => j.n)))]
    .filter((n) => !form.names.includes(n))
    .slice(0, 8)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!canWrite()) return
    const typed = String(form.cible).trim(),
      cible = def.targetFor ? def.targetFor(form.names.length) : typed === '' ? null : Number(typed)
    if (def.configurable && typed !== '' && !(Number(cible) > 0))
      return toast('Le total de fin doit être un nombre positif.')
    const game = createGame({
      jeu: id,
      titre: form.titre.trim(),
      joueurs: form.names.map((n, i) => ({ n: n.trim() || 'Joueur ' + (i + 1), c: i })),
      cible,
      sens: def.sens || form.sens,
      ...(def.options && form.options?.length && { options: form.options }),
    })
    setForm(null)
    go('p-' + game)
  }

  return (
    <>
      <Header title="Nouvelle partie" />
      <div className="wrap">
        <form className="panel" onSubmit={submit}>
          <h1>{def.nom}</h1>
          {def.configurable && (
            <fieldset>
              <legend>
                <label htmlFor="titre">Nom du jeu</label>
              </legend>
              <input
                type="text"
                id="titre"
                maxLength={40}
                placeholder="Skyjo, belote, Triominos…"
                value={form.titre}
                onChange={(e) => change({ titre: e.target.value })}
              />
            </fieldset>
          )}
          <Players def={def} form={form} known={known} onChange={change} />
          <Options def={def} form={form} onChange={change} />
          {def.configurable && (
            <fieldset>
              <legend>Qui gagne ?</legend>
              <Choices<Direction>
                name="sens"
                options={[
                  ['haut', 'Le plus de points'],
                  ['bas', 'Le moins de points'],
                ]}
                value={form.sens}
                onChange={(sens) => change({ sens })}
              />
            </fieldset>
          )}
          <Target def={def} form={form} onChange={change} />
          <button className="go">Commencer la partie</button>
        </form>
        <div className="past">
          <OngoingGames games={mine} />
          <FinishedGames games={mine} />
          {def.rules && (
            <details>
              <summary>Rappel des règles</summary>
              <RuleList rules={def.rules} />
            </details>
          )}
        </div>
      </div>
    </>
  )
}
