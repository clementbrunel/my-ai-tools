import type { Account, Transaction } from '@/types'

export function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 1,
    institutionName: 'Boursorama',
    label: 'Compte courant',
    iban: null,
    currency: 'EUR',
    type: 'CHECKING',
    connectorType: 'ENABLE_BANKING',
    currentBalance: 0,
    lastSyncedAt: null,
    archived: false,
    ...overrides,
  }
}

export function transaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 1,
    accountId: 1,
    accountLabel: 'Compte courant',
    institutionName: 'Boursorama',
    bookingDate: '2026-12-01',
    amount: -10,
    currency: 'EUR',
    description: 'Opération',
    category: null,
    source: 'SYNC',
    ...overrides,
  }
}
