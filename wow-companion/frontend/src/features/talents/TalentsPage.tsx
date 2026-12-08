import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CLASSES, type ClassId } from '../../lib/classes'
import { iconFallback, iconUrl } from '../../lib/icons'
import { TALENT_DATA } from './data'
import {
  MAX_LEVEL, addPoint, canAdd, canRemove, decodeBuild, emptyBuild, encodeBuild,
  pointsForLevel, removePoint, requiredLevel, totalPoints, treePoints,
} from './engine'
import type { Build, ClassTalents, Talent } from './types'
import './talents.css'

export default function TalentsPage() {
  const { '*': classParam } = useParams()
  const classId = (classParam && classParam in CLASSES ? classParam : null) as ClassId | null
  return classId ? <Calculator key={classId} classId={classId} /> : <ClassPicker />
}

function ClassPicker() {
  return (
    <>
      <h1>Calculateur de talents</h1>
      <p className="sub">Choisis une classe. Le build se partage par lien.</p>
      <div className="class-grid">
        {Object.values(CLASSES).map((c) => {
          const ready = c.id in TALENT_DATA
          return ready ? (
            <Link key={c.id} to={`/talents/${c.id}`} className="class-tile" style={{ '--cc': c.color } as React.CSSProperties}>
              <img src={iconUrl(c.icon)} onError={iconFallback} alt="" />{c.name}
            </Link>
          ) : (
            <span key={c.id} className="class-tile off" style={{ '--cc': c.color } as React.CSSProperties} title="Données à venir">
              <img src={iconUrl(c.icon)} onError={iconFallback} alt="" />{c.name}<small>à venir</small>
            </span>
          )
        })}
      </div>
    </>
  )
}

function Calculator({ classId }: { classId: ClassId }) {
  const cls = CLASSES[classId]
  const [data, setData] = useState<ClassTalents | null>(null)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [treeIdx, setTreeIdx] = useState(0)
  const [selected, setSelected] = useState<{ tree: number; talent: Talent } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const load = TALENT_DATA[classId]
    if (!load) { navigate('/talents', { replace: true }); return }
    load().then((m) => setData(m.default))
  }, [classId, navigate])

  const build: Build = useMemo(
    () => (data ? decodeBuild(data, params.get('b') ?? '') : []),
    [data, params],
  )

  if (!data) return <p className="sub">Chargement…</p>

  const budget = pointsForLevel(MAX_LEVEL)
  const spent = totalPoints(build)

  function update(next: Build) {
    const code = encodeBuild(data!, next)
    setParams(code ? { b: code } : {}, { replace: true })
  }

  function share() {
    navigator.clipboard?.writeText(location.href).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  const sel = selected
  const selRank = sel ? build[sel.tree]?.[sel.talent.id] ?? 0 : 0

  return (
    <>
      <h1 style={{ color: cls.color }}>Talents · {cls.name}</h1>
      {data.placeholder && (
        <p className="warn">Données d'exemple : les vrais arbres de WoW Forever ne sont pas encore intégrés.</p>
      )}
      {data.source && (
        <p className="sub tal-source">Arbres WoW Forever importés de <a href="https://www.wowhead.com/forever/talent-calc" target="_blank" rel="noreferrer">wowhead</a> le {data.importedAt}.</p>
      )}

      <div className="tal-bar">
        <span><b>{spent}</b> / {budget} points</span>
        <span>Niveau requis : <b>{requiredLevel(build)}</b></span>
        <span className="tal-split">{data.trees.map((t, i) => treePoints(build, i)).join(' / ')}</span>
        <button className="chip" onClick={() => update(emptyBuild(data))} disabled={spent === 0}>Réinitialiser</button>
        <button className="chip" onClick={share}>{copied ? 'Lien copié ✓' : 'Copier le lien'}</button>
        <Link className="chip" to="/talents">Autre classe</Link>
      </div>

      <nav className="tabs tal-tabs" aria-label="Arbres">
        {data.trees.map((t, i) => (
          <button key={t.id} className={`tab${i === treeIdx ? ' active' : ''}`} onClick={() => setTreeIdx(i)}>
            {t.name} ({treePoints(build, i)})
          </button>
        ))}
      </nav>

      <div className="trees">
        {data.trees.map((tree, ti) => {
          const rows = Math.max(...tree.talents.map((t) => t.row)) + 1
          return (
            <section key={tree.id} className={`tree${ti === treeIdx ? ' current' : ''}`} aria-label={tree.name}>
              <header><img src={iconUrl(tree.icon, 36)} onError={iconFallback} alt="" />{tree.name}<span>{treePoints(build, ti)}</span></header>
              <div className="grid" style={{ gridTemplateRows: `repeat(${rows}, var(--cell))` }}>
                {tree.talents.map((t) => {
                  const r = build[ti]?.[t.id] ?? 0
                  const state = r === t.maxRank ? 'max' : r > 0 ? 'some' : canAdd(data, build, ti, t, budget) ? 'open' : 'locked'
                  return (
                    <button
                      key={t.id}
                      className={`talent ${state}`}
                      style={{ gridRow: t.row + 1, gridColumn: t.col + 1 }}
                      aria-label={`${t.name}, rang ${r} sur ${t.maxRank}`}
                      onClick={() => { setSelected({ tree: ti, talent: t }); update(addPoint(data, build, ti, t)) }}
                      onContextMenu={(e) => { e.preventDefault(); setSelected({ tree: ti, talent: t }); update(removePoint(data, build, ti, t)) }}
                    >
                      <img src={iconUrl(t.icon)} onError={iconFallback} alt="" loading="lazy" />
                      <span className="rank">{r}/{t.maxRank}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
      <p className="sub tal-help">Clic : ajouter un point · Clic droit ou bouton « − » : retirer.</p>

      {sel && (
        <div className="tal-detail panel">
          <div className="tal-detail__head">
            <img src={iconUrl(sel.talent.icon)} onError={iconFallback} alt="" />
            <div>
              <b>{sel.talent.name}</b>
              <small>Rang {selRank}/{sel.talent.maxRank}</small>
            </div>
            <button className="chip" aria-label="Retirer un point" disabled={!canRemove(data, build, sel.tree, sel.talent)}
              onClick={() => update(removePoint(data, build, sel.tree, sel.talent))}>−</button>
            <button className="chip" aria-label="Ajouter un point" disabled={!canAdd(data, build, sel.tree, sel.talent, budget)}
              onClick={() => update(addPoint(data, build, sel.tree, sel.talent))}>+</button>
            <button className="chip" aria-label="Fermer" onClick={() => setSelected(null)}>×</button>
          </div>
          <p className="tal-desc">{sel.talent.ranks[Math.max(0, Math.min(selRank, sel.talent.ranks.length) - 1)] ?? sel.talent.ranks[0]}</p>
          {selRank > 0 && selRank < sel.talent.maxRank && (
            <p className="tal-desc mute">Rang suivant : {sel.talent.ranks[selRank]}</p>
          )}
          {sel.talent.spell && (
            <p><a href={`https://www.wowhead.com/forever/spell=${sel.talent.spell}`} target="_blank" rel="noreferrer">Voir sur wowhead</a></p>
          )}
          {sel.talent.requires && (
            <p className="mute">Nécessite {data.trees[sel.tree].talents.find((t) => t.id === sel.talent.requires)?.name} au rang max.</p>
          )}
          {sel.talent.row > 0 && <p className="mute">Nécessite {sel.talent.row * 5} points dans {data.trees[sel.tree].name}.</p>}
        </div>
      )}
    </>
  )
}
