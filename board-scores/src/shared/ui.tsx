import type { ReactNode } from 'react'
import { colorOf } from '../core/format'

export const Dot = ({ c }: { c: number }) => <i className="dot" style={{ '--c': colorOf(c) }} />

interface ChoicesProps<T> {
  name: string
  options: [T, ReactNode][]
  value: T | null
  onChange: (value: T) => void
  id?: string // prefix of the ids
}
export function Choices<T extends string | number>({ name, options, value, onChange, id = name }: ChoicesProps<T>) {
  return (
    <div className="opts">
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" id={`${id}-${v}`} name={name} checked={value === v} onChange={() => onChange(v)} />
          <span>{label}</span>
        </label>
      ))}
    </div>
  )
}

export const RuleList = ({ rules }: { rules: string[] }) => (
  <ul>
    {rules.map((r) => (
      <li key={r}>{r}</li>
    ))}
  </ul>
)
