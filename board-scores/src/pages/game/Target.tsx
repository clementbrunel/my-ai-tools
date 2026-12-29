import { Choices } from '../../shared/ui'
import type { SettingsProps } from './form'
import { TextSetting } from './TextSetting'

/** When the game ends: fixed by the rules, chosen from a list, or typed. Nothing to say before a single final count. */
export function Target({ def, form, onChange }: SettingsProps) {
  const players = form.names.length
  if (def.Breakdown) return null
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
    <TextSetting
      id="cible"
      label="Fin de partie à"
      inputMode="numeric"
      maxLength={6}
      placeholder="Laisser vide pour décider vous-même"
      value={form.cible}
      onChange={(e) => onChange({ cible: e.target.value })}
    />
  )
}
