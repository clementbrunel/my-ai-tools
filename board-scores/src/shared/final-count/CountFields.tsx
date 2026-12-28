import { type KeyboardEvent, useRef } from 'react'
import type { EntryProps } from '../../core/types'
import { PlayerChips } from '../PlayerChips'
import { CategoryRow } from './CategoryRow'
import { type Category, type CountEntry, playerTotal, typed } from './lines'

/** The count of one player at a time, with the running total of everyone. */
export function CountFields({ game, entry, onChange, categories }: EntryProps<CountEntry> & { categories: Category[] }) {
  const list = useRef<HTMLDivElement>(null),
    { j } = entry,
    next = game.joueurs[j + 1]

  function set(field: string, value: string) {
    const values = game.joueurs.map((_, i) => (i === j ? value : typed(entry, field, i)))
    onChange({ lignes: { ...entry.lignes, [field]: values } })
  }
  function goNext() {
    onChange({ j: j + 1 })
    list.current!.querySelector('input')!.focus()
  }
  // Enter in the last field goes on with the next player, instead of submitting
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || !next || e.target !== [...list.current!.querySelectorAll('input')].at(-1)) return
    e.stopPropagation()
    e.preventDefault()
    goNext()
  }

  return (
    <>
      <PlayerChips
        players={game.joueurs}
        selected={j}
        values={game.joueurs.map((_, i) => playerTotal(categories, entry, i))}
        onSelect={(i) => onChange({ j: i })}
      />
      <div className="lines" ref={list} onKeyDown={onKeyDown}>
        {categories.map((c) => (
          <CategoryRow
            key={c.nom}
            category={c}
            player={game.joueurs[j].n}
            value={(field) => typed(entry, field, j)}
            onChange={set}
          />
        ))}
      </div>
      {next && (
        <div className="row" style={{ marginBottom: 12 }}>
          <button className="line" onClick={goNext}>
            Passer à {next.n}
          </button>
        </div>
      )}
    </>
  )
}
