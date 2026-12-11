import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import TierListPage from './features/tierlist/TierListPage'
import TalentsPage from './features/talents/TalentsPage'
import MapPage from './features/map/MapPage'
import CharactersPage from './features/characters/CharactersPage'
import { load, save } from './lib/storage'

const isTool = (path: string) => path.startsWith('/tierlist') || path.startsWith('/talents')

export default function App() {
  const location = useLocation()
  const path = location.pathname

  // L'onglet Outils rouvre le dernier outil consulté (avec son build pour les talents).
  useEffect(() => {
    if (isTool(path)) save('outils:last', path + location.search)
  }, [path, location.search])

  const lastTool = load<string>('outils:last') ?? '/tierlist'
  const lastTalents = load<string>('talents:last') ?? '/talents'

  const NAV = [
    { to: '/persos', label: 'Persos', glyph: '⚔', active: path.startsWith('/persos') },
    { to: '/carte', label: 'Carte', glyph: '⌖', active: path.startsWith('/carte') },
    { to: lastTool, label: 'Outils', glyph: '✦', active: isTool(path) },
  ]

  return (
    <div className="shell">
      <main className="band">
        {isTool(path) && (
          <nav className="tool-tabs" aria-label="Outils">
            <NavLink to="/tierlist" className={() => `chip${path.startsWith('/tierlist') ? ' on' : ''}`}>Tier list</NavLink>
            <NavLink to={lastTalents} className={() => `chip${path.startsWith('/talents') ? ' on' : ''}`}>Talents</NavLink>
          </nav>
        )}
        <Routes>
          <Route path="/" element={<Navigate to="/persos" replace />} />
          <Route path="/tierlist/*" element={<TierListPage />} />
          <Route path="/talents/*" element={<TalentsPage />} />
          <Route path="/carte/*" element={<MapPage />} />
          <Route path="/persos/*" element={<CharactersPage />} />
          <Route path="*" element={<Navigate to="/persos" replace />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Sections">
        {NAV.map((n) => (
          <NavLink key={n.label} to={n.to} className={() => `bottom-nav__item${n.active ? ' active' : ''}`}>
            <span aria-hidden="true">{n.glyph}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
