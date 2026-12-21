import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConnectionsPanel from './ConnectionsPanel'
import { CONNECTION_PRESETS } from './connectionPresets'
import { fetchAspsps, fetchConnectionStatus, syncInstitution } from '@/api/connections'
import { connectInstitution, createInstitution } from '@/api/institutions'
import type { ConnectionStatus, Institution } from '@/types'

vi.mock('@/api/connections', () => ({
  fetchConnectionStatus: vi.fn(),
  fetchAspsps: vi.fn(),
  syncInstitution: vi.fn(),
}))
vi.mock('@/api/institutions', () => ({
  connectInstitution: vi.fn(),
  createInstitution: vi.fn(),
}))

const READY: ConnectionStatus = {
  enableBanking: { ready: true, message: 'Prêt.' },
  woob: { ready: true, message: 'woob trouvé.' },
}

function institution(overrides: Partial<Institution> = {}): Institution {
  return {
    id: 1,
    name: 'Boursorama',
    type: 'BANK',
    connectorType: 'ENABLE_BANKING',
    externalRef: 'Boursorama',
    externalCountry: 'FR',
    sessionValidUntil: null,
    ...overrides,
  }
}

describe('ConnectionsPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchConnectionStatus).mockResolvedValue(READY)
  })

  it('shows what each connector is missing', async () => {
    vi.mocked(fetchConnectionStatus).mockResolvedValue({
      enableBanking: { ready: false, message: 'Non configuré : renseigner ENABLE_BANKING_APPLICATION_ID' },
      woob: { ready: false, message: 'woob introuvable' },
    })
    render(<ConnectionsPanel institutions={[institution()]} onChanged={vi.fn()} />)

    expect(await screen.findByText(/ENABLE_BANKING_APPLICATION_ID/)).toBeInTheDocument()
    expect(screen.getByText('woob introuvable')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connecter' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Vérifier les banques/ })).not.toBeInTheDocument()
  })

  it('adds only the organisations that are missing, ignoring case', async () => {
    const onChanged = vi.fn()
    vi.mocked(createInstitution).mockResolvedValue(institution())
    render(
      <ConnectionsPanel
        institutions={[institution(), institution({ id: 2, name: 'swisslife', connectorType: 'MANUAL' })]}
        onChanged={onChanged}
      />,
    )

    const missing = CONNECTION_PRESETS.length - 2
    await userEvent.click(screen.getByRole('button', { name: `Ajouter les ${missing} organismes manquants` }))

    expect(createInstitution).toHaveBeenCalledTimes(missing)
    const created = vi.mocked(createInstitution).mock.calls.map(([request]) => request.name)
    expect(created).not.toContain('Boursorama')
    expect(created).not.toContain('SwissLife')
    expect(created).toContain('BNP Paribas')
    expect(onChanged).toHaveBeenCalled()
  })

  it('reloads after a partial failure so a retry does not duplicate', async () => {
    const onChanged = vi.fn()
    vi.mocked(createInstitution)
      .mockResolvedValueOnce(institution())
      .mockRejectedValueOnce(new Error('500'))
    render(<ConnectionsPanel institutions={[]} onChanged={onChanged} />)

    await userEvent.click(
      screen.getByRole('button', { name: `Ajouter les ${CONNECTION_PRESETS.length} organismes manquants` }),
    )

    expect(createInstitution).toHaveBeenCalledTimes(2)
    expect(onChanged).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Impossible d'ajouter les organismes/)).toBeInTheDocument()
  })

  it('offers nothing to add while the institutions are not loaded', async () => {
    render(<ConnectionsPanel institutions={null} onChanged={vi.fn()} />)
    await screen.findByText('Prêt.')
    expect(screen.queryByRole('button', { name: /organismes manquants/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/À ajouter/)).not.toBeInTheDocument()
  })

  it('offers no add button once every organisation exists', async () => {
    const all = CONNECTION_PRESETS.map((preset, i) => institution({ ...preset, id: i + 1 }))
    render(<ConnectionsPanel institutions={all} onChanged={vi.fn()} />)
    await screen.findByText('Prêt.')
    expect(screen.queryByRole('button', { name: /organismes manquants/ })).not.toBeInTheDocument()
  })

  it('sends the browser to the bank consent page', async () => {
    vi.mocked(connectInstitution).mockResolvedValue('https://bank.example/consent')
    const location = { href: '' }
    vi.stubGlobal('location', location)
    render(<ConnectionsPanel institutions={[institution()]} onChanged={vi.fn()} />)

    await screen.findByText('Prêt.')
    await userEvent.click(screen.getByRole('button', { name: 'Connecter' }))

    expect(connectInstitution).toHaveBeenCalledWith(1)
    expect(location.href).toBe('https://bank.example/consent')
    vi.unstubAllGlobals()
  })

  it('syncs one institution, but not an Enable Banking one without consent', async () => {
    const onChanged = vi.fn()
    vi.mocked(syncInstitution).mockResolvedValue()
    render(
      <ConnectionsPanel
        institutions={[
          institution(),
          institution({ id: 4, name: 'BNP Paribas', connectorType: 'WOOB', externalRef: 'bnp' }),
        ]}
        onChanged={onChanged}
      />,
    )
    await screen.findByText('Prêt.')

    const [enableBankingSync, woobSync] = screen.getAllByRole('button', { name: 'Synchroniser' })
    expect(enableBankingSync).toBeDisabled()
    await userEvent.click(woobSync)

    expect(syncInstitution).toHaveBeenCalledWith(4)
    expect(onChanged).toHaveBeenCalled()
  })

  it('reports a sync failure', async () => {
    vi.mocked(syncInstitution).mockRejectedValue(new Error('502'))
    render(
      <ConnectionsPanel
        institutions={[institution({ id: 4, name: 'BNP Paribas', connectorType: 'WOOB', externalRef: 'bnp' })]}
        onChanged={vi.fn()}
      />,
    )
    await screen.findByText('Prêt.')
    await userEvent.click(screen.getByRole('button', { name: 'Synchroniser' }))
    expect(await screen.findByText(/La synchronisation de BNP Paribas a échoué/)).toBeInTheDocument()
  })

  it('flags an institution whose name is not in the Enable Banking list', async () => {
    vi.mocked(fetchAspsps).mockResolvedValue([
      { name: 'Boursorama', country: 'FR', maxConsentDays: 90 },
      { name: 'N26', country: 'FR', maxConsentDays: null },
    ])
    render(
      <ConnectionsPanel
        institutions={[institution(), institution({ id: 2, name: 'Revolut', externalRef: 'Revolut Ltd' })]}
        onChanged={vi.fn()}
      />,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Vérifier les banques Enable Banking' }))

    expect(fetchAspsps).toHaveBeenCalledWith('FR')
    expect(await screen.findByText(/2 banques disponibles/)).toBeInTheDocument()
    expect(screen.getByText(/« Revolut Ltd » n'est pas dans la liste Enable Banking/)).toBeInTheDocument()
    expect(screen.queryByText(/« Boursorama » n'est pas/)).not.toBeInTheDocument()
  })
})
