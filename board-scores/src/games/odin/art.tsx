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
  const id = useId()
  return (
    <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop style={{ stopColor: 'var(--sky1)' }} />
          <stop offset=".62" style={{ stopColor: 'var(--sky2)' }} />
        </linearGradient>
      </defs>
      <rect width="900" height="300" fill={`url(#${id})`} />
      <path d="M0 60Q200 0 420 60T900 40V62Q680 90 430 84T0 92z" fill="var(--aur)" opacity=".35" />
      <path d="M200 110Q420 60 900 100V112Q500 90 200 122z" fill="var(--aur)" opacity=".3" />
      <circle cx="520" cy="96" r="44" fill="var(--sun)" />
      <path
        d="M0 200V130Q60 70 110 60Q170 90 220 150Q290 100 330 92Q400 120 450 190zM500 200Q590 120 640 84Q700 100 740 140Q800 90 900 70V200z"
        fill="var(--far)"
      />
      <path
        d="M110 60Q82 66 62 86L88 82L102 96L124 80L146 82Q126 66 110 60zM640 84L612 106L636 102L650 112L676 98Q656 86 640 84z"
        fill="var(--snow)"
      />
      <path
        d="M0 210V170Q90 120 190 172Q260 196 330 210zM600 210Q700 140 790 150Q850 140 900 120V210z"
        fill="var(--near)"
      />
    </svg>
  )
}

export const Sea = () => (
  <div className="sea">
    <svg viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 14V8Q12 0 25 8T50 8T75 8T100 8T125 8T150 8T175 8T200 8T225 8T250 8T275 8T300 8T325 8T350 8T375 8T400 8V14z" />
    </svg>
  </div>
)
