interface SignButtonProps {
  player: string
  value: string
  input: string // id of the field, which keeps the focus
  onChange: (value: string) => void
}

/** Changes the sign of a number: phone keypads have no minus key. */
export const SignButton = ({ player, value, input, onChange }: SignButtonProps) => (
  <button
    type="button"
    className="line"
    aria-label={`Changer le signe pour ${player}`}
    onClick={(e) => {
      e.preventDefault()
      onChange(value.startsWith('-') ? value.slice(1) : '-' + value)
      document.getElementById(input)?.focus()
    }}
  >
    ±
  </button>
)
