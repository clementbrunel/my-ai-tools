import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { load } from './lib/storage'
import TierListPage from './features/tierlist/TierListPage'
import TalentsPage from './features/talents/TalentsPage'
import MapPage from './features/map/MapPage'
import CharactersPage from './features/characters/CharactersPage'

const NAV = [
  { to: '/tierlist', label: 'Tier list', glyph: '★' },
  { to: '/talents', label: 'Talents', glyph: '✦' },
  { to: '/carte', label: 'Carte', glyph: '⌖' },
  { to: '/persos', label: 'Persos', glyph: '⚔' },
]

export default function App() {
  useLocation() // re-rendu à chaque navigation : le lien Talents suit le dernier build
  const lastTalents = load<string>('talents:last')
  return (
    <div className="shell">
      <main className="band">
        <Routes>
          <Route path="/" element={<Navigate to="/tierlist" replace />} />
          <Route path="/tierlist/*" element={<TierListPage />} />
          <Route path="/talents/*" element={<TalentsPage />} />
          <Route path="/carte" element={<MapPage />} />
          <Route path="/persos" element={<CharactersPage />} />
          <Route path="*" element={<Navigate to="/tierlist" replace />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Sections">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to === '/talents' && lastTalents ? lastTalents : n.to} className="bottom-nav__item">
            <span aria-hidden="true">{n.glyph}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
