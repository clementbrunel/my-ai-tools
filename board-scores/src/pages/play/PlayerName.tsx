import { useState } from 'react'
import type { Game } from '../../core/types'
import { NameField } from '../../shared/NameField'
import { renamePlayer } from './actions'

/** Saved when the field is left, not at each letter. */
export function PlayerName({ game, index }: { game: Game; index: number }) {
  const { n, c } = game.joueurs[index],
    [draft, setDraft] = useState<string | null>(null)
  function save() {
    const name = draft?.trim()
    setDraft(null)
    if (name && name !== n) renamePlayer(game, index, name)
  }
  return (
    <NameField
      index={index}
      c={c}
      id={'r' + index}
      value={draft ?? n}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && save()}
    />
  )
}
