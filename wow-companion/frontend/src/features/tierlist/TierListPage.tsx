import { useEffect, useRef, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { CLASSES } from '../../lib/classes'
import { ROLE_LABEL, ROLE_TABS, TIERS, type TierSpec } from './data'
import SpecIcon from './SpecIcon'
import { direction, formatDate, latestChange, latestUpdate, previousUpdate, type TierChange } from './updates'
import './tierlist.css'

type Filter = 'all' | 'melee' | 'range'
const TIER_COLOR = Object.fromEntries(TIERS.map((t) => [t.t, t.color]))
const ARROW = { up: '▲', down: '▼', new: 'Nouveau', out: 'Retiré' } as const
const TAB_LABEL = Object.fromEntries(ROLE_TABS.map((r) => [r.key, r.label]))

function ChangeLine({ c }: { c: TierChange }) {
  const d = direction(c)
  return (
    <li>
      <span className={`mv ${d}`}>{ARROW[d]}</span>{' '}
      <b>{c.label}</b> <span className="mute">({TAB_LABEL[c.tab]})</span>{' '}
      {c.from ?? '—'} → {c.to ?? '—'} : {c.note}
    </li>
  )
}

function UpdatesBanner() {
  const last = latestUpdate()
  const prev = previousUpdate()
  const since = prev ? ` depuis le ${formatDate(prev.date)}` : ''
  const n = last.changes.length
  const title = !prev
    ? `Classement du ${formatDate(last.date)}`
    : n === 0
      ? `Revue du ${formatDate(last.date)} : aucun changement de tier${since}`
      : `Revue du ${formatDate(last.date)} : ${n} changement${n > 1 ? 's' : ''}${since}`
  return (
    <details className="updates" open={n > 0}>
      <summary>{title}</summary>
      <p>{last.summary}</p>
      {n > 0 && <ul>{last.changes.map((c) => <ChangeLine key={`${c.tab}-${c.id}`} c={c} />)}</ul>}
      {last.patches && last.patches.length > 0 && (
        <p className="mute">
          Patchs pris en compte :{' '}
          {last.patches.map((p, i) => (
            <span key={p.href}>{i > 0 && ' · '}<a href={p.href} target="_blank" rel="noreferrer">{p.label}</a></span>
          ))}
        </p>
      )}
    </details>
  )
}

export default function TierListPage() {
  const { '*': sub } = useParams()
  const tab = ROLE_TABS.find((r) => r.key === sub) ?? ROLE_TABS[0]
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<TierSpec | null>(null)
  const lastBtn = useRef<HTMLButtonElement | null>(null)
  const closeBtn = useRef<HTMLButtonElement | null>(null)

  useEffect(() => { setFilter('all'); setOpen(null) }, [tab.key])
  useEffect(() => {
    if (open) closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function close() {
    setOpen(null)
    lastBtn.current?.focus()
  }

  const cls = open ? CLASSES[open.c] : null

  return (
    <>
      <h1>Tier list donjons</h1>
      <nav className="tabs" aria-label="Rôle">
        {ROLE_TABS.map((r) => (
          <NavLink key={r.key} to={`/tierlist/${r.key}`} className={() => `tab${r.key === tab.key ? ' active' : ''}`}>
            {r.label}
          </NavLink>
        ))}
      </nav>
      <UpdatesBanner />
      <p className="sub">{tab.sub}</p>

      {tab.filter && (
        <div className="chips" role="group" aria-label="Filtrer">
          {(['all', 'melee', 'range'] as Filter[]).map((f) => (
            <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'Toutes' : ROLE_LABEL[f]}
            </button>
          ))}
        </div>
      )}

      <div className="board">
        {TIERS.map(({ t, color, label }) => (
          <div className="row" key={t}>
            <div className="lab" style={{ background: color }}>{t}<small>{label}</small></div>
            <div className="cells">
              {tab.list.filter((s) => s.t === t).map((s) => {
                const ch = latestChange(tab.key, s.id)
                const d = ch && direction(ch)
                return (
                <button
                  key={s.id}
                  className={`spec${filter !== 'all' && s.r !== filter ? ' dim' : ''}`}
                  style={{ '--cc': CLASSES[s.c].color } as React.CSSProperties}
                  aria-label={`${s.n} ${CLASSES[s.c].name}, tier ${t}${ch ? `, ${d === 'new' ? 'nouveau' : `était ${ch.from}`}` : ''}`}
                  onClick={(e) => { lastBtn.current = e.currentTarget; setOpen(s) }}
                >
                  <SpecIcon spec={s} />
                  {d && <span className={`mv-badge ${d}`} aria-hidden="true">{d === 'new' ? 'N' : ARROW[d]}</span>}
                  <b>{s.n}</b>
                  <i>{CLASSES[s.c].name}</i>
                </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="legend">
        <span>Bordure = couleur de classe</span>
        <span>Petit rond = icône de classe</span>
        <span>▲ ▼ = a bougé à la dernière revue</span>
        <span>Dernière revue : {formatDate(latestUpdate().date)}</span>
      </div>

      <footer className="sources">
        Sources :{' '}
        {tab.sources.map((s, i) => (
          <span key={s.href}>{i > 0 && ' · '}<a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></span>
        ))}
        . {tab.sourcesNote} Icônes : Blizzard.
      </footer>

      <div className={`veil${open ? ' on' : ''}`} onClick={close} />
      <aside className={`card${open ? ' on' : ''}`} role="dialog" aria-modal="true" aria-labelledby="spec-title">
        <button ref={closeBtn} className="x" aria-label="Fermer" onClick={close}>×</button>
        {open && cls && (
          <>
            <div className="head" style={{ '--cc': cls.color } as React.CSSProperties}>
              <SpecIcon spec={open} />
              <div>
                <h2 id="spec-title">{open.n}</h2>
                <p>{cls.name} · {ROLE_LABEL[open.r]}</p>
              </div>
            </div>
            <div className="verdict">
              <span className="badge" style={{ background: TIER_COLOR[open.t] }}>{open.t}</span>
              Tier {open.t} en donjon
            </div>
            <div className="src">
              <div><strong>{open.m}</strong>{tab.sourceLabels[0]}</div>
              <div><strong>{open.a}</strong>{tab.sourceLabels[1]}</div>
              <div><strong>{open.p}</strong>{tab.sourceLabels[2]}</div>
            </div>
            {(() => {
              const ch = latestChange(tab.key, open.id)
              return ch && (
                <p className={`moved ${direction(ch)}`}>
                  {ch.from ? `Était ${ch.from}, passé ${ch.to}` : 'Ajouté'} le {formatDate(latestUpdate().date)} : {ch.note}
                </p>
              )
            })()}
            <h3>Pourquoi ce classement</h3>
            <p className="why">{open.why}</p>
            <h3>Points forts</h3>
            <ul>{open.plus.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3>Points faibles</h3>
            <ul>{open.moins.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="note">Toutes ces spés peuvent faire les donjons : l'écart compte surtout pour optimiser ou viser les meilleurs chronos.</p>
          </>
        )}
      </aside>
    </>
  )
}
