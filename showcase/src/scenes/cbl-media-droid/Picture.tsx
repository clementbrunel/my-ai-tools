import { useId, type ReactNode } from 'react'
import type { PictureKind } from './data'

const tree = (x: number, y: number, s: number) => <path key={x} d={`M${x} ${y - s * 2}l${s * 0.7} ${s * 2}h${-s * 1.4}Z`} fill="#2c5a58" />
const balloon = (x: number, y: number, s: number, fill: string) => (
  <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-10 0A10 10 0 1 1 10 0Q8 8 2 14H-2Q-8 8-10 0Z" fill={fill} /><path d="M-3.5-9.4Q-6 5-1 14H1Q6 5 3.5-9.4Z" fill="#fff" opacity=".55" /><path d="M-2 16h4v3h-4z" fill="#6b4426" />
  </g>
)

const drawings: Record<PictureKind, { sky: [string, string]; body: ReactNode }> = {
  sea: { sky: ['#7cc4ea', '#fbe8c6'], body: <>
    <path d="M0 52H160V90H0Z" fill="#1f86a6" /><path d="M0 52H160V60H0Z" fill="#4aa9bd" />
    <g className="mdroid-boat"><path d="M58 60H86L80 67H64Z" fill="#b8412f" /><path d="M73 58V28L87 58Z" fill="#fff" /><path d="M71 58V33L61 58Z" fill="#f3dcb0" /></g>
    <path d="M0 80Q50 70 100 81T160 78V90H0Z" fill="#efd39b" />
  </> },
  mountain: { sky: ['#4f7fc4', '#c5e3f2'], body: <>
    <path d="M70 70 116 24 162 70Z" fill="#6d7f9c" /><path d="M0 70 56 14 112 70Z" fill="#5d7090" /><path d="M56 14 70 28 62 26 56 32 49 27 42 28Z" fill="#fff" /><path d="M116 24 126 34 117 32 108 32Z" fill="#fff" />
    <path d="M0 66Q40 56 90 68T160 64V90H0Z" fill="#4d8a55" /><path d="M0 80Q60 70 160 82V90H0Z" fill="#2f6a43" />
  </> },
  balloons: { sky: ['#f59a6b', '#ffe2a8'], body: <>
    <path d="M0 74Q40 62 90 74T160 70V90H0Z" fill="#7fa65a" /><path d="M0 84Q70 74 160 84V90H0Z" fill="#557f45" />
    {balloon(34, 34, 1.3, '#d9483b')}{balloon(82, 24, 0.9, '#2d7fb8')}{balloon(124, 40, 1.1, '#8a4fa3')}
  </> },
  snow: { sky: ['#40557f', '#8fa5c8'], body: <>
    <circle cx="128" cy="18" r="7" fill="#fdf3cf" /><path d="M0 62Q50 48 100 60T160 56V90H0Z" fill="#a9bfd8" />
    {[tree(18, 78, 12), tree(44, 74, 9), tree(92, 76, 11), tree(120, 73, 8), tree(144, 79, 13)]}
    <path d="M0 78Q60 70 160 78V90H0Z" fill="#eef5fa" />
    {[[12, 14], [30, 30], [52, 12], [66, 38], [84, 20], [104, 40], [114, 10], [146, 34], [76, 56], [24, 48]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="#fff" />)}
  </> },
  flowers: { sky: ['#8ccbe6', '#fdf1cf'], body: <>
    <path d="M0 46Q50 36 100 46T160 42V90H0Z" fill="#8fb964" /><path d="M0 54H160V90H0Z" fill="#5f9a4b" />
    {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={(i * 37) % 160} cy={57 + i * 1.5} r={1.6 + i * 0.16} fill={['#e8453c', '#f7c332', '#fff', '#d873b5'][i % 4]} />)}
  </> },
  city: { sky: ['#8d7cc3', '#fbc0a8'], body: <>
    {[38, 30, 44, 26, 40, 34, 46, 30].map((y, i) => <path key={i} d={`M${i * 20} ${y}h19V90h-19Z`} fill="#8893b5" />)}
    {[56, 46, 60, 50, 44, 58].map((y, i) => <g key={i}><path d={`M${i * 27} ${y}h25V90h-25Z`} fill="#3f4a70" /><path d={`M${i * 27 + 5} ${y + 7}h4v4h-4zM${i * 27 + 15} ${y + 7}h4v4h-4zM${i * 27 + 15} ${y + 17}h4v4h-4z`} fill="#ffdf8c" /></g>)}
  </> },
}

/** Sample photo, drawn here (no image file). */
export default function Picture({ kind }: { kind: PictureKind }) {
  const id = useId().replace(/:/g, '')
  const { sky, body } = drawings[kind]
  return (
    <svg className="mdroid-pic" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={sky[0]} /><stop offset=".7" stopColor={sky[1]} /></linearGradient></defs>
      <path d="M0 0H160V90H0Z" fill={`url(#${id})`} />{body}
    </svg>
  )
}
