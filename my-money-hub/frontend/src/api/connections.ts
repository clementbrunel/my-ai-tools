import apiClient from './axios'
import type { Aspsp, ConnectionStatus } from '@/types'

export async function fetchConnectionStatus(): Promise<ConnectionStatus> {
  const { data } = await apiClient.get<ConnectionStatus>('/connections/status')
  return data
}

/** Banks offered by Enable Banking — their `name` is the externalRef an institution must hold. */
export async function fetchAspsps(country = 'FR'): Promise<Aspsp[]> {
  const { data } = await apiClient.get<Aspsp[]>('/enable-banking/aspsps', { params: { country } })
  return data
}

export async function syncInstitution(id: number): Promise<void> {
  await apiClient.post(`/institutions/${id}/sync`)
}
