import { createState } from './state'

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>
}
const state = createState<InstallPrompt | null>(null)
export const useInstallPrompt = state.use

export function install() {
  const prompt = state.get()
  state.set(null)
  return prompt?.prompt()
}

// Installable only outside claude.ai, whose frame forbids service workers.
export function enableInstall() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    state.set(e as InstallPrompt)
  })
  if (import.meta.env.PROD && !window.claude && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {})
    navigator.storage?.persist?.().catch(() => {})
  }
}
