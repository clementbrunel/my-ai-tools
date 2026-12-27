import type { ReactNode } from 'react'
import { go } from '../core/session'

export function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="top">
      <button onClick={() => go('jeux')} aria-label="Retour aux jeux">
        ← Jeux
      </button>
      <h2>{title}</h2>
      {children}
    </header>
  )
}
