import { hideToast, toastState } from '../core/toast'

export function Toast() {
  const message = toastState.use()
  return (
    <div id="toast" role="status" hidden={!message}>
      <span>{message?.text}</span>
      {message?.undo && (
        <button
          onClick={() => {
            hideToast()
            message.undo!()
          }}
        >
          Annuler
        </button>
      )}
    </div>
  )
}
