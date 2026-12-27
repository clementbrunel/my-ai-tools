/** An origami crane. */
export const Crane = ({ color }: { color: string }) => (
  <svg viewBox="0 0 120 84" aria-hidden="true">
    <path d="M44 48L22 2L66 38z" fill={color} />
    <path d="M44 48L22 2L66 38z" fill="#0004" />
    <path d="M36 54L2 40L46 62z" fill={color} />
    <path d="M36 54L2 40L46 62z" fill="#fff5" />
    <path d="M34 54L62 36L88 54L60 74z" fill={color} />
    <path d="M34 54L88 54L60 74z" fill="#0003" />
    <path d="M50 48L78 0L82 52z" fill={color} />
    <path d="M50 48L78 0L66 50z" fill="#fff6" />
    <path d="M76 52L102 20L108 30L88 58z" fill={color} />
    <path d="M102 20L118 32L106 32z" fill={color} />
    <path d="M102 20L118 32L106 32z" fill="#0004" />
    <path d="M76 52L102 20L104 25L84 56z" fill="#fff5" />
  </svg>
)

interface FoldsProps {
  y: number
  height: number
  step: number
  light: string
  dark: string
}
const Folds = ({ y, height, step, light, dark }: FoldsProps) =>
  Array.from({ length: Math.ceil(900 / step) + 1 }, (_, i) => {
    const x = i * step - step / 2,
      middle = x + step / 2,
      end = x + step
    return (
      <g key={i}>
        <path d={`M${x} ${y + height}L${middle} ${y}V300H${x}z`} fill={light} />
        <path d={`M${end} ${y + height}L${middle} ${y}V300H${end}z`} fill={dark} />
      </g>
    )
  })

export const PaperSea = () => (
  <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="900" height="300" fill="var(--sky1)" />
    <circle cx="560" cy="84" r="46" fill="var(--sun)" />
    <path d="M514 84A46 46 0 0 0 606 84z" fill="var(--sun2)" />
    <Folds y={168} height={34} step={150} light="var(--far)" dark="var(--far2)" />
    <Folds y={192} height={26} step={100} light="var(--near)" dark="var(--near2)" />
  </svg>
)
