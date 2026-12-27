import { NameField } from '../../shared/NameField'

interface PlayerRowProps {
  index: number
  name: string
  removable: boolean
  onRename: (name: string) => void
  onMoveUp: () => void
  onRemove: () => void
}

export const PlayerRow = ({ index, name, removable, onRename, onMoveUp, onRemove }: PlayerRowProps) => (
  <NameField
    index={index}
    c={index}
    id={'n' + index}
    placeholder={`Joueur ${index + 1}`}
    value={name}
    onChange={(e) => onRename(e.target.value)}
  >
    <button type="button" disabled={!index} onClick={onMoveUp} aria-label="Monter">
      ↑
    </button>
    <button type="button" disabled={!removable} onClick={onRemove} aria-label="Retirer">
      ✕
    </button>
  </NameField>
)
