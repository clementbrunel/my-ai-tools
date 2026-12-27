import type { SettingsProps } from './form'

/** The expansions to play with. */
export function Options({ def, form, onChange }: SettingsProps) {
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
