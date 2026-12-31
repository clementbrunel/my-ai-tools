import { createGame } from '../../core/store'
import type { Game, GameDef, GameForm } from '../../core/types'
import { GAMES } from '../../games'

export interface SettingsProps {
  def: GameDef
  form: GameForm
  onChange: (patch: Partial<GameForm>) => void
}

/**
 * What is being typed for this game, or a new form: the players of the last game, whatever it was, and the options of the
 * last game of this kind. all: every saved game, newest first.
 */
export function formFor(id: string, saved: GameForm | null, all: Game[]): GameForm {
  if (saved?.jeu === id) return saved
  const def = GAMES[id],
    last = all[0],
    options = all.find((g) => g.jeu === id)?.options
  const names = last ? last.joueurs.map((j) => j.n).slice(0, def.max) : ['', '', '']
  while (names.length < def.min) names.push('')
  return { jeu: id, names, cible: def.defaultTarget ?? '', sens: 'haut', titre: '', options }
}

/** Creates the game described by the form. Returns its id, or null when the target is not a positive number. */
export function submitForm(def: GameDef, form: GameForm): string | null {
  const typed = String(form.cible).trim(),
    cible = def.targetFor ? def.targetFor(form.names.length) : typed === '' ? null : Number(typed)
  if (def.configurable && cible !== null && !(cible > 0)) return null
  return createGame({
    jeu: form.jeu,
    titre: form.titre.trim(),
    joueurs: form.names.map((n, i) => ({ n: n.trim() || 'Joueur ' + (i + 1), c: i })),
    cible,
    sens: def.sens || form.sens,
    ...(def.options && form.options?.length && { options: form.options }),
  })
}
