import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

const UPDATES_REF = vi.hoisted(() => ({ current: [] as { changes: unknown[] }[] }))

// Simulates a review where Survie rose from A to S (its tier in data.ts) — only the history is mocked.
vi.mock('./updates', async (orig) => {
  const real = await orig<typeof import('./updates')>()
  const UPDATES = [
    { date: '2026-12-14', summary: 'Revue de test.', changes: [
      { tab: 'dps', id: 'surv', label: 'Survie (Chasseur)', from: 'A', to: 'S', note: 'Buff de test sur les pièges.' },
    ] },
    { date: '2026-11-09', summary: 'Classement initial.', changes: [] },
  ]
  UPDATES_REF.current = UPDATES
  return {
    ...real,
    UPDATES,
    latestUpdate: () => UPDATES[0],
    previousUpdate: () => UPDATES[1],
    latestChange: (tab: string, id: string) => UPDATES[0].changes.find((c) => c.tab === tab && c.id === id),
  }
})

import TierListPage from './TierListPage'

describe('page tier list — changements', () => {
  it('annonce les changements depuis la revue précédente et marque la spé', () => {
    render(
      <MemoryRouter initialEntries={['/tierlist/dps']}>
        <Routes><Route path="/tierlist/*" element={<TierListPage />} /></Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText(/1 changement depuis le 9 nov\. 2026/)).toBeInTheDocument()
    expect(screen.getByText(/Buff de test sur les pièges/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Survie Chasseur, tier S, était A/ })).toBeInTheDocument()
  })

  it('dit « aucun changement de tier » quand seule la revue est datée', () => {
    UPDATES_REF.current[0].changes.length = 0
    render(
      <MemoryRouter initialEntries={['/tierlist/dps']}>
        <Routes><Route path="/tierlist/*" element={<TierListPage />} /></Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText(/aucun changement de tier depuis le 9 nov\. 2026/)).toBeInTheDocument()
  })
})
