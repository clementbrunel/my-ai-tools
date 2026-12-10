import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { load, save } from '../../lib/storage'
import data from './zones.json'
import { CONTINENTS, LEVEL_BANDS, MAP_H, MAP_W, NO_MAP, levelColor, mapUrl, type ContinentId } from './layout'
import './map.css'

interface Zone { id: number; name: string; min: number | null; max: number | null; type?: string; territory?: string; continent: string }
interface City { id: number; name: string; territory?: string; parent: number }
interface Instance { id: number; name: string; min: number | null; max: number | null; type?: string; territory?: string; parent: number | null }

const ZONES = data.zones as Zone[]
const CITIES = data.cities as City[]
const INSTANCES = data.instances as Instance[]

type Range = { min: number | null; max: number | null }
const levels = (o: Range) => (o.min == null ? '—' : o.min === o.max ? `${o.min}` : `${o.min}-${o.max}`)
const fits = (o: Range, lvl: number | null) =>
  lvl == null || o.min == null || (lvl >= o.min && lvl <= (o.max ?? o.min))
const wowhead = (id: number) => `https://www.wowhead.com/forever/zone=${id}`
const sortByLevel = (a: Range, b: Range) => (a.min ?? 0) - (b.min ?? 0) || (a.max ?? 0) - (b.max ?? 0)

function LevelInput({ level, setLevel }: { level: number | null; setLevel: (v: number | null) => void }) {
  return (
    <label className="map-level">
      Mon niveau
      <select value={level ?? ''} onChange={(e) => setLevel(e.target.value === '' ? null : Number(e.target.value))}>
        <option value="">Tous</option>
        {Array.from({ length: 60 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </label>
  )
}

function GameMap({ id, alt }: { id: number; alt: string }) {
  if (NO_MAP.has(id)) return <p className="mute map-none">Pas de carte disponible pour cette instance.</p>
  return (
    <a className="map-img" href={mapUrl(id)} target="_blank" rel="noreferrer" title="Ouvrir la carte en grand">
      <img src={mapUrl(id)} alt={alt} width={MAP_W} height={MAP_H} loading="lazy" />
    </a>
  )
}

export default function MapPage() {
  const { '*': rest = '' } = useParams()
  const [, zoneParam, instParam] = rest.split('/') // zone/<id>/<instanceId>
  const zone = ZONES.find((z) => String(z.id) === zoneParam)
  const instance = INSTANCES.find((i) => String(i.id) === instParam)
  const [level, setLevel] = useState<number | null>(load<number>('map:level'))
  useEffect(() => { save('map:level', level) }, [level])

  if (zone && instance) return <InstanceView zone={zone} instance={instance} level={level} />
  if (zone) return <ZoneView zone={zone} level={level} setLevel={setLevel} />
  return <ContinentView level={level} setLevel={setLevel} />
}

function ContinentView({ level, setLevel }: { level: number | null; setLevel: (v: number | null) => void }) {
  const navigate = useNavigate()
  const [continent, setContinent] = useState<ContinentId>(load<ContinentId>('map:continent') ?? 'ek')
  const cont = CONTINENTS[continent]
  const full = [...cont.crop] as [number, number, number, number]
  const [view, setView] = useState(full)
  const anim = useRef(0)

  useEffect(() => { save('map:continent', continent); setView([...CONTINENTS[continent].crop]) }, [continent])
  useEffect(() => () => cancelAnimationFrame(anim.current), [])

  const zones = ZONES.filter((z) => z.continent === continent && cont.pins[z.id])
  const ids = new Set(zones.map((z) => z.id))
  const dungeons = INSTANCES.filter((i) => i.parent != null && ids.has(i.parent)).sort(sortByLevel)
  const pos = (id: number) => {
    const [px, py] = cont.pins[id]
    return [cont.crop[0] + (px / 100) * cont.crop[2], cont.crop[1] + (py / 100) * cont.crop[3]]
  }

  // Zoom vers la zone touchée, puis ouverture de sa carte.
  function open(id: number) {
    const go = () => navigate(`/carte/zone/${id}`)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
    const [x, y] = pos(id)
    const w = cont.crop[2] / 4, h = cont.crop[3] / 4
    const target = [x - w / 2, y - h / 2, w, h]
    const from = view
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 320)
      const e = k * k * (3 - 2 * k)
      setView(from.map((v, i) => v + (target[i] - v) * e) as typeof view)
      if (k < 1) anim.current = requestAnimationFrame(step)
      else go()
    }
    anim.current = requestAnimationFrame(step)
  }

  return (
    <>
      <h1>Carte du monde</h1>
      <p className="sub">Pastilles colorées par niveau. Touche une zone pour ouvrir sa carte et ses donjons.</p>
      <div className="map-controls">
        <nav className="tabs" aria-label="Continent">
          {(Object.keys(CONTINENTS) as ContinentId[]).map((c) => (
            <button key={c} className={`tab${c === continent ? ' active' : ''}`} onClick={() => setContinent(c)}>
              {CONTINENTS[c].name}
            </button>
          ))}
        </nav>
        <LevelInput level={level} setLevel={setLevel} />
      </div>

      <div className="map-layout">
      <div className="map-col">
      <div className="map-frame">
        <svg className="map" viewBox={view.join(' ')} role="img" aria-label={`Carte : ${cont.name}`}>
          <image href={cont.image} x={0} y={0} width={MAP_W} height={MAP_H} />
          {zones.map((z) => {
            const [x, y] = pos(z.id)
            const label = levels(z)
            const w = label.length * 6.2 + 10
            const insts = INSTANCES.filter((i) => i.parent === z.id)
            return (
              <g key={z.id} className={`pin-zone${fits(z, level) ? '' : ' dim'}`} role="button" tabIndex={0}
                aria-label={`${z.name}, niveau ${label}`} onClick={() => open(z.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(z.id) } }}>
                <rect x={x - w / 2} y={y - 8} width={w} height={16} rx={8} fill={levelColor(z.min)} />
                <text className="pin-lv" x={x} y={y + 3.8}>{label}</text>
                <text className="pin-name" x={x} y={y + 18}>{z.name}</text>
                {insts.length > 0 && (
                  <g aria-hidden="true">
                    {insts.map((i, k) => (
                      <rect key={i.id} className={`pin ${i.type === 'Raid' ? 'raid' : 'dungeon'}${fits(i, level) ? '' : ' off'}`}
                        x={x + w / 2 + 2 + k * 7} y={y - 9} width={5} height={5} rx={1}
                        transform={`rotate(45 ${x + w / 2 + 4.5 + k * 7} ${y - 6.5})`} />
                    ))}
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="map-legend" aria-label="Légende">
        {LEVEL_BANDS.map((b) => <span key={b.from}><i style={{ background: b.color }} />{b.from}-{b.to}</span>)}
        <span><i className="lg-pin dungeon" />Donjon</span>
        <span><i className="lg-pin raid" />Raid</span>
      </div>
      </div>

      <div className="list-col">
      <h2>Donjons et raids · {cont.name}</h2>
      <ul className="dungeon-list">
        {dungeons.map((i) => (
          <li key={i.id} className={fits(i, level) ? '' : 'off'}>
            <Link to={`/carte/zone/${i.parent}/${i.id}`}>
              <span className="dl-lv" style={{ background: levelColor(i.min) }}>{levels(i)}</span>
              <span className="dl-name">{i.name}<small>{i.type} · {ZONES.find((z) => z.id === i.parent)?.name}</small></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="sub map-source">
        Cartes et niveaux WoW Forever : <a href="https://www.wowhead.com/forever" target="_blank" rel="noreferrer">wowhead</a> (import du {data.importedAt}). Cartes © Blizzard Entertainment.
      </p>
      </div>
      </div>
    </>
  )
}

function ZoneView({ zone, level, setLevel }: { zone: Zone; level: number | null; setLevel: (v: number | null) => void }) {
  const cont = CONTINENTS[zone.continent as ContinentId]
  const cities = CITIES.filter((c) => c.parent === zone.id)
  const insts = INSTANCES.filter((i) => i.parent === zone.id).sort(sortByLevel)
  useEffect(() => { window.scrollTo(0, 0) }, [zone.id])
  return (
    <>
      <nav className="crumbs"><Link to="/carte">← {cont.name}</Link></nav>
      <div className="zone-head">
        <span className="dl-lv big" style={{ background: levelColor(zone.min) }}>{levels(zone)}</span>
        <div><h1>{zone.name}</h1><p className="sub">{zone.territory}{!fits(zone, level) && level != null ? ` · hors de ton niveau (${level})` : ''}</p></div>
      </div>
      <div className="zone-layout">
      <GameMap id={zone.id} alt={`Carte : ${zone.name}`} />
      <div className="zone-info">
      {cities.map((c) => <p key={c.id}>♜ Capitale : <b>{c.name}</b> ({c.territory})</p>)}
      <div className="zone-row">
        <h2>Donjons et raids</h2>
        <LevelInput level={level} setLevel={setLevel} />
      </div>
      {insts.length ? (
        <ul className="dungeon-list">
          {insts.map((i) => (
            <li key={i.id} className={fits(i, level) ? '' : 'off'}>
              <Link to={`/carte/zone/${zone.id}/${i.id}`}>
                <span className="dl-lv" style={{ background: levelColor(i.min) }}>{levels(i)}</span>
                <span className="dl-name">{i.name}<small>{i.type}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mute">Pas de donjon ni de raid dans cette zone.</p>}
      <p className="map-source"><a href={wowhead(zone.id)} target="_blank" rel="noreferrer">{zone.name} sur wowhead</a> (quêtes, PNJ, ressources)</p>
      </div>
      </div>
    </>
  )
}

function InstanceView({ zone, instance, level }: { zone: Zone; instance: Instance; level: number | null }) {
  useEffect(() => { window.scrollTo(0, 0) }, [instance.id])
  return (
    <>
      <nav className="crumbs">
        <Link to="/carte">{CONTINENTS[zone.continent as ContinentId].name}</Link> › <Link to={`/carte/zone/${zone.id}`}>{zone.name}</Link>
      </nav>
      <div className="zone-head">
        <span className="dl-lv big" style={{ background: levelColor(instance.min) }}>{levels(instance)}</span>
        <div><h1>{instance.name}</h1><p className="sub">{instance.type} · {zone.name}{!fits(instance, level) && level != null ? ` · hors de ton niveau (${level})` : ''}</p></div>
      </div>
      <GameMap id={instance.id} alt={`Carte : ${instance.name}`} />
      <p className="map-source"><a href={wowhead(instance.id)} target="_blank" rel="noreferrer">Boss et butin sur wowhead</a></p>
    </>
  )
}
