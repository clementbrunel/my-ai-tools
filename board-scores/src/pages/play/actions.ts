import { canAddPlayer, entryFor, isStale, status, totals, toRound, withNewPlayer, withoutLastPlayer } from '../../core/scoring'
import { go, savedEntry, setEntry } from '../../core/session'
import { createGame, updateGame } from '../../core/store'
import { canWrite } from '../../core/sync'
import { toast } from '../../core/toast'
import type { Entry, Game } from '../../core/types'
import { GAMES } from '../../games'

const toTop = () => setTimeout(() => scrollTo({ top: 0 }))

function change(game: Game, apply: (g: Game) => void) {
  if (canWrite()) return updateGame(game.id, apply)
}

/* ---------- The game ---------- */
export const renamePlayer = (game: Game, index: number, name: string) =>
  change(game, (g) => (g.joueurs[index].n = name))

/** Adds a last player to a game whose first round is not noted yet. */
export function addPlayer(game: Game, name: string) {
  const { targetFor } = GAMES[game.jeu],
    before = entryFor(game, savedEntry())
  const setPlayers = (g: Game, joueurs: Game['joueurs']) => {
    g.joueurs = joueurs
    if (targetFor) g.cible = targetFor(joueurs.length)
  }
  const next = change(game, (g) => {
    if (canAddPlayer(g)) setPlayers(g, [...g.joueurs, { n: name, c: g.joueurs.length }])
  })
  if (!next || next.joueurs.length === game.joueurs.length) return
  setEntry(withNewPlayer(next, before))
  toast(`${name} rejoint la partie.`, () => {
    const typed = savedEntry()
    const undone = updateGame(game.id, (g) => {
      if (!g.manches.length && g.gagnant == null) setPlayers(g, g.joueurs.slice(0, game.joueurs.length))
    })
    if (typed?.id === game.id && undone?.joueurs.length === game.joueurs.length)
      setEntry(withoutLastPlayer(undone, typed, before))
  })
}

export const nextStarter = (game: Game) => change(game, (g) => (g.premier = (g.premier + 1) % g.joueurs.length))

export function finish(game: Game) {
  if (!change(game, (g) => (g.fini = true))) return
  setEntry(null)
  toTop()
}

export const reopen = (game: Game) =>
  change(game, (g) => {
    g.fini = false
    g.gagnant = null
  })

export const extend = (game: Game) =>
  change(game, (g) => {
    const max = Math.max(...totals(g))
    do g.cible! += 5
    while (g.cible! <= max)
  })

export function rematch(game: Game) {
  if (!canWrite()) return
  const { jeu, titre, joueurs, cible, sens, options } = structuredClone(game)
  go('p-' + createGame({ jeu, titre, joueurs, cible, sens, ...(options && { options }) }))
}

/* ---------- The round being typed ---------- */
// Another tab or device may have changed the round since the button was pressed
function droppedAsStale(game: Game) {
  const latest = savedEntry()
  if (!latest || latest.id !== game.id || !isStale(game, latest)) return false
  setEntry(null)
  toast('Ces points ont été modifiés ailleurs entre-temps.')
  return true
}

export function submitRound(game: Game, entry: Entry) {
  if (!canWrite() || droppedAsStale(game)) return
  const winner = GAMES[game.jeu].winnerOf?.(entry) ?? null
  const next = updateGame(game.id, (g) => {
    if (winner !== null) g.gagnant = winner
    else if (entry.m !== null) g.manches[entry.m] = toRound(g, entry)
    else g.manches.push(toRound(g, entry))
  })
  setEntry(null)
  if (next && status(next).over) toTop()
}

export function deleteRound(game: Game, index: number) {
  if (!canWrite() || droppedAsStale(game)) return
  const round = game.manches[index],
    { fini } = game
  updateGame(game.id, (g) => {
    g.manches.splice(index, 1)
    if (!g.manches.length) g.fini = false
  })
  setEntry(null)
  toast('Manche supprimée.', () =>
    updateGame(game.id, (g) => {
      if (g.joueurs.length !== round.s.length) return // someone joined on another tab or device
      if (!g.manches.length) g.fini = fini
      g.manches.splice(index, 0, round)
    }),
  )
}
