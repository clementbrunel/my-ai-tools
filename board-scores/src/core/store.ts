import { createState } from './state'
import { readStorage, writeStorage } from './storage'
import type { Game } from './types'
import { validGame } from './valid-game'

/* The games of this device, in localStorage. KEY and its content must not change: they hold real games. */
const KEY = 'feuille-scores-v1'

type ById<T> = Record<string, T>
interface Saved {
  parties?: ById<Game>
  sales?: ById<1>
  supp?: ById<number>
  base?: ById<Game>
}

export const games: ById<Game> = {},
  deleted: ById<number> = {}, // date of each deletion
  dirty: ById<1> = {}, // changes not sent online yet
  synced: ById<Game> = {} // last online version of each game, to merge edits made on two devices
const unknown: ById<unknown> = {} // saved games this version cannot read: kept as they are

const state = createState<ById<Game>>({})
const publish = () => state.set({ ...games })
export const useGames = state.use

// How to send a change online, once a shared database is connected (sync.ts)
let send = (_id: string) => {}
export const onLocalChange = (f: typeof send) => void (send = f)

// Merges with what this device already holds (another tab included): the most recent version wins.
function mergeStorage(x: Saved) {
  for (const [id, g] of Object.entries(x.base || {})) if (validGame(g) && !(synced[id]?.maj >= g.maj)) synced[id] = g
  for (const [id, g] of Object.entries(x.parties || {}))
    if (!validGame(g)) unknown[id] = g
    else if (!(games[id]?.maj >= g.maj) && !(deleted[id] >= g.maj)) {
      games[id] = g
      delete deleted[id]
      if (x.sales?.[id]) dirty[id] = 1
    }
  for (const [id, m] of Object.entries(x.supp || {}))
    if (!(deleted[id] >= m) && !(games[id]?.maj > m)) {
      delete games[id]
      deleted[id] = m
      if (x.sales?.[id]) dirty[id] = 1
    }
}

export function saveLocal() {
  mergeStorage(readStorage<Saved>(KEY))
  writeStorage(KEY, { parties: { ...unknown, ...games }, sales: dirty, supp: deleted, base: synced })
  publish()
}

function markChanged(id: string) {
  dirty[id] = 1
  saveLocal()
  send(id)
}

export function saveGame(g: Game) {
  g.maj = Math.max(Date.now(), (g.maj || 0) + 1, (deleted[g.id] || 0) + 1)
  delete deleted[g.id]
  games[g.id] = g
  markChanged(g.id)
}

/** Applies a change to the latest version of a game. */
export function updateGame(id: string, change: (g: Game) => void): Game | undefined {
  if (!games[id]) return
  const g = structuredClone(games[id])
  change(g)
  saveGame(g)
  return g
}

export function deleteGame(id: string) {
  deleted[id] = Math.max(Date.now(), (games[id]?.maj || 0) + 1)
  delete games[id]
  markChanged(id)
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

export function createGame(o: Pick<Game, 'jeu' | 'titre' | 'joueurs' | 'cible' | 'sens'> & Partial<Game>): string {
  const g: Game = {
    id: newId(),
    cree: Date.now(),
    maj: 0,
    manches: [],
    fini: false,
    premier: Math.floor(Math.random() * o.joueurs.length),
    ...o,
  }
  saveGame(g)
  return g.id
}

/** Reads the games of this device, then follows the other tabs. To call once, before the first render. */
export function loadGames() {
  const x = readStorage<Saved>(KEY)
  Object.assign(dirty, x.sales)
  saveLocal()
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    mergeStorage(readStorage<Saved>(KEY))
    publish()
  })
}
