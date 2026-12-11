import { useId, useMemo, useState } from 'react'
import type { Lang } from '../../apps'
import { COAST, bandColor, dungeons, fits, txt, zones } from './data'
import { cells, toPath } from './voronoi'
import './LevelMap.css'

const W = 100
const H = 200
// cadrage : on coupe le haut (Quel'Thalas, hors jeu) pour que le bord du dessin ne se voie pas
const VIEW = '2 30 96 164'

/** Carte dessinée des Royaumes de l'Est : le curseur « mon niveau » allume les zones et les donjons à ta portée. */
export default function LevelMap({ lang }: { lang: Lang }) {
  const t = txt[lang]
  const [level, setLevel] = useState(24)
  const clipId = useId().replace(/:/g, '')
  const regions = useMemo(() => cells(zones.map((z) => [z.x, z.y]), W, H).map(toPath), [])
  const open = zones.filter((z) => fits(z, level))
  const openDungeons = dungeons.filter((d) => fits(d, level))
  const zoneOf = (id: number) => zones.find((z) => z.id === id)!

  return (
    <div className="stage forever-card">
      <svg className="forever-map" viewBox={VIEW} role="img" aria-label={`${t.region} : ${t.zones(open.length)}`}>
        <defs>
          <clipPath id={`coast-${clipId}`}><path d={COAST} /></clipPath>
          <radialGradient id={`glow-${clipId}`}>
            <stop offset="0" stopColor="#fff7d6" stopOpacity=".95" />
            <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* mer : hachures légères */}
        <g className="sea" aria-hidden="true">
          {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M-5 ${30 + i * 5} q 10 -2 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0`} />)}
        </g>

        <path className="coast-shadow" d={COAST} transform="translate(1.2 1.6)" aria-hidden="true" />
        <g clipPath={`url(#coast-${clipId})`}>
          <path d={COAST} className="land" />
          {zones.map((z, i) => {
            const on = fits(z, level)
            return (
              <path key={z.id} d={regions[i]} className={`region${on ? ' on' : ''}`}
                style={{ ['--band' as string]: bandColor(z.min) }} />
            )
          })}
        </g>
        <path className="coast" d={COAST} />

        {open.map((z) => (
          <g key={z.id} className="zone-label">
            <circle cx={z.x} cy={z.y} r="7" fill={`url(#glow-${clipId})`} />
            <text x={z.x} y={z.y - 1.5}>{z.name[lang]}</text>
            <text x={z.x} y={z.y + 2.6} className="lv">{z.min}-{z.max}</text>
          </g>
        ))}
        {openDungeons.map((d, i) => {
          const z = zoneOf(d.zone)
          const x = z.x + 2 + (i % 2) * 3
          const y = z.y + 6
          return <rect key={d.name.fr} className="dungeon" x={x - 1.6} y={y - 1.6} width="3.2" height="3.2" transform={`rotate(45 ${x} ${y})`} />
        })}
      </svg>

      <div className="forever-side">
        <p className="forever-region">{t.region}</p>
        <label className="forever-level">
          <span>{t.level}</span>
          <output>{level}</output>
          <input type="range" min={1} max={60} value={level} onChange={(e) => setLevel(Number(e.target.value))} />
        </label>
        <p className="forever-count">{t.zones(open.length)}</p>
        <p className="forever-sub">{t.dungeons}</p>
        {openDungeons.length ? (
          <ul className="forever-dungeons">
            {openDungeons.map((d) => (
              <li key={d.name.fr}><i aria-hidden="true" /><b>{d.name[lang]}</b><span>{d.min}-{d.max}</span></li>
            ))}
          </ul>
        ) : <p className="forever-none">{t.none}</p>}
      </div>
    </div>
  )
}
