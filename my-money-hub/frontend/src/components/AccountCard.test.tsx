import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AccountCard from './AccountCard'
import { updateBalance } from '@/api/accounts'
import type { Account } from '@/types'

vi.mock('@/api/accounts', () => ({
  updateBalance: vi.fn(),
  mergeAccount: vi.fn(),
}))

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 1,
    institutionName: 'SwissLife',
    label: 'Assurance-vie',
    iban: null,
    currency: 'EUR',
    type: 'LIFE_INSURANCE',
    connectorType: 'MANUAL',
    currentBalance: 1234.5,
    lastSyncedAt: null,
    archived: false,
    ...overrides,
  }
}

describe('AccountCard', () => {
  beforeEach(() => vi.mocked(updateBalance).mockReset())

  it('shows the account and its balance', () => {
    render(<AccountCard account={account()} />)
    expect(screen.getByText('SwissLife')).toBeInTheDocument()
    expect(screen.getByText(/1\s234,50\s€/)).toBeInTheDocument()
    expect(screen.getByText('Jamais saisi')).toBeInTheDocument()
  })

  it('does not offer a manual balance update for synced accounts', () => {
    render(<AccountCard account={account({ connectorType: 'ENABLE_BANKING' })} />)
    expect(screen.queryByRole('button', { name: 'Mettre à jour le solde' })).not.toBeInTheDocument()
  })

  it('saves a balance typed in French notation', async () => {
    vi.mocked(updateBalance).mockResolvedValue(account())
    const onBalanceUpdated = vi.fn()
    const user = userEvent.setup()
    render(<AccountCard account={account()} onBalanceUpdated={onBalanceUpdated} />)

    await user.click(screen.getByRole('button', { name: 'Mettre à jour le solde' }))
    const input = screen.getByLabelText(/Nouveau solde/)
    await user.clear(input)
    await user.type(input, '2 000,10')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(updateBalance).toHaveBeenCalledWith(1, 2000.1, undefined)
    expect(onBalanceUpdated).toHaveBeenCalled()
  })

  it('rejects an invalid amount without calling the API', async () => {
    const user = userEvent.setup()
    render(<AccountCard account={account()} />)

    await user.click(screen.getByRole('button', { name: 'Mettre à jour le solde' }))
    const input = screen.getByLabelText(/Nouveau solde/)
    await user.clear(input)
    await user.type(input, 'abc')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(screen.getByText(/Montant invalide/)).toBeInTheDocument()
    expect(updateBalance).not.toHaveBeenCalled()
  })
})
