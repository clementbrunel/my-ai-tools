import { GAMES, gameName } from '../games'
import { mergeGame } from './merge'
import { createState } from './state'
import { toast } from './toast'
import type { Game } from './types'

/* Saved games: localStorage on every device, plus the artifact's shared database on claude.ai.
   KEY, its content and the « parties » collection must not change: they hold real games. */
export const KEY = 'feuille-scores-v1'

type ById<T> = Record<string, T>
interface Saved {
  parties?: ById<Game>
  sales?: ById<1>
  supp?: ById<number>
  base?: ById<Game>
}
interface Deleted {
  suppr: true
  maj: number
}
type Remote = Game | Deleted

const games: ById<Game> = {},
  deleted: ById<number> = {},
  synced: ById<Game> = {}, // last online version of each game, to merge edits made on two devices
  unknown: ById<unknown> = {}, // saved games this version cannot read: kept as they are
  busy: ById<boolean> = {},
  sent: ById<number> = {}
let dirty: ById<1> = {}, // changes not sent online yet
  db: ClaudeDb | null = null,
  cloud: 'attente' | 'ok' | 'absent' = 'attente',
  localOk = true,
  readOnly = false

const snapshot = () => ({ games: { ...games }, cloud, localOk })
const state = createState<ReturnType<typeof snapshot>>({ games: {}, cloud, localOk })
const publish = () => state.set(snapshot())
export const useStore = state.use
export const gameOf = (id: string): Game | undefined => games[id]

export function readStorage<T extends object>(key: string): Partial<T> {
  try {
    return JSON.parse(localStorage.getItem(key)!) || {}
  } catch {
    return {}
  }
}
export function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    if (!localOk) return
    localOk = false
    publish()
  }
}

// Saved games can come from a paste, the shared database or another page of the same origin: check every field we display.
export const validGame = (x: unknown): x is Game => {
  const g = x as Game | null
  return (
    !!g &&
    typeof g.id === 'string' &&
    /^[a-z0-9]{4,40}$/.test(g.id) &&
    Object.hasOwn(GAMES, g.jeu) &&
    Number.isFinite(g.maj) &&
    Number.isFinite(g.cree) &&
    (g.titre == null || typeof g.titre === 'string') &&
    (g.cible == null || Number.isFinite(g.cible)) &&
    Number.isInteger(g.premier) &&
    (g.options == null || (Array.isArray(g.options) && g.options.every((o) => typeof o === 'string'))) &&
    (g.gagnant == null || (Number.isInteger(g.gagnant) && !!g.joueurs?.[g.gagnant])) &&
    Array.isArray(g.joueurs) &&
    g.joueurs.length > 0 &&
    g.joueurs.every((j) => j && typeof j.n === 'string' && Number.isInteger(j.c)) &&
    Array.isArray(g.manches) &&
    g.manches.every((m) => Array.isArray(m?.s) && m.s.length === g.joueurs.length && m.s.every(Number.isFinite))
  )
}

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

function saveLocal() {
  mergeStorage(readStorage<Saved>(KEY))
  writeStorage(KEY, { parties: { ...unknown, ...games }, sales: dirty, supp: deleted, base: synced })
  publish()
}

/* ---------- Changes made here ---------- */
/** False, with a message, when the user may only read this sheet. Every write goes through it. */
export function canWrite() {
  if (readOnly) toast('Vous pouvez consulter cette feuille, mais pas la modifier.')
  return !readOnly
}

export function saveGame(g: Game) {
  g.maj = Math.max(Date.now(), (g.maj || 0) + 1, (deleted[g.id] || 0) + 1)
  delete deleted[g.id]
  games[g.id] = g
  dirty[g.id] = 1
  saveLocal()
  push(g.id)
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
  dirty[id] = 1
  saveLocal()
  push(id)
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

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

/* ---------- Copy to another device ---------- */
export const exportGames = () => JSON.stringify({ parties: games })

/** Returns the number of games added or updated, or -1 when the text holds none. */
export function importGames(text: string): number {
  let x: Saved | null
  try {
    x = JSON.parse(text)
  } catch {
    return -1
  }
  const found = Object.values(x?.parties || {}).filter(validGame)
  let added = 0
  for (const g of found) {
    if (games[g.id]?.maj >= g.maj) continue
    // Pasting back a game deleted here restores it
    if (deleted[g.id] >= g.maj) g.maj = deleted[g.id] + 1
    delete deleted[g.id]
    games[g.id] = g
    dirty[g.id] = 1
    added++
  }
  saveLocal()
  pushAll()
  return found.length ? added : -1
}

/* ---------- Shared database (claude.ai artifact only) ---------- */
// Brings an online version into this device. Returns true when something changed here.
function reconcile(id: string, remote: Remote): boolean {
  const local = games[id],
    known = local?.maj || deleted[id] || 0
  if ('suppr' in remote && remote.suppr) {
    if (!(remote.maj > known)) return false
    delete games[id]
    delete dirty[id]
    delete synced[id]
    deleted[id] = remote.maj
    return !!local
  }
  if (!validGame(remote)) return false
  const copy = structuredClone(remote)
  if (!local || !dirty[id]) {
    if (local && remote.maj === known) synced[id] = copy
    if (!(remote.maj > known)) return false
    games[id] = copy
    synced[id] = structuredClone(remote)
    delete deleted[id]
    delete dirty[id]
    return true
  }
  // Unsent changes here: merge, unless this is the version we started from or our own write coming back
  if (remote.maj === synced[id]?.maj || remote.maj === sent[id]) return false
  const { game, conflict } = mergeGame(local, remote, synced[id])
  games[id] = game
  synced[id] = copy
  if (conflict) {
    saveGame({ ...structuredClone(local), id: newId(), titre: gameName(local) + ' (autre version)' })
    toast('Deux appareils ont noté des manches différentes : les deux versions sont gardées.')
  }
  return true
}

async function push(id: string, attempt = 0) {
  if (!db || cloud !== 'ok' || busy[id] || !dirty[id] || readOnly) return
  busy[id] = true
  let again = false
  try {
    const ref = db.doc('parties/' + id),
      snap = await ref.get()
    if (snap.exists && reconcile(id, snap.data() as unknown as Remote)) saveLocal()
    const g = games[id],
      v = g ? g.maj : deleted[id]
    if (v && dirty[id]) {
      const body = g ? structuredClone(g) : { suppr: true, maj: v }
      sent[id] = v
      await ref.set(body)
      if (g) synced[id] = body as Game
      else delete synced[id]
      if ((games[id]?.maj || deleted[id]) === v) delete dirty[id]
      else again = true
      saveLocal()
    }
  } catch (e) {
    if ((e as { code?: string })?.code === 'invalid_argument') {
      readOnly = true
      canWrite()
    } else if (attempt < 5) setTimeout(() => push(id, attempt + 1), 1500 * 2 ** attempt)
    else toast('Pas de connexion : le score reste noté sur cet appareil.')
  }
  busy[id] = false
  if (again) push(id)
}
const pushAll = () => Object.keys(dirty).forEach((id) => push(id))

function receive(s: ClaudeSnapshot) {
  const seen: ById<1> = {}
  let changed = false
  for (const d of s.docs) {
    const r = d.data()
    if (!r) continue
    seen[d.id] = 1
    if (reconcile(d.id, r as unknown as Remote)) changed = true
  }
  if (!s.metadata.fromCache) {
    if (cloud !== 'ok') {
      cloud = 'ok'
      changed = true
    }
    // A game missing online is never erased here: it is sent again, like every change not sent yet.
    for (const id in games) if (!seen[id]) dirty[id] = 1
    pushAll()
  }
  if (changed) saveLocal()
}

function setCloudAbsent() {
  cloud = 'absent'
  publish()
}

async function connect() {
  setTimeout(() => {
    if (cloud === 'attente') setCloudAbsent()
  }, 10000)
  try {
    db = (await window.claude?.use?.('db')) || null
  } catch {}
  if (!db) return setCloudAbsent()
  db.collection('parties').onSnapshot(receive, () => {
    setCloudAbsent()
    toast('Synchronisation interrompue : les scores restent sur cet appareil.')
  })
}

/** Reads the games of this device. To call once, before the first render. */
export function loadGames() {
  const x = readStorage<Saved>(KEY)
  mergeStorage(x)
  dirty = x.sales || {}
  saveLocal()
}

/** Follows the other tabs and the shared database. */
export function startSync() {
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    mergeStorage(readStorage<Saved>(KEY))
    publish()
  })
  addEventListener('online', pushAll)
  connect()
}
