/** A cheerful card, face up on its owner's pile. */
export const CardFace = ({ color, index }: { color: string; index: number }) => (
  <svg viewBox="0 0 90 112" aria-hidden="true">
    <g transform={`rotate(${index % 2 ? 6 : -6} 45 60)`}>
      <rect
        x="22"
        y="8"
        width="60"
        height="88"
        rx="9"
        fill={color}
        stroke="#2a0f3d"
        strokeWidth="3"
        transform="rotate(9 45 96)"
      />
      <rect x="13" y="10" width="62" height="90" rx="9" fill="#fff4dc" stroke="#2a0f3d" strokeWidth="3" />
      <rect x="20" y="17" width="48" height="76" rx="5" fill={color} />
      <path
        d="M44 24l5.500 11.500l12.500 1.700l-9 8.800l2.200 12.500l-11.200 -6l-11.200 6l2.200 -12.500l-9 -8.800l12.500 -1.700z"
        fill="#fff4dc"
      />
      <circle cx="35" cy="68" r="3.600" fill="#2a0f3d" />
      {index % 3 === 1 ? (
        <path d="M49 69q4 -5 8 0" stroke="#2a0f3d" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <circle cx="53" cy="68" r="3.600" fill="#2a0f3d" />
      )}
      <path d="M33 76q11 13 22 0z" fill="#2a0f3d" />
    </g>
  </svg>
)

const RAYS = 28
const ray = (i: number) => {
  const at = (k: number) => {
    const a = (k / RAYS) * 2 * Math.PI
    return `${(450 + 900 * Math.cos(a)).toFixed(1)} ${(230 + 900 * Math.sin(a)).toFixed(1)}`
  }
  return `M450 230L${at(i)}L${at(i + 1)}z`
}
const BULBS = Array.from({ length: 23 }, (_, i) => 10 + i * 40)

/** The rays and light bulbs of a fairground stage. */
export const Stage = () => (
  <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="900" height="300" fill="var(--sky1)" />
    <path d={Array.from({ length: RAYS / 2 }, (_, i) => ray(i * 2)).join('')} fill="var(--sky2)" />
    <circle cx="450" cy="230" r="120" fill="var(--sun)" />
    <path d="M0 0H900V22H0z" fill="var(--bg)" />
    {BULBS.map((x) => (
      <circle key={x} cx={x} cy="22" r="7" fill="var(--bulb)" stroke="var(--bg)" strokeWidth="3" />
    ))}
  </svg>
)
