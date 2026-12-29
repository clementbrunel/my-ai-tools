import { SignButton } from '../SignButton'
import { type Category, categoryPoints, type CountField } from './lines'

interface CategoryRowProps {
  category: Category
  player: string
  value: (field: string) => string | number
  onChange: (field: string, value: string) => void
}

/** One category of the count. Its points are shown when they are not simply the number typed. */
export function CategoryRow({ category, player, value, onChange }: CategoryRowProps) {
  const { nom, color, hint, fields, points } = category
  const input = ({ id, label, signed }: CountField) => (
    <input
      type="text"
      inputMode="numeric"
      id={'l-' + id}
      maxLength={signed ? 4 : 3}
      autoComplete="off"
      aria-label={`${label} de ${player}`}
      value={value(id)}
      onChange={(e) => onChange(id, e.target.value.trim().replace('−', '-'))}
    />
  )
  return (
    <div className={fields.length > 1 ? 'line-of many-fields' : 'line-of'} style={{ '--k': color }}>
      <div className="what">
        <b>{nom}</b>
        {hint && <small>{hint}</small>}
      </div>
      {points && <output>+{categoryPoints(category, value)}</output>}
      <div className="fields">
        {fields.map((f) =>
          f.symbol ? (
            <label key={f.id}>
              <small>{f.symbol}</small>
              {input(f)}
            </label>
          ) : (
            <div key={f.id} className="row">
              {f.signed && (
                <SignButton
                  player={player}
                  value={String(value(f.id))}
                  input={'l-' + f.id}
                  onChange={(v) => onChange(f.id, v)}
                />
              )}
              {input(f)}
            </div>
          ),
        )}
      </div>
    </div>
  )
}
