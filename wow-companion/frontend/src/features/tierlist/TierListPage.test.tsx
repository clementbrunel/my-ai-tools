import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import TierListPage from './TierListPage'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/tierlist/*" element={<TierListPage />} /></Routes>
    </MemoryRouter>,
  )

describe('page tier list', () => {
  it('affiche les DPS par défaut et ouvre la fiche d\'une spé', () => {
    renderAt('/tierlist')
    const survie = screen.getByRole('button', { name: /Survie Chasseur, tier S/ })
    fireEvent.click(survie)
    expect(screen.getByRole('heading', { name: 'Survie' })).toBeInTheDocument()
    expect(screen.getByText(/Tier S en donjon/)).toBeInTheDocument()
  })

  it('filtre mêlée / distance', () => {
    renderAt('/tierlist/dps')
    fireEvent.click(screen.getByRole('button', { name: 'Distance' }))
    expect(screen.getByRole('button', { name: /Fureur Guerrier/ })).toHaveClass('dim')
    expect(screen.getByRole('button', { name: /Démonologie Démoniste/ })).not.toHaveClass('dim')
  })

  it('affiche l\'onglet tanks', () => {
    renderAt('/tierlist/tanks')
    expect(screen.getByRole('button', { name: /Protection Guerrier, tier S/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mêlée' })).not.toBeInTheDocument()
  })
})
