import type { ComponentProps } from 'react'
import { Dot } from './ui'

/** The name of a player, next to their colour. children: buttons after the field. */
export function NameField({ index, c, children, ...input }: ComponentProps<'input'> & { index: number; c: number }) {
  return (
    <div className="pl">
      <Dot c={c} />
      <input type="text" maxLength={20} autoComplete="off" aria-label={`Nom du joueur ${index + 1}`} {...input} />
      {children}
    </div>
  )
}
