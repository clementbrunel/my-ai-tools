import { useRef } from 'react'
import { toast } from '../../core/toast'
import type { SettingsProps } from './form'
import { PlayerRow } from './PlayerRow'

/** Who plays. known: names from previous games, to add with one tap. */
export function Players({ def, form, known, onChange }: SettingsProps & { known: string[] }) {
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
        <PlayerRow
          key={i}
          index={i}
          name={x}
          removable={names.length > def.min}
          onRename={(name) => setNames(names.with(i, name))}
          onMoveUp={() => setNames(names.with(i - 1, x).with(i, names[i - 1]))}
          onRemove={() => setNames(names.toSpliced(i, 1))}
        />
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
