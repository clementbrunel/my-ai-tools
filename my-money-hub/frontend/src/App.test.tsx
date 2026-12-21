import { render, screen } from '@testing-library/react'
import App from './App'

vi.mock('@/api/accounts', () => ({
  fetchAccounts: vi.fn().mockResolvedValue([]),
  fetchNetWorth: vi.fn().mockResolvedValue({ total: 0, accounts: [] }),
  fetchNetWorthHistory: vi.fn().mockResolvedValue([]),
  syncAll: vi.fn(),
  updateBalance: vi.fn(),
  mergeAccount: vi.fn(),
}))
vi.mock('@/api/institutions', () => ({ fetchInstitutions: vi.fn().mockResolvedValue([]) }))
vi.mock('@/api/transactions', () => ({
  fetchTransactions: vi.fn().mockResolvedValue({ items: [], page: 0, size: 50, total: 0, hasMore: false }),
}))

function renderAt(url: string) {
  window.history.replaceState(null, '', url)
  return render(<App />)
}

describe('App navigation', () => {
  it('opens on the overview with the side navigation', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { name: "Vue d'ensemble" })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    expect(nav).toHaveTextContent('Transactions')
    expect(screen.getByRole('link', { name: "Vue d'ensemble" })).toHaveAttribute('aria-current', 'page')
  })

  it('serves the transaction feed', async () => {
    renderAt('/transactions')
    expect(await screen.findByRole('heading', { name: 'Transactions' })).toBeInTheDocument()
  })

  it('forwards the Enable Banking callback to the accounts page so its notice shows', async () => {
    renderAt('/?connected=Boursorama')
    expect(await screen.findByText(/Boursorama connecté/)).toBeInTheDocument()
    expect(window.location.pathname).toBe('/comptes')
  })

  it('sends unknown paths back to the overview', async () => {
    renderAt('/nope')
    expect(await screen.findByRole('heading', { name: "Vue d'ensemble" })).toBeInTheDocument()
  })
})
