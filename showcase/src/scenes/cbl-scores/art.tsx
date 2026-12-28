// Drawings copied from board-scores/src/games/{odin,seasalt}/art.tsx, with their light theme colours.
import { useId } from 'react'

const BEARDS = ['#c8622a', '#e9c46a', '#6b4229', '#d9d4cc', '#30282a', '#a8432f']
const SHORT_BEARD = 'M46 62q5 5 19 3q14 2 19 -3q3 22 -19 28q-22 -6 -19 -28z'
const LONG_BEARD = 'M46 62q5 5 19 3q14 2 19 -3q3 32 -19 36q-22 -4 -19 -36z'

/** A viking on their longship. */
export function Viking({ color, index }: { color: string; index: number }) {
  const beard = BEARDS[index % 6]
  return (
    <svg viewBox="0 0 130 124" aria-hidden="true">
      <path d="M64 8v52" stroke="#5b3620" strokeWidth="5" />
      <path d="M30 12q34 -10 68 0q8 22 0 44q-34 -9 -68 0q-8 -22 0 -44z" fill="#fff6e3" />
      <path
        d="M47 8.500q-7 22 0 44l12 -1.500q-5 -22 0 -44zM81 8.500l-12 -1.500q5 22 0 44l12 1.500q7 -22 0 -44z"
        fill={color}
      />
      <path d="M42 100q0 -28 23 -28t23 28z" fill={color} />
      <path d="M65 72q23 0 23 28h-12q0 -20 -11 -28z" fill="#0003" />
      <path d="M46 52q-14 -2 -14 -17q9 9 18 8zM84 52q14 -2 14 -17q-9 9 -18 8z" fill="#fff3d6" stroke="#0004" />
      <ellipse cx="65" cy="61" rx="18" ry="16" fill="#f3b98d" />
      {index % 3 === 1 && <path d="M45 62v26M85 62v26" stroke={beard} strokeWidth="7" strokeLinecap="round" />}
      <path d={index % 2 ? SHORT_BEARD : LONG_BEARD} fill={beard} />
      <path d="M58 71q7 5 14 0" stroke="#5a2418" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="65" cy="64" r="4.500" fill="#e2966b" />
      <circle cx="58" cy="58" r="2.600" fill="#1d1a16" />
      <circle cx="72" cy="58" r="2.600" fill="#1d1a16" />
      <path d="M45 54q0 -22 20 -22t20 22q-20 -6 -40 0z" fill="#9fb0b8" />
      <path d="M65 32q20 0 20 22l-9 -2q0 -14 -11 -20z" fill="#0002" />
      <path d="M44 55q21 -8 42 0v-6q-21 -7 -42 0z" fill="#5f7078" />
      <path
        d="M8 74q-4 -14 7 -19q-3 8 3 14q5 18 22 20h50q17 -2 20 -22q-1 -10 4 -15l13 2q4 4 1 8l-9 2q-1 34 -24 52q-31 10 -62 0q-22 -14 -25 -42z"
        fill="#8a4f2a"
      />
      <path d="M13 96q50 14 102 -4q-6 14 -20 24q-31 10 -62 0q-14 -8 -20 -20z" fill="#5d3219" />
      <circle cx="121" cy="56" r="1.800" fill="#fff" />
      {[40, 65, 90].map((x) => (
        <g key={x}>
          <circle cx={x} cy="97" r="11" fill={color} stroke="#ffe7b0" strokeWidth="2.500" />
          <circle cx={x} cy="97" r="3.500" fill="#ffe7b0" />
        </g>
      ))}
    </svg>
  )
}

export function Fjord() {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#ff8a4c" />
          <stop offset=".62" stopColor="#ffdf94" />
        </linearGradient>
      </defs>
      <rect width="900" height="300" fill={`url(#${id})`} />
      <circle cx="520" cy="96" r="44" fill="#fff3c4" />
      <path
        d="M0 200V130Q60 70 110 60Q170 90 220 150Q290 100 330 92Q400 120 450 190zM500 200Q590 120 640 84Q700 100 740 140Q800 90 900 70V200z"
        fill="#c9716a"
      />
      <path
        d="M110 60Q82 66 62 86L88 82L102 96L124 80L146 82Q126 66 110 60zM640 84L612 106L636 102L650 112L676 98Q656 86 640 84z"
        fill="#ffe9d6"
      />
      <path
        d="M0 210V170Q90 120 190 172Q260 196 330 210zM600 210Q700 140 790 150Q850 140 900 120V210z"
        fill="#7d4358"
      />
    </svg>
  )
}

export const Sea = () => (
  <div className="scores-sea">
    <svg viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 14V8Q12 0 25 8T50 8T75 8T100 8T125 8T150 8T175 8T200 8T225 8T250 8T275 8T300 8T325 8T350 8T375 8T400 8V14z" />
    </svg>
  </div>
)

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
    <rect width="900" height="300" fill="#ffe3d3" />
    <circle cx="560" cy="84" r="46" fill="#fff" />
    <path d="M514 84A46 46 0 0 0 606 84z" fill="#ffd0b8" />
    <Folds y={168} height={34} step={150} light="#8fd0dc" dark="#6fb9c9" />
    <Folds y={192} height={26} step={100} light="#3f93ad" dark="#2f7d97" />
  </svg>
)
