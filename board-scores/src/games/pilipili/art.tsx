const INK = '#2a0d12'

/** A chili pepper with a face, more or less at ease. */
export const Pepper = ({ color, index }: { color: string; index: number }) => (
  <svg viewBox="0 0 90 112" aria-hidden="true">
    <g transform={index % 2 ? 'matrix(-1 0 0 1 90 0)' : undefined}>
      <path
        d="M20 40C18 24 30 18 46 18S74 26 72 44C70 72 56 98 24 107C19 108 17 103 21 100C32 90 23 66 20 40z"
        fill={color}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M62 34Q66 58 50 80" stroke="#fff8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path
        d="M17 33Q18 14 42 13Q44 5 54 3L58 8Q51 10 51 14Q73 16 75 35L64 29L55 37L46 29L36 37L28 28z"
        fill="#3f9b3a"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <ellipse cx="35" cy="50" rx="6.500" ry="7.500" fill="#fff" stroke={INK} strokeWidth="2" />
      <ellipse cx="53" cy="50" rx="6.500" ry="7.500" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="36" cy="52" r="3" fill={INK} />
      <circle cx="52" cy="52" r="3" fill={INK} />
      {index % 3 === 1 ? (
        <path d="M36 67q4 -5 8 0t8 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M34 63q10 13 19 0z" fill={INK} />
      )}
    </g>
  </svg>
)

/** Burns higher with each Pili. */
export const Flame = () => (
  <svg className="flame" viewBox="0 0 80 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 100C-4 66 14 58 12 28C24 40 26 48 28 56C34 40 30 20 42 0C46 24 58 34 56 56C62 48 62 40 66 30C78 56 84 74 76 100z" fill="#e5341d" />
    <path d="M14 100C10 78 22 72 24 56C32 66 32 72 34 76C40 62 38 50 44 36C48 56 54 62 52 76C56 70 58 66 60 60C70 76 70 88 66 100z" fill="#ffc22e" />
  </svg>
)

const zigzag = (y: number, step: number, height: number) =>
  `M0 ${y}` + Array.from({ length: 900 / step }, (_, i) => `l${step / 2} ${-height}l${step / 2} ${height}`).join('')

/** A burning sun between bands of zigzags. */
export const Sunset = () => (
  <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="900" height="300" fill="var(--sky)" />
    <circle cx="450" cy="190" r="150" fill="var(--halo)" />
    <circle cx="450" cy="190" r="104" fill="var(--sun)" />
    <path d="M0 0H900V16H0z" fill="var(--band)" />
    <path d={zigzag(16, 36, -20) + 'V0H0z'} fill="var(--band)" />
    <path d={zigzag(26, 36, -20)} fill="none" stroke="var(--thread)" strokeWidth="5" />
    <path d={zigzag(230, 90, 46) + 'V300H0z'} fill="var(--far)" />
    <path d={zigzag(250, 60, 28) + 'V300H0z'} fill="var(--near)" />
  </svg>
)
