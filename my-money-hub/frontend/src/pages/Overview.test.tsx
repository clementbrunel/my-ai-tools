import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Overview from './Overview'
import { fetchNetWorth } from '@/api/accounts'
import { account } from '@/test/fixtures'

vi.mock('@/api/accounts', () => ({ fetchNetWorth: vi.fn() }))

function renderOverview() {
  return render(
    <MemoryRouter>
      <Overview />
    </MemoryRouter>,
  )
}

describe('Overview', () => {
  beforeEach(() => {
    vi.mocked(fetchNetWorth).mockReset()
  })

  it('groups active accounts by asset class with their share', async () => {
    vi.mocked(fetchNetWorth).mockResolvedValue({
      total: 21580.5,
      accounts: [
        account({ id: 1, label: 'Compte courant', type: 'CHECKING', currentBalance: 2000 }),
        account({ id: 2, label: 'Livret A', type: 'SAVINGS', currentBalance: 10000 }),
        account({ id: 3, institutionName: 'SwissLife', label: 'Assurance-vie', type: 'LIFE_INSURANCE', currentBalance: 8000, connectorType: 'MANUAL' }),
        account({ id: 4, label: 'Carte Visa', type: 'CARD', currentBalance: -419.5 }),
        account({ id: 5, label: 'Vieux livret', type: 'SAVINGS', currentBalance: 99999, archived: true }),
      ],
    })

    renderOverview()

    expect(await screen.findByText(/21\s580,50\s€/)).toBeInTheDocument()
    const legend = screen.getAllByRole('list')[0]
    // Shares are computed on positive classes only (20 000 €): the card debt has none.
    expect(within(legend).getByText('Épargne').closest('li')).toHaveTextContent(/10\s000\s€ · 50 %/)
    expect(within(legend).getByText('Comptes courants').closest('li')).toHaveTextContent(/10 %/)
    expect(within(legend).getByText('Cartes').closest('li')).not.toHaveTextContent('%')
    // Archived accounts are left out.
    expect(screen.queryByText('Vieux livret')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Assurance-vie/ })).toBeInTheDocument()
  })

  it('points to the accounts page when there is nothing yet', async () => {
    vi.mocked(fetchNetWorth).mockResolvedValue({ total: 0, accounts: [] })

    renderOverview()

    expect(await screen.findByRole('link', { name: /ajoute une banque/ })).toHaveAttribute('href', '/comptes')
  })

  it('says when the backend is unreachable', async () => {
    vi.mocked(fetchNetWorth).mockRejectedValue(new Error('down'))

    renderOverview()

    expect(await screen.findByText(/backend est-il démarré/)).toBeInTheDocument()
  })
})
