import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

// Simulates a review where Survie dropped from S (data.ts) — only the history is mocked.
vi.mock('./updates', async (orig) => {
  const real = await orig<typeof import('./updates')>()
  const UPDATES = [
    { date: '2026-12-14', summary: 'Revue de test.', changes: [
      { tab: 'dps', id: 'surv', label: 'Survie (Chasseur)', from: 'A', to: 'S', note: 'Buff de test sur les pièges.' },
    ] },
    { date: '2026-11-09', summary: 'Classement initial.', changes: [] },
  ]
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
})
