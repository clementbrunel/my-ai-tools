import axios from 'axios'
import { describe, expect, it } from 'vitest'
import type { Account, Institution, NetWorth, TransactionPage } from '@/types'
import { mockAdapter } from './mockApi'

const api = axios.create({ baseURL: '/api', adapter: mockAdapter })

describe('preview mock API', () => {
  it('serves a net worth equal to the sum of the active accounts', async () => {
    const { data } = await api.get<NetWorth>('/accounts/net-worth')
    const sum = data.accounts.reduce((s, a) => s + a.currentBalance, 0)
    expect(data.total).toBeCloseTo(sum, 2)
    expect(data.accounts.every((a) => !a.archived)).toBe(true)
  })

  it('pages and filters transactions, newest first', async () => {
    const { data } = await api.get<TransactionPage>('/transactions', { params: { page: 0, size: 10 } })
    expect(data.items).toHaveLength(10)
    expect(data.hasMore).toBe(true)
    const dates = data.items.map((t) => t.bookingDate)
    expect([...dates].sort().reverse()).toEqual(dates)

    const salary = await api.get<TransactionPage>('/transactions', { params: { q: 'salaire', size: 100 } })
    expect(salary.data.total).toBeGreaterThan(0)
    expect(salary.data.items.every((t) => t.description?.includes('SALAIRE'))).toBe(true)
  })

  it('keeps a manual balance entry in memory', async () => {
    const accounts = (await api.get<Account[]>('/accounts')).data
    const manual = accounts.find((a) => a.connectorType === 'MANUAL' && !a.archived)!
    await api.put(`/accounts/${manual.id}/balance`, { balance: 1234.5 })
    const after = (await api.get<Account[]>('/accounts')).data.find((a) => a.id === manual.id)!
    expect(after.currentBalance).toBe(1234.5)
  })

  it('answers the connections panel routes', async () => {
    const status = (await api.get('/connections/status')).data
    expect(status.enableBanking.ready).toBe(true)
    const aspsps = (await api.get('/enable-banking/aspsps', { params: { country: 'FR' } })).data
    expect(aspsps.length).toBeGreaterThan(0)
    await expect(api.post('/institutions/1/sync')).resolves.toBeDefined()
  })

  it('lists every Enable Banking institution among the available banks', async () => {
    const aspsps = (await api.get<{ name: string }[]>('/enable-banking/aspsps', { params: { country: 'FR' } })).data
    const names = aspsps.map((a) => a.name)
    const { data } = await api.get<Institution[]>('/institutions')
    const refs = data.filter((i) => i.connectorType === 'ENABLE_BANKING').map((i) => i.externalRef)
    expect(refs.length).toBeGreaterThan(0)
    expect(names).toEqual(expect.arrayContaining(refs))
  })

  it('rejects an unknown route with a 404 axios error', async () => {
    await expect(api.get('/nope')).rejects.toMatchObject({ response: { status: 404 } })
  })
})
