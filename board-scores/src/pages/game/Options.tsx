import type { SettingsProps } from './form'

/** The expansions to play with. */
export function Options({ def, form, onChange }: SettingsProps) {
  if (!def.options) return null
  const chosen = form.options ?? []
  // Without an option, those that need it go too
  const toggle = (id: string, on: boolean) =>
    onChange({
      options: on
        ? [...chosen, id]
        : chosen.filter((o) => o !== id && def.options!.find((d) => d.id === o)?.needs !== id),
    })
  return (
    <fieldset>
      <legend>Extensions</legend>
      <div className="opts">
        {def.options
          .filter(({ needs }) => !needs || chosen.includes(needs))
          .map(({ id, nom }) => (
            <label key={id}>
              <input
                type="checkbox"
                id={'option-' + id}
                checked={chosen.includes(id)}
                onChange={(e) => toggle(id, e.target.checked)}
              />
              <span>{nom}</span>
            </label>
          ))}
      </div>
    </fieldset>
  )
}
