import { createState } from './state'

/** False once the browser refused to save something. */
export const storageOk = createState(true)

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
    if (storageOk.get()) storageOk.set(false)
  }
}
