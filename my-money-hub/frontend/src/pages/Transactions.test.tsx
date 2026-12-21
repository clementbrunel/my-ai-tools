import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Transactions from './Transactions'
import { fetchAccounts } from '@/api/accounts'
import { fetchTransactions } from '@/api/transactions'
import { account, transaction } from '@/test/fixtures'
import type { TransactionPage } from '@/types'

vi.mock('@/api/accounts', () => ({ fetchAccounts: vi.fn() }))
vi.mock('@/api/transactions', () => ({ fetchTransactions: vi.fn() }))

const ACCOUNTS = [
  account({ id: 1, institutionName: 'Boursorama', label: 'Compte courant', currentBalance: 2000 }),
  account({ id: 2, institutionName: 'Boursorama', label: 'Livret A', type: 'SAVINGS', currentBalance: 10000 }),
  account({ id: 3, institutionName: 'SwissLife', label: 'Assurance-vie', type: 'LIFE_INSURANCE', connectorType: 'MANUAL', currentBalance: 8000 }),
  account({ id: 4, institutionName: 'Linxo', label: 'Ancien compte', connectorType: 'MANUAL', archived: true }),
]

function page(items: TransactionPage['items'], overrides: Partial<TransactionPage> = {}): TransactionPage {
  return { items, page: 0, size: 50, total: items.length, hasMore: false, ...overrides }
}

/** The tree (desktop) — the mobile picker holds the same accounts as <option>s. */
const tree = () => screen.getByRole('navigation', { name: 'Comptes' })

describe('Transactions', () => {
  beforeEach(() => {
    vi.mocked(fetchAccounts).mockReset()
    vi.mocked(fetchTransactions).mockReset()
    vi.mocked(fetchAccounts).mockResolvedValue(ACCOUNTS)
  })

  it('lists accounts by institution and the whole feed grouped by day', async () => {
    vi.mocked(fetchTransactions).mockResolvedValue(
      page([
        transaction({ id: 1, bookingDate: '2026-11-05', description: 'Virement salaire', category: 'Revenus', amount: 2850 }),
        transaction({ id: 2, bookingDate: '2026-11-05', description: 'Carrefour', category: 'Courses', amount: -64.32 }),
        transaction({ id: 3, bookingDate: '2026-11-03', description: 'SNCF', amount: -48 }),
      ]),
    )

    render(<Transactions />)

    expect(await screen.findByText('Virement salaire')).toBeInTheDocument()
    expect(fetchTransactions).toHaveBeenCalledWith({ accountId: undefined, q: undefined, page: 0, size: 50 })
    expect(screen.getByText('3 opérations')).toBeInTheDocument()
    expect(screen.getByText('5 nov. 2026')).toBeInTheDocument()
    expect(screen.getByText('3 nov. 2026')).toBeInTheDocument()
    expect(screen.getByText(/\+2\s850,00\s€/)).toBeInTheDocument()
    // In the "all accounts" view each row says which account it belongs to.
    expect(screen.getByText('Courses · Boursorama · Compte courant')).toBeInTheDocument()

    // Total of active accounts only (the archived one is in its own group).
    expect(within(tree()).getByRole('button', { name: /Tous les comptes/ })).toHaveTextContent(/20\s000\s€/)
    expect(within(tree()).getByText('SwissLife')).toBeInTheDocument()
    expect(within(tree()).getByText('Archivés (1)')).toBeInTheDocument()
  })

  it('filters the feed on the account clicked in the tree', async () => {
    vi.mocked(fetchTransactions).mockResolvedValue(page([]))
    const user = userEvent.setup()
    render(<Transactions />)
    await screen.findByText(/Aucune opération pour/)

    await user.click(within(tree()).getByRole('button', { name: /Livret A/ }))

    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith({ accountId: 2, q: undefined, page: 0, size: 50 }),
    )
    expect(within(tree()).getByRole('button', { name: /Livret A/ })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('0 opération · Boursorama · Livret A')).toBeInTheDocument()
  })

  it('filters through the picker on narrow screens', async () => {
    vi.mocked(fetchTransactions).mockResolvedValue(page([]))
    const user = userEvent.setup()
    render(<Transactions />)
    await screen.findByText(/Aucune opération pour/)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Compte' }), '2')

    await waitFor(() => expect(fetchTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ accountId: 2 })))
  })

  it('explains that a manual account has no operations', async () => {
    vi.mocked(fetchTransactions).mockResolvedValue(page([]))
    const user = userEvent.setup()
    render(<Transactions />)
    await screen.findByText(/Aucune opération pour/)

    await user.click(within(tree()).getByRole('button', { name: /Assurance-vie/ }))

    expect(await screen.findByText(/Compte saisi à la main/)).toBeInTheDocument()
  })

  it('searches once the user stops typing', async () => {
    vi.mocked(fetchTransactions).mockResolvedValue(page([]))
    const user = userEvent.setup()
    render(<Transactions />)
    await screen.findByText(/Aucune opération pour/)

    await user.type(screen.getByRole('searchbox', { name: 'Rechercher une opération' }), '  courses ')

    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith({ accountId: undefined, q: 'courses', page: 0, size: 50 }),
    )
    // Debounced: no request per keystroke.
    expect(vi.mocked(fetchTransactions).mock.calls.length).toBeLessThanOrEqual(3)
    expect(await screen.findByText('Aucune opération ne correspond à la recherche.')).toBeInTheDocument()
  })

  it('appends the next page on "Afficher plus"', async () => {
    vi.mocked(fetchTransactions)
      .mockResolvedValueOnce(page([transaction({ id: 1, description: 'Première' })], { total: 2, hasMore: true }))
      .mockResolvedValueOnce(page([transaction({ id: 2, description: 'Seconde' })], { page: 1, total: 2, hasMore: false }))
    const user = userEvent.setup()
    render(<Transactions />)

    await user.click(await screen.findByRole('button', { name: 'Afficher plus' }))

    expect(await screen.findByText('Seconde')).toBeInTheDocument()
    expect(screen.getByText('Première')).toBeInTheDocument()
    expect(fetchTransactions).toHaveBeenLastCalledWith({ accountId: undefined, q: undefined, page: 1, size: 50 })
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).not.toBeInTheDocument()
  })

  it('reports a feed that cannot be loaded', async () => {
    vi.mocked(fetchTransactions).mockRejectedValue(new Error('down'))

    render(<Transactions />)

    expect(await screen.findByText('Impossible de charger les opérations.')).toBeInTheDocument()
  })
})
