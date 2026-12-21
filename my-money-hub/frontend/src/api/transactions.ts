import apiClient from './axios'
import type { TransactionPage } from '@/types'

export interface TransactionQuery {
  /** Omitted = every non-archived account. */
  accountId?: number
  /** Matches the description or the category. */
  q?: string
  page?: number
  size?: number
}

export async function fetchTransactions(query: TransactionQuery): Promise<TransactionPage> {
  const { data } = await apiClient.get<TransactionPage>('/transactions', { params: query })
  return data
}
