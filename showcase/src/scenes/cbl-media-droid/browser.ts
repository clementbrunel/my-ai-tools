import { COLS, folders, rootFiles, type MediaFile } from './data'

export type Key = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'

/** What the TV shows: a folder grid (`viewing` null) or one file full screen. */
export interface TvState {
  /** Index of the open folder, null at the root of the drive. */
  folder: number | null
  selected: number
  viewing: number | null
  playing: boolean
}

export type TvAction = { key: Key } | { open: number }

export const initialTv: TvState = { folder: null, selected: 0, viewing: null, playing: false }

export const filesOf = (s: TvState): MediaFile[] => (s.folder === null ? rootFiles : folders[s.folder].files)
/** Folders only exist at the root; they come before the files in the grid. */
export const folderCount = (s: TvState) => (s.folder === null ? folders.length : 0)

function open(s: TvState, index: number): TvState {
  const offset = folderCount(s)
  return index < offset
    ? { ...initialTv, folder: index }
    : { ...s, selected: index, viewing: index - offset, playing: false }
}

function viewerKey(s: TvState, viewing: number, key: Key): TvState {
  const files = filesOf(s)
  if (key === 'back') return s.playing ? { ...s, playing: false } : { ...s, viewing: null, selected: folderCount(s) + viewing }
  if (key === 'ok') return files[viewing].video ? { ...s, playing: !s.playing } : s
  const next = viewing + ({ left: -1, right: 1, up: 0, down: 0 })[key]
  return s.playing || !files[next] ? s : { ...s, viewing: next }
}

function gridKey(s: TvState, key: Key): TvState {
  const last = folderCount(s) + filesOf(s).length - 1
  const i = s.selected
  switch (key) {
    case 'ok': return open(s, i)
    case 'back': return s.folder === null ? s : { ...initialTv, selected: s.folder }
    case 'left': return i % COLS ? { ...s, selected: i - 1 } : s
    case 'right': return i % COLS < COLS - 1 && i < last ? { ...s, selected: i + 1 } : s
    case 'up': return i >= COLS ? { ...s, selected: i - COLS } : s
    case 'down': return Math.floor(i / COLS) < Math.floor(last / COLS) ? { ...s, selected: Math.min(i + COLS, last) } : s
  }
}

/** Same keys as the app: arrows move, OK opens or plays, Back goes up one level. */
export function tvReducer(s: TvState, action: TvAction): TvState {
  if ('open' in action) return open(s, action.open)
  return s.viewing === null ? gridKey(s, action.key) : viewerKey(s, s.viewing, action.key)
}
