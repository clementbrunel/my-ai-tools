import { gameName } from '../games'
import { mergeGame } from './merge'
import { createState } from './state'
import { deleted, dirty, games, newId, onLocalChange, saveGame, saveLocal, synced } from './store'
import { toast } from './toast'
import type { Game } from './types'
import { validGame } from './valid-game'

/* The shared database of the claude.ai artifact. The « parties » collection must not change: it holds real games. */
interface Deleted {
  suppr: true
  maj: number
}
type Remote = Game | Deleted

export const cloudState = createState<'attente' | 'ok' | 'absent'>('attente')
let db: ClaudeDb | null = null,
  readOnly = false
const busy: Record<string, boolean> = {},
  sent: Record<string, number> = {}

/** False, with a message, when the user may only read this sheet. Every write goes through it. */
export function canWrite() {
  if (readOnly) toast('Vous pouvez consulter cette feuille, mais pas la modifier.')
  return !readOnly
}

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
    toast('Deux appareils ont modifié la partie chacun de leur côté : les deux versions sont gardées.')
  }
  return true
}

async function push(id: string, attempt = 0) {
  if (!db || cloudState.get() !== 'ok' || busy[id] || !dirty[id] || readOnly) return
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
export const pushAll = () => Object.keys(dirty).forEach((id) => push(id))

function receive(s: ClaudeSnapshot) {
  const seen: Record<string, 1> = {}
  let changed = false
  for (const d of s.docs) {
    const r = d.data()
    if (!r) continue
    seen[d.id] = 1
    if (reconcile(d.id, r as unknown as Remote)) changed = true
  }
  if (!s.metadata.fromCache) {
    if (cloudState.get() !== 'ok') cloudState.set('ok')
    // A game missing online is never erased here: it is sent again, like every change not sent yet.
    for (const id in games) if (!seen[id]) dirty[id] = 1
    pushAll()
  }
  if (changed) saveLocal()
}

/** Connects to the shared database, when there is one. */
export async function startSync() {
  addEventListener('online', pushAll)
  setTimeout(() => {
    if (cloudState.get() === 'attente') cloudState.set('absent')
  }, 10000)
  try {
    db = (await window.claude?.use?.('db')) || null
  } catch {}
  if (!db) return cloudState.set('absent')
  onLocalChange(push)
  db.collection('parties').onSnapshot(receive, () => {
    cloudState.set('absent')
    toast('Synchronisation interrompue : les scores restent sur cet appareil.')
  })
}
