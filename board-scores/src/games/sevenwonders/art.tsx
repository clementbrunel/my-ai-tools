import type { ReactNode } from 'react'

const STONE = '#f7e8c6'
const SHADE = '#0000002e'

const columns = (xs: number[], y: number, height: number) =>
  xs.map((x) => <path key={x} d={`M${x} ${y}h5v${height}h-5z`} fill={STONE} />)

type Drawing = (color: string) => ReactNode

const pyramid: Drawing = (color) => (
  <>
    <path d="M3 80L40 16L77 80z" fill={STONE} />
    <path d="M40 16L77 80H50z" fill={SHADE} />
    <path d="M40 16L52 37H28z" fill={color} />
    <path d="M12 64h56M21 49h38" />
    <path d="M34 80v-9h12v9z" fill="#2a2140" />
  </>
)

const colossus: Drawing = (color) => (
  <>
    <path d="M8 80v-9h20v9zM52 80v-9h20v9z" fill={STONE} />
    <path d="M30 46L15 71h9L40 53L56 71h9L50 46z" fill={STONE} />
    <path d="M28 27h24l1 23q-13 7 -26 0z" fill={color} />
    <path d="M51 27L61 12l5 3L56 35zM29 27L18 40l5 5L32 36z" fill={STONE} />
    <path d="M59 12q-3 -6 4 -12q8 7 4 14z" fill="#ff8a2b" />
    <path d="M31 12L28 5l6 3l1 -7l5 5l5 -5l1 7l6 -3l-3 7z" fill="#f2b820" />
    <circle cx="40" cy="17" r="8" fill={STONE} />
  </>
)

const lighthouse: Drawing = (color) => (
  <>
    <path d="M14 80v-8h52v8z" fill={STONE} />
    <path d="M22 72L26 45h28l4 27z" fill={STONE} />
    <path d="M29 45l2 -20h18l2 20z" fill={color} />
    <path d="M24 45h32v-4H24zM28 25h24v-4H28z" fill={STONE} />
    <path d="M44 45l5 -20h-4l6 20zM46 72V45h8l4 27z" fill={SHADE} stroke="none" />
    <path d="M34 21q-5 -9 6 -20q11 11 6 20z" fill="#ff8a2b" />
    <path d="M36 72V60q4 -5 8 0v12z" fill="#2a2140" />
  </>
)

const temple: Drawing = (color) => (
  <>
    <path d="M4 80v-6h72v6zM9 74v-5h62v5z" fill={STONE} />
    <path d="M14 69V38h52v31z" fill="#8c6d4b" />
    {columns([12, 24.5, 37.5, 50.5, 63], 38, 31)}
    <path d="M8 38v-6h64v6z" fill={STONE} />
    <path d="M6 32L40 11L74 32z" fill={color} />
    <circle cx="40" cy="24" r="4" fill={STONE} />
  </>
)

const statue: Drawing = (color) => (
  <>
    <path d="M10 80v-8h60v8z" fill={STONE} />
    <path d="M20 72V22h40v50z" fill="#c58b3c" />
    <path d="M26 72V54l4 -22h20l4 22v18z" fill={STONE} />
    <path d="M30 32h12L54 56v16H42V56L27 46z" fill={color} />
    <path d="M33 20q0 -11 7 -11t7 11l-2 9q-5 5 -10 0z" fill={STONE} />
    <path d="M33 21q7 5 14 0l-2 9q-5 6 -10 0z" fill="#efe9df" />
    <path d="M32 14q8 -8 16 0" stroke="#3f8f4a" strokeWidth="4" />
    <path d="M66 72V12" stroke="#7a5320" strokeWidth="3" />
    <circle cx="66" cy="11" r="4" fill="#f2b820" />
  </>
)

const gardens: Drawing = (color) => (
  <>
    <path d="M4 80V60h72v20zM15 60V40h50v20zM27 40V22h26v18z" fill={STONE} />
    <path d="M10 80V70q5 -6 10 0v10zM60 80V70q5 -6 10 0v10z" fill="#2a2140" />
    <path d="M33 80V22h14v58z" fill={color} />
    <path
      d="M2 60q4 -8 9 -4q5 -6 9 0q4 -4 8 4l-5 8l-4 -5l-5 9l-5 -8l-4 5zM52 60q4 -8 9 -4q5 -6 9 0q5 -4 8 4l-4 7l-5 -5l-5 9l-4 -8l-5 5z"
      fill="#3f8f4a"
    />
    <path d="M13 40q5 -8 9 -3q5 -4 9 3l-5 7l-4 -4l-5 6zM49 40q5 -7 9 -3q5 -5 9 3l-4 8l-5 -5l-5 4z" fill="#56a85a" />
    <path d="M24 22q2 -9 8 -8q2 -9 9 -7q7 -2 8 6q6 0 7 9z" fill="#3f8f4a" />
  </>
)

const mausoleum: Drawing = (color) => (
  <>
    <path d="M8 80V58h64v22z" fill={STONE} />
    <path d="M8 66v-8h64v8z" fill={color} />
    <path d="M16 58V38h48v20z" fill="#8c6d4b" />
    {columns([14, 25.5, 37.5, 49.5, 61], 38, 20)}
    <path d="M10 38v-5h60v5zM17 33v-5h46v5zM24 28v-5h32v5zM31 23v-5h18v5z" fill={STONE} />
    <path d="M35 18V9h10v9z" fill={color} />
  </>
)

const WONDERS = [pyramid, colossus, lighthouse, temple, statue, gardens, mausoleum]

/** One of the seven wonders of the ancient world for each player. */
export const Wonder = ({ color, index }: { color: string; index: number }) => (
  <svg viewBox="-1 -1 82 82" aria-hidden="true">
    <g fill="none" stroke="#2a2140" strokeWidth="1.600" strokeLinejoin="round">
      {WONDERS[index % WONDERS.length](color)}
    </g>
  </svg>
)

const Palm = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-3 0Q2 -30 -2 -58h5Q8 -30 5 0z" fill="var(--trunk)" />
    <path
      d="M0 -58Q-18 -78 -36 -56Q-18 -64 0 -58Q-26 -60 -30 -36Q-18 -52 0 -58Q18 -78 38 -56Q18 -64 0 -58Q26 -60 32 -36Q18 -52 0 -58Q-6 -76 4 -86Q10 -72 0 -58z"
      fill="var(--palm)"
    />
  </g>
)

export const Desert = () => (
  <svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="900" height="300" fill="var(--sky1)" />
    <circle cx="450" cy="120" r="112" fill="var(--halo)" />
    <circle cx="450" cy="120" r="70" fill="var(--sun)" />
    <path d="M0 190Q150 130 330 176T640 160T900 178V300H0z" fill="var(--far)" />
    <path d="M0 214Q220 176 430 212T900 200V300H0z" fill="var(--near)" />
    <Palm x={60} y={216} size={1.1} />
    <Palm x={318} y={212} size={0.7} />
    <Palm x={606} y={210} size={0.8} />
    <Palm x={842} y={210} size={1.15} />
  </svg>
)
