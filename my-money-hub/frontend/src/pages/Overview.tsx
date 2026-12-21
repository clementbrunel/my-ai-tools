import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { fetchNetWorth } from '@/api/accounts'
import type { Account, AccountType, NetWorth } from '@/types'
import { ACCOUNT_TYPE_COLORS, ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_ORDER, formatMoney } from '@/utils/format'

interface AssetClass {
  type: AccountType
  total: number
  accounts: Account[]
}

/** Groups the active accounts by asset class, in display order, skipping empty classes. */
function allocationByClass(accounts: Account[]): AssetClass[] {
  return ACCOUNT_TYPE_ORDER.map((type) => {
    const ofType = accounts
      .filter((a) => !a.archived && a.type === type)
      .sort((a, b) => b.currentBalance - a.currentBalance)
    return { type, total: ofType.reduce((sum, a) => sum + a.currentBalance, 0), accounts: ofType }
  }).filter((c) => c.accounts.length > 0)
}

/** Allocation by asset class (UX study, track B): where the money is, by account type. */
export default function Overview() {
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchNetWorth()
      .then(setNetWorth)
      .catch(() => setError('Impossible de charger les comptes — le backend est-il démarré ?'))
  }, [])

  const classes = allocationByClass(netWorth?.accounts ?? [])
  // A pie can only show positive slices: card debts and overdrafts stay in the legend and the list.
  const slices = classes.filter((c) => c.total > 0)
  const positiveTotal = slices.reduce((sum, c) => sum + c.total, 0)
  const share = (value: number) => (positiveTotal > 0 && value > 0 ? Math.round((value / positiveTotal) * 100) : null)

  return (
    <div className="p-4 md:p-6 max-w-5xl">
      <h1 className="page-title">Vue d'ensemble</h1>
      {error && <p className="text-mh-danger mb-4">{error}</p>}

      {netWorth && classes.length === 0 && (
        <p className="text-gray-500 dark:text-gray-400 text-center mt-12">
          Aucun compte pour l'instant —{' '}
          <Link to="/comptes" className="text-mh-primary underline">
            ajoute une banque ou un compte
          </Link>
          .
        </p>
      )}

      {netWorth && classes.length > 0 && (
        <>
          <div className="card mb-6 flex flex-wrap items-center gap-8">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="total"
                    nameKey="type"
                    innerRadius="68%"
                    outerRadius="100%"
                    paddingAngle={slices.length > 1 ? 2 : 0}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {slices.map((c) => (
                      <Cell key={c.type} fill={ACCOUNT_TYPE_COLORS[c.type]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [formatMoney(Number(value), 'EUR', 0), ACCOUNT_TYPE_LABELS[name as AccountType]]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 min-w-[14rem]">
              <span className="stat-label">Patrimoine total</span>
              <div className="text-3xl font-black text-mh-primary tabular-nums mb-3">{formatMoney(netWorth.total)}</div>
              <ul className="flex flex-col gap-2">
                {classes.map((c) => (
                  <li key={c.type} className="flex justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ACCOUNT_TYPE_COLORS[c.type] }} aria-hidden />
                      {ACCOUNT_TYPE_LABELS[c.type]}
                    </span>
                    <span className="tabular-nums text-gray-700 dark:text-gray-300">
                      {formatMoney(c.total, 'EUR', 0)}
                      {share(c.total) !== null && <span className="text-gray-500 dark:text-gray-400"> · {share(c.total)} %</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card">
            {classes.map((c, index) => (
              <section key={c.type} className={index > 0 ? 'mt-4 pt-4 border-t border-gray-200 dark:border-gray-700' : undefined}>
                <h2 className="flex justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ACCOUNT_TYPE_LABELS[c.type]}</span>
                  <span className="tabular-nums">{formatMoney(c.total, 'EUR', 0)}</span>
                </h2>
                <ul>
                  {c.accounts.map((account) => (
                    <li key={account.id} className="flex justify-between gap-3 py-1.5 text-sm">
                      <span className="min-w-0 truncate text-gray-900 dark:text-gray-100">
                        {account.institutionName}{' '}
                        <span className="text-gray-500 dark:text-gray-400">{account.label}</span>
                      </span>
                      <span className="tabular-nums whitespace-nowrap text-gray-900 dark:text-gray-100">
                        {formatMoney(account.currentBalance, account.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
