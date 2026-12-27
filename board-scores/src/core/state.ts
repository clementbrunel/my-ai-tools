import { useSyncExternalStore } from 'react'

/** A value shared outside React. */
export function createState<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  const subscribe = (f: () => void) => {
    listeners.add(f)
    return () => void listeners.delete(f)
  }
  const get = () => value
  return {
    get,
    set(next: T) {
      value = next
      listeners.forEach((f) => f())
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}
