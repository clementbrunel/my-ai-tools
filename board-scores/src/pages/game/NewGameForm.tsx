import type { FormEvent } from 'react'
import { go, setForm, useSession } from '../../core/session'
import { canWrite } from '../../core/sync'
import { toast } from '../../core/toast'
import type { Game, GameForm } from '../../core/types'
import { GAMES } from '../../games'
import { Direction } from './Direction'
import { emptyForm, submitForm } from './form'
import { Options } from './Options'
import { Players } from './Players'
import { Target } from './Target'
import { TextSetting } from './TextSetting'

/** all: every saved game, newest first, to suggest the players and the options. */
export function NewGameForm({ id, all }: { id: string; all: Game[] }) {
  const { form: saved } = useSession(),
    def = GAMES[id],
    lastSame = all.find((g) => g.jeu === id),
    form = saved?.jeu === id ? saved : emptyForm(id, def, all[0], lastSame),
    change = (patch: Partial<GameForm>) => setForm({ ...form, ...patch }),
    settings = { def, form, onChange: change }
  const known = [...new Set(all.flatMap((g) => g.joueurs.map((j) => j.n)))]
    .filter((n) => !form.names.includes(n))
    .slice(0, 8)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!canWrite()) return
    const game = submitForm(def, form)
    if (!game) return toast('Le total de fin doit être un nombre positif.')
    setForm(null)
    go('p-' + game)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>{def.nom}</h1>
      {def.configurable && (
        <TextSetting
          id="titre"
          label="Nom du jeu"
          maxLength={40}
          placeholder="Skyjo, belote, Triominos…"
          value={form.titre}
          onChange={(e) => change({ titre: e.target.value })}
        />
      )}
      <Players {...settings} known={known} />
      <Options {...settings} />
      {def.configurable && <Direction {...settings} />}
      <Target {...settings} />
      <button className="go">Commencer la partie</button>
    </form>
  )
}
