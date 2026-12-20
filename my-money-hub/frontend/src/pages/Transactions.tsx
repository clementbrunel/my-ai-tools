import { useEffect, useMemo, useState } from 'react'
import { fetchAccounts } from '@/api/accounts'
import { fetchTransactions } from '@/api/transactions'
import type { Account, Transaction } from '@/types'
import { formatDayHeader, formatMoney } from '@/utils/format'

const PAGE_SIZE = 50
const SEARCH_DEBOUNCE_MS = 300

interface Feed {
  key: string
  items: Transaction[]
  total: number
  hasMore: boolean
  page: number
}

/** Transaction feed (UX study, track C): accounts tree on the left, searchable operations on the right. */
export default function Transactions() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountId, setAccountId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [feed, setFeed] = useState<Feed | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAccounts()
      .then(setAccounts)
      .catch(() => setError('Impossible de charger les comptes — le backend est-il démarré ?'))
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [search])

  const feedKey = `${accountId ?? 'all'}|${query}`

  useEffect(() => {
    let cancelled = false
    fetchTransactions({ accountId: accountId ?? undefined, q: query || undefined, page: 0, size: PAGE_SIZE })
      .then((page) => {
        if (cancelled) return
        setFeed({ key: feedKey, items: page.items, total: page.total, hasMore: page.hasMore, page: 0 })
        setError(null)
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger les opérations.')
      })
    return () => {
      cancelled = true
    }
  }, [accountId, query, feedKey])

  async function loadMore() {
    if (!feed) return
    setLoadingMore(true)
    try {
      const next = await fetchTransactions({
        accountId: accountId ?? undefined,
        q: query || undefined,
        page: feed.page + 1,
        size: PAGE_SIZE,
      })
      setFeed((current) =>
        current && current.key === feed.key
          ? { ...current, items: [...current.items, ...next.items], hasMore: next.hasMore, page: next.page }
          : current,
      )
    } catch {
      setError('Impossible de charger les opérations suivantes.')
    } finally {
      setLoadingMore(false)
    }
  }

  const activeAccounts = accounts.filter((a) => !a.archived)
  const archivedAccounts = accounts.filter((a) => a.archived)
  const total = activeAccounts.reduce((sum, a) => sum + a.currentBalance, 0)
  const byInstitution = groupBy(activeAccounts, (a) => a.institutionName)
  const selected = accounts.find((a) => a.id === accountId) ?? null
  const loading = !feed || feed.key !== feedKey
  const dayGroups = useMemo(() => groupBy(feed?.items ?? [], (t) => t.bookingDate), [feed])

  return (
    <div className="p-4 md:p-6 max-w-6xl">
      <h1 className="page-title">Transactions</h1>
      {error && <p className="text-mh-danger mb-4">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)] rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-mh-dark-secondary">
        <nav aria-label="Comptes" className="hidden lg:flex bg-gray-100 dark:bg-gray-900 p-2 flex-col gap-0.5 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
          <TreeButton label="Tous les comptes" amount={total} selected={accountId === null} bold onClick={() => setAccountId(null)} />
          {[...byInstitution.entries()].map(([institution, list]) => (
            <div key={institution}>
              <div className="px-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {institution}
              </div>
              {list.map((account) => (
                <TreeButton
                  key={account.id}
                  label={account.label}
                  amount={account.currentBalance}
                  currency={account.currency}
                  selected={accountId === account.id}
                  onClick={() => setAccountId(account.id)}
                />
              ))}
            </div>
          ))}
          {archivedAccounts.length > 0 && (
            <details className="mt-2" open={selected?.archived}>
              <summary className="cursor-pointer px-2 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Archivés ({archivedAccounts.length})
              </summary>
              {archivedAccounts.map((account) => (
                <TreeButton
                  key={account.id}
                  label={`${account.institutionName} · ${account.label}`}
                  amount={account.currentBalance}
                  currency={account.currency}
                  selected={accountId === account.id}
                  onClick={() => setAccountId(account.id)}
                />
              ))}
            </details>
          )}
        </nav>

        <section className="p-3 md:p-4 min-w-0" aria-label="Opérations">
          {/* Narrow screens: the accounts tree collapses into a picker. */}
          <select
            className="input mb-2 lg:hidden"
            aria-label="Compte"
            value={accountId ?? ''}
            onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Tous les comptes · {formatMoney(total, 'EUR', 0)}</option>
            {[...byInstitution.entries()].map(([institution, list]) => (
              <optgroup key={institution} label={institution}>
                {list.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.label} · {formatMoney(account.currentBalance, account.currency, 0)}
                  </option>
                ))}
              </optgroup>
            ))}
            {archivedAccounts.length > 0 && (
              <optgroup label="Archivés">
                {archivedAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.institutionName} · {account.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <input
            type="search"
            className="input mb-2"
            placeholder="Rechercher une opération, une catégorie…"
            aria-label="Rechercher une opération"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2" aria-live="polite">
            {loading
              ? 'Chargement…'
              : `${feed.total.toLocaleString('fr-FR')} opération${feed.total > 1 ? 's' : ''}${
                  selected ? ` · ${selected.institutionName} · ${selected.label}` : ''
                }`}
          </p>

          {!loading && feed.items.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">
              {query
                ? 'Aucune opération ne correspond à la recherche.'
                : selected?.connectorType === 'MANUAL' && !selected.archived
                  ? "Compte saisi à la main : il n'a pas d'opérations, seulement des soldes."
                  : 'Aucune opération pour l\u2019instant — lance une synchronisation ou importe ton historique Linxo.'}
            </p>
          )}

          <div className={loading ? 'opacity-50' : undefined}>
            {[...dayGroups.entries()].map(([day, rows]) => (
              <div key={day}>
                <div className="pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {formatDayHeader(day)}
                </div>
                <ul>
                  {rows.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} showAccount={accountId === null} />
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {!loading && feed.hasMore && (
            <div className="flex justify-center mt-4">
              <button className="btn-secondary" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Chargement…' : 'Afficher plus'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function TreeButton({
  label,
  amount,
  currency = 'EUR',
  selected,
  bold = false,
  onClick,
}: {
  label: string
  amount: number
  currency?: string
  selected: boolean
  bold?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`w-full text-left flex justify-between gap-2 rounded-lg px-2 py-2 text-sm min-h-[40px] ${
        selected
          ? 'bg-white dark:bg-mh-dark-secondary ring-1 ring-mh-primary'
          : 'hover:bg-white/60 dark:hover:bg-gray-800'
      } text-gray-900 dark:text-gray-100`}
    >
      <span className={`truncate ${bold ? 'font-semibold' : ''}`}>{label}</span>
      <span className="tabular-nums whitespace-nowrap text-gray-600 dark:text-gray-300">{formatMoney(amount, currency, 0)}</span>
    </button>
  )
}

function TransactionRow({ tx, showAccount }: { tx: Transaction; showAccount: boolean }) {
  const meta = [tx.category, showAccount ? `${tx.institutionName} · ${tx.accountLabel}` : null].filter(Boolean).join(' · ')
  return (
    <li className="flex justify-between gap-3 py-2 border-t border-gray-100 dark:border-gray-800 text-sm">
      <div className="min-w-0 flex flex-col">
        <span className="truncate text-gray-900 dark:text-gray-100" title={tx.description ?? undefined}>
          {tx.description || 'Opération sans libellé'}
        </span>
        {meta && <span className="truncate text-xs text-gray-500 dark:text-gray-400">{meta}</span>}
      </div>
      <span
        className={`tabular-nums whitespace-nowrap ${
          tx.amount > 0 ? 'text-green-700 dark:text-green-400 font-semibold' : 'text-gray-900 dark:text-gray-100'
        }`}
      >
        {tx.amount > 0 ? '+' : ''}
        {formatMoney(tx.amount, tx.currency)}
      </span>
    </li>
  )
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const k = key(item)
    const list = groups.get(k)
    if (list) list.push(item)
    else groups.set(k, [item])
  }
  return groups
}
