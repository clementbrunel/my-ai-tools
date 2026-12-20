import type { AccountType } from '@/types'

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: 'Comptes courants',
  SAVINGS: 'Épargne',
  LIFE_INSURANCE: 'Assurance-vie',
  INVESTMENT: 'Investissement',
  CARD: 'Cartes',
}

/** Display order of the asset classes (most liquid first). */
export const ACCOUNT_TYPE_ORDER: AccountType[] = ['CHECKING', 'SAVINGS', 'LIFE_INSURANCE', 'INVESTMENT', 'CARD']

/** One colour per asset class, from the UX study palette (teal, amber, indigo, …). */
export const ACCOUNT_TYPE_COLORS: Record<AccountType, string> = {
  CHECKING: '#0f766e',
  SAVINGS: '#f59e0b',
  LIFE_INSURANCE: '#6366f1',
  INVESTMENT: '#0ea5e9',
  CARD: '#94a3b8',
}

const currencyFormats = new Map<string, Intl.NumberFormat>()

export function formatMoney(amount: number, currency = 'EUR', fractionDigits?: number): string {
  const key = `${currency}|${fractionDigits ?? ''}`
  let format = currencyFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      ...(fractionDigits !== undefined && { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }),
    })
    currencyFormats.set(key, format)
  }
  return format.format(amount)
}

/** "Aujourd'hui", "Hier", else "17 oct. 2026" — header of a day group in the transaction feed. */
export function formatDayHeader(isoDate: string, today = new Date()): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const day = new Date(y, m - 1, d)
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const diffDays = Math.round((startOfToday.getTime() - day.getTime()) / 86_400_000)
  if (diffDays === 0) return "Aujourd'hui"
  if (diffDays === 1) return 'Hier'
  return day.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}
