import { useState } from 'react'
import type { Game } from '../../core/types'
import { NameField } from '../../shared/NameField'
import { addPlayer } from './actions'

/** Someone forgotten when the game was created. Only before the first round is noted. */
export function AddPlayer({ game }: { game: Game }) {
  const [name, setName] = useState<string | null>(null),
    index = game.joueurs.length
  if (name === null)
    return (
      <div className="row" style={{ marginTop: 12 }}>
        <button className="line" onClick={() => setName('')}>
          Ajouter un joueur
        </button>
      </div>
    )
  function add() {
    addPlayer(game, name!.trim() || `Joueur ${index + 1}`)
    setName(null)
  }
  return (
    <div style={{ marginTop: 12 }}>
      <NameField
        index={index}
        c={index}
        autoFocus
        placeholder={`Joueur ${index + 1}`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      <div className="row">
        <button className="line" onClick={add}>
          Ajouter
        </button>
        <button onClick={() => setName(null)}>Annuler</button>
      </div>
    </div>
  )
}
