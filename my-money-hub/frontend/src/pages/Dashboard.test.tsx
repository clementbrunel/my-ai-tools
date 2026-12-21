import { render, screen } from '@testing-library/react'
import Dashboard from './Dashboard'
import { fetchNetWorth, fetchNetWorthHistory } from '@/api/accounts'
import { fetchConnectionStatus } from '@/api/connections'
import { fetchInstitutions } from '@/api/institutions'
import { account } from '@/test/fixtures'
import type { Institution } from '@/types'

vi.mock('@/api/accounts', () => ({
  fetchNetWorth: vi.fn(),
  fetchNetWorthHistory: vi.fn(),
  syncAll: vi.fn(),
  updateBalance: vi.fn(),
  mergeAccount: vi.fn(),
}))
vi.mock('@/api/institutions', () => ({
  fetchInstitutions: vi.fn(),
  createInstitution: vi.fn(),
  createManualAccount: vi.fn(),
  connectInstitution: vi.fn(),
}))
vi.mock('@/api/connections', () => ({
  fetchConnectionStatus: vi.fn(),
  fetchAspsps: vi.fn(),
  syncInstitution: vi.fn(),
}))

const BOURSORAMA: Institution = {
  id: 1,
  name: 'Boursorama',
  type: 'BANK',
  connectorType: 'ENABLE_BANKING',
  externalRef: 'Boursorama',
  externalCountry: 'FR',
  sessionValidUntil: null,
}

describe('Dashboard (Comptes)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchNetWorthHistory).mockResolvedValue([])
    vi.mocked(fetchConnectionStatus).mockResolvedValue({
      enableBanking: { ready: true, message: 'Prêt.' },
      woob: { ready: true, message: 'woob trouvé.' },
    })
    window.history.replaceState(null, '', '/comptes')
  })

  it('hands the loaded institutions to the connections panel', async () => {
    vi.mocked(fetchNetWorth).mockResolvedValue({ total: 1000, accounts: [account({ currentBalance: 1000 })] })
    vi.mocked(fetchInstitutions).mockResolvedValue([BOURSORAMA])

    render(<Dashboard />)

    expect(await screen.findByText('Boursorama', { selector: 'li span' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connecter' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Ajouter les 7 organismes manquants' })).toBeInTheDocument()
  })

  it('offers no organisation to add when the load fails', async () => {
    vi.mocked(fetchNetWorth).mockRejectedValue(new Error('backend down'))
    vi.mocked(fetchInstitutions).mockResolvedValue([])

    render(<Dashboard />)

    expect(await screen.findByText(/le backend est-il démarré/)).toBeInTheDocument()
    await screen.findByText('Prêt.')
    expect(screen.queryByRole('button', { name: /organismes manquants/ })).not.toBeInTheDocument()
  })

  it('shows the Enable Banking callback result and cleans the URL', async () => {
    window.history.replaceState(null, '', '/comptes?connected=Boursorama')
    vi.mocked(fetchNetWorth).mockResolvedValue({ total: 0, accounts: [] })
    vi.mocked(fetchInstitutions).mockResolvedValue([BOURSORAMA])

    render(<Dashboard />)

    expect(await screen.findByText(/Boursorama connecté/)).toBeInTheDocument()
    expect(window.location.search).toBe('')
  })
})
