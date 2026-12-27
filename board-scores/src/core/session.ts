import { useSyncExternalStore } from 'react'
import { createState } from './state'
import { status } from './scoring'
import { readStorage, writeStorage } from './storage'
import { games } from './store'
import type { Entry, GameForm } from './types'

/* What is open and half typed: kept so that a reload, or a new version of the artifact, comes back to it. */
const ENTRY_KEY = 'feuille-scores-saisie'

interface Session {
  form: GameForm | null
  entry: Entry | null
}
interface SavedSession {
  form?: GameForm | null
  saisie?: Entry | null
  h?: string
}

const state = createState<Session>({ form: null, entry: null })
export const useSession = state.use
export const savedEntry = () => state.get().entry

const currentHash = () => {
  try {
    return decodeURIComponent(location.hash.slice(1))
  } catch {
    return ''
  }
}
const toSave = (): SavedSession => ({ form: state.get().form, saisie: state.get().entry, h: currentHash() })
const save = () => writeStorage(ENTRY_KEY, toSave())

export const setEntry = (entry: Entry | null) => {
  state.set({ ...state.get(), entry })
  save()
}
export const setForm = (form: GameForm | null) => {
  state.set({ ...state.get(), form })
  save()
}

/* Addresses: «  » home, « nouveau-<game> » page of a game, « p-<id> » a game in progress or finished. */
export const go = (hash: string) => void (location.hash = hash)
export const useHash = () =>
  useSyncExternalStore((f) => {
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, currentHash)

export function startSession(ready: () => void) {
  addEventListener('hashchange', () => (currentHash().startsWith('nouveau-') ? save() : setForm(null)))
  const start = (data: unknown) => {
    let d = (data || {}) as SavedSession
    if (!d.h && !d.saisie && !d.form) d = readStorage<SavedSession>(ENTRY_KEY)
    state.set({ form: d.form || null, entry: d.saisie || null })
    const g = games[d.h?.slice(2) ?? '']
    if (d.h && !location.hash && (d.h.startsWith('nouveau-') || (g && !status(g).over))) location.hash = d.h
    ready()
  }
  const hot = window.claude?.hot
  hot?.snapshot?.(toSave)
  if (hot?.ready) hot.ready(start)
  else start(hot?.data)
}
