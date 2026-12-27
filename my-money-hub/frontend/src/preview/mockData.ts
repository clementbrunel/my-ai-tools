// Fictitious data for the preview build (VITE_PREVIEW=1). No real account, IBAN or amount here.
import type { Account, AccountType, ConnectorType, Institution, InstitutionType } from '@/types'

export interface MockTransaction {
  id: number
  accountId: number
  bookingDate: string
  amount: number
  description: string
  category: string
  source: 'SYNC' | 'LINXO'
}

const today = new Date()
const iso = (d: Date) => d.toISOString().slice(0, 10)
const hoursAgo = (n: number) => new Date(today.getTime() - n * 3_600_000).toISOString()

function institution(
  id: number,
  name: string,
  type: InstitutionType,
  connectorType: ConnectorType,
  connected = false,
): Institution {
  return {
    id,
    name,
    type,
    connectorType,
    // Enable Banking: the bank's name in the ASPSP list of mockApi.ts, checked by the connections panel.
    externalRef: connectorType === 'WOOB' ? 'bnp' : connectorType === 'ENABLE_BANKING' ? name : null,
    externalCountry: connectorType === 'ENABLE_BANKING' ? 'FR' : null,
    sessionValidUntil: connected ? iso(new Date(today.getTime() + 80 * 86_400_000)) : null,
  }
}

export const institutions: Institution[] = [
  institution(1, 'Boursorama', 'BANK', 'ENABLE_BANKING', true),
  institution(2, 'N26', 'BANK', 'ENABLE_BANKING'),
  institution(3, 'Revolut', 'BANK', 'ENABLE_BANKING', true),
  institution(4, 'BNP Paribas', 'BANK', 'WOOB'),
  institution(5, 'Mon Petit Placement', 'INVESTMENT', 'MANUAL'),
  institution(6, 'SwissLife', 'INSURANCE', 'MANUAL'),
  institution(7, 'Linxo (import)', 'BANK', 'MANUAL'),
]

function account(
  id: number,
  institutionId: number,
  label: string,
  type: AccountType,
  currentBalance: number,
  opts: { synced?: boolean; archived?: boolean; iban?: string } = {},
): Account & { institutionId: number } {
  const inst = institutions.find((i) => i.id === institutionId)!
  return {
    id,
    institutionId,
    institutionName: inst.name,
    label,
    iban: opts.iban ?? null,
    currency: 'EUR',
    type,
    connectorType: inst.connectorType,
    currentBalance,
    lastSyncedAt: opts.synced ? hoursAgo(id * 3) : null,
    archived: opts.archived ?? false,
  }
}

export const accounts: (Account & { institutionId: number })[] = [
  account(1, 1, 'Compte courant', 'CHECKING', 2_418.37, { synced: true, iban: 'FR76 0000 0000 0000 0000 0000 001' }),
  account(2, 1, 'Livret A', 'SAVINGS', 12_350, { synced: true }),
  account(3, 1, 'PEA', 'INVESTMENT', 18_920.54, { synced: true }),
  account(4, 3, 'Compte principal', 'CHECKING', 642.1, { synced: true }),
  account(5, 4, 'Compte chèques', 'CHECKING', 1_105.8, { synced: true }),
  account(6, 4, 'LDDS', 'SAVINGS', 6_200, { synced: true }),
  account(7, 5, 'Portefeuille équilibré', 'INVESTMENT', 7_830.12, { synced: true }),
  account(8, 6, 'Assurance vie', 'LIFE_INSURANCE', 31_480, { synced: true }),
  account(9, 7, 'Ancien compte joint', 'CHECKING', 0, { archived: true }),
]

/** Monthly net-worth curve over two years, ending on today's total. */
export function netWorthHistory(total: number): { date: string; total: number }[] {
  const points: { date: string; total: number }[] = []
  for (let m = 24; m >= 1; m--) {
    const d = new Date(today.getFullYear(), today.getMonth() - m + 1, 0)
    const trend = total * (1 - m * 0.012)
    const wobble = Math.sin(m * 1.7) * total * 0.008
    points.push({ date: iso(d), total: Math.round((trend + wobble) * 100) / 100 })
  }
  points.push({ date: iso(today), total })
  return points
}

const PATTERNS: { description: string; category: string; min: number; max: number; accounts: number[] }[] = [
  { description: 'CARREFOUR MARKET', category: 'Courses', min: -95, max: -18, accounts: [1, 5] },
  { description: 'MONOPRIX', category: 'Courses', min: -60, max: -8, accounts: [1, 4] },
  { description: 'BOULANGERIE DU COIN', category: 'Courses', min: -12, max: -3, accounts: [1, 4] },
  { description: 'SNCF CONNECT', category: 'Transports', min: -120, max: -25, accounts: [1] },
  { description: 'RATP NAVIGO', category: 'Transports', min: -86.4, max: -86.4, accounts: [1] },
  { description: 'TOTALENERGIES STATION', category: 'Transports', min: -75, max: -40, accounts: [5] },
  { description: 'RESTAURANT LE PETIT ZINC', category: 'Restaurants', min: -68, max: -22, accounts: [1, 4] },
  { description: 'UBER EATS', category: 'Restaurants', min: -35, max: -14, accounts: [4] },
  { description: 'AMAZON EU', category: 'Shopping', min: -89, max: -9, accounts: [1, 4] },
  { description: 'FNAC', category: 'Shopping', min: -140, max: -15, accounts: [1] },
  { description: 'NETFLIX', category: 'Abonnements', min: -13.49, max: -13.49, accounts: [4] },
  { description: 'SPOTIFY', category: 'Abonnements', min: -11.12, max: -11.12, accounts: [4] },
  { description: 'FREE MOBILE', category: 'Abonnements', min: -19.99, max: -19.99, accounts: [1] },
  { description: 'PHARMACIE CENTRALE', category: 'Santé', min: -32, max: -6, accounts: [1, 5] },
  { description: 'REMBOURSEMENT CPAM', category: 'Santé', min: 8, max: 45, accounts: [1] },
  { description: 'VIREMENT VERS LIVRET A', category: 'Épargne', min: -300, max: -300, accounts: [1] },
]

/** Deterministic pseudo-random generator so the preview looks the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
    return seed / 2_147_483_648
  }
}

export function buildTransactions(): MockTransaction[] {
  const rand = rng(42)
  const list: MockTransaction[] = []
  let id = 1
  for (let day = 0; day < 120; day++) {
    const date = new Date(today.getTime() - day * 86_400_000)
    if (date.getDate() === 28) {
      list.push({ id: id++, accountId: 1, bookingDate: iso(date), amount: 3_250, description: 'VIREMENT SALAIRE', category: 'Revenus', source: 'SYNC' })
    }
    if (date.getDate() === 5) {
      list.push({ id: id++, accountId: 1, bookingDate: iso(date), amount: -1_150, description: 'PRLV LOYER', category: 'Logement', source: 'SYNC' })
      list.push({ id: id++, accountId: 1, bookingDate: iso(date), amount: -64.9, description: 'EDF ÉNERGIE', category: 'Logement', source: 'SYNC' })
    }
    const count = Math.floor(rand() * 3)
    for (let k = 0; k < count; k++) {
      const p = PATTERNS[Math.floor(rand() * PATTERNS.length)]
      const amount = Math.round((p.min + (p.max - p.min) * rand()) * 100) / 100
      const accountId = p.accounts[Math.floor(rand() * p.accounts.length)]
      list.push({ id: id++, accountId, bookingDate: iso(date), amount, description: p.description, category: p.category, source: 'SYNC' })
    }
  }
  return list
}
