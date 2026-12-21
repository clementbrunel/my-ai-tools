import { useEffect, useState, useCallback } from 'react'
import { fetchNetWorth, fetchNetWorthHistory, syncAll } from '@/api/accounts'
import { fetchInstitutions } from '@/api/institutions'
import type { Institution, NetWorth, NetWorthPoint } from '@/types'
import AccountCard from '@/components/AccountCard'
import ConnectionsPanel from '@/components/ConnectionsPanel'
import LinxoImportModal from '@/components/LinxoImportModal'
import ManualAccountForm from '@/components/ManualAccountForm'
import NetWorthChart from '@/components/NetWorthChart'

export default function Dashboard() {
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null)
  const [history, setHistory] = useState<NetWorthPoint[]>([])
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [institutions, setInstitutions] = useState<Institution[] | null>(null)
  const [manualInstitutions, setManualInstitutions] = useState<Institution[]>([])
  // Set by the Enable Banking callback redirect (?connected=… / ?connectError=…)
  const [notice] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const connected = params.get('connected')
    const connectError = params.get('connectError')
    if (connected || connectError) window.history.replaceState(null, '', window.location.pathname)
    if (connected) return { ok: true, text: `${connected} connecté — tu peux lancer une synchronisation.` }
    if (connectError) return { ok: false, text: `Connexion refusée : ${connectError}` }
    return null
  })

  const load = useCallback(async () => {
    try {
      const [worth, points, all] = await Promise.all([fetchNetWorth(), fetchNetWorthHistory(), fetchInstitutions()])
      setNetWorth(worth)
      setHistory(points)
      setInstitutions(all)
      setManualInstitutions(all.filter((i) => i.connectorType === 'MANUAL'))
      setError(null)
    } catch {
      setError('Impossible de charger les comptes — le backend est-il démarré ?')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleSync() {
    setSyncing(true)
    try {
      await syncAll()
      await load()
    } finally {
      setSyncing(false)
    }
  }

  const archivedAccounts = netWorth?.accounts.filter((account) => account.archived) ?? []

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="page-title mb-0">My Money Hub</h1>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => setImporting(true)}>
            Importer Linxo
          </button>
          <button className="btn-primary" onClick={handleSync} disabled={syncing}>
            {syncing ? 'Synchronisation…' : 'Synchroniser tout'}
          </button>
        </div>
      </div>

      {error && <p className="text-mh-danger mb-4">{error}</p>}
      {notice && <p className={notice.ok ? 'text-green-600 mb-4' : 'text-mh-danger mb-4'}>{notice.text}</p>}

      <ConnectionsPanel institutions={institutions} onChanged={load} />

      {netWorth && (
        <div className="card mb-6 flex flex-col items-center py-8">
          <span className="stat-label">Patrimoine total</span>
          <span className="stat-value">
            {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(netWorth.total)}
          </span>
        </div>
      )}

      {history.length > 1 && <NetWorthChart points={history} />}

      {manualInstitutions.length > 0 && <ManualAccountForm institutions={manualInstitutions} onCreated={load} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {netWorth?.accounts
          .filter((account) => !account.archived)
          .map((account) => (
            <AccountCard key={account.id} account={account} onBalanceUpdated={load} />
          ))}
      </div>

      {archivedAccounts.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm text-gray-500 dark:text-gray-400">
            Comptes archivés ({archivedAccounts.length})
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {archivedAccounts.map((account) => (
              <AccountCard key={account.id} account={account} onBalanceUpdated={load} allAccounts={netWorth?.accounts} />
            ))}
          </div>
        </details>
      )}

      {importing && (
        <LinxoImportModal
          onClose={() => setImporting(false)}
          onImported={() => {
            load()
          }}
        />
      )}

      {netWorth && netWorth.accounts.length === 0 && (
        <p className="text-gray-500 dark:text-gray-400 text-center mt-12">
          Aucun compte pour l'instant — ajoute les organismes dans « Connexions » puis connecte-les.
        </p>
      )}
    </div>
  )
}
