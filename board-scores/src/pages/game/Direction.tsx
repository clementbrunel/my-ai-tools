import type { Direction as Value } from '../../core/types'
import { Choices } from '../../shared/ui'
import type { SettingsProps } from './form'

const DIRECTIONS: [Value, string][] = [
  ['haut', 'Le plus de points'],
  ['bas', 'Le moins de points'],
]

export const Direction = ({ form, onChange }: SettingsProps) => (
  <fieldset>
    <legend>Qui gagne ?</legend>
    <Choices name="sens" options={DIRECTIONS} value={form.sens} onChange={(sens) => onChange({ sens })} />
  </fieldset>
)
