import { createState } from './state'

export interface ToastMessage {
  text: string
  undo?: () => void
}

export const toastState = createState<ToastMessage | null>(null)
let timer: ReturnType<typeof setTimeout>

export const hideToast = () => toastState.set(null)

export function toast(text: string, undo?: () => void) {
  toastState.set({ text, undo })
  clearTimeout(timer)
  timer = setTimeout(hideToast, 7000)
}
