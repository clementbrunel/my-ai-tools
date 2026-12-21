// In-browser fake backend for the preview build (VITE_PREVIEW=1): answers every /api call from
// mockData.ts so the static bundle can run as a claude.ai artifact without the Spring backend.
// Writes (balance entry, manual account, merge…) live in memory until the page is reloaded.
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { Account, Institution, LinxoImportReport } from '@/types'
import { accounts as seedAccounts, buildTransactions, institutions as seedInstitutions, netWorthHistory } from './mockData'

const institutions: Institution[] = structuredClone(seedInstitutions)
const accounts = structuredClone(seedAccounts)
let transactions = buildTransactions()

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

function publicAccount(a: (typeof accounts)[number]): Account {
  const { institutionId, ...rest } = a
  void institutionId
  return rest
}
const active = () => accounts.filter((a) => !a.archived)
const round = (n: number) => Math.round(n * 100) / 100
const total = () => round(active().reduce((sum, a) => sum + a.currentBalance, 0))

function body(config: InternalAxiosRequestConfig): Record<string, unknown> {
  if (typeof config.data === 'string' && config.data) return JSON.parse(config.data)
  if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) return config.data
  return {}
}

function linxoReport(dryRun: boolean): LinxoImportReport {
  const from = '2021-01-04'
  const to = '2025-06-30'
  return {
    dryRun,
    rowsRead: 1_842,
    rowsRejected: 0,
    errors: [],
    from,
    to,
    imported: dryRun ? 0 : 1_310,
    skippedDuplicate: 0,
    skippedOverlap: 532,
    accounts: [
      {
        connection: 'Boursorama',
        account: 'Compte courant',
        rows: 1_402,
        from,
        to,
        total: -1_204.33,
        action: 'LINK',
        accountId: 1,
        accountLabel: 'Compte courant',
        imported: dryRun ? 0 : 870,
        skippedDuplicate: 0,
        skippedOverlap: 532,
        syncStartsOn: '2024-03-01',
        balanceSnapshots: 54,
      },
      {
        connection: 'Société Générale',
        account: 'Ancien compte joint',
        rows: 440,
        from,
        to: '2023-11-30',
        total: 0,
        action: 'CREATE_ARCHIVED',
        accountId: null,
        accountLabel: null,
        imported: dryRun ? 0 : 440,
        skippedDuplicate: 0,
        skippedOverlap: 0,
        syncStartsOn: null,
        balanceSnapshots: 35,
      },
    ],
  }
}

function route(method: string, path: string, config: InternalAxiosRequestConfig): unknown {
  const params = (config.params ?? {}) as Record<string, string | number | undefined>
  let m: RegExpMatchArray | null

  if (method === 'get' && path === '/accounts') return accounts.map(publicAccount)
  if (method === 'get' && path === '/accounts/net-worth') return { total: total(), accounts: active().map(publicAccount) }
  if (method === 'get' && path === '/accounts/net-worth/history') return netWorthHistory(total())
  if (method === 'get' && path === '/institutions') return institutions
  if (method === 'post' && path === '/sync') {
    const now = new Date().toISOString()
    accounts.forEach((a) => {
      if (a.connectorType !== 'MANUAL') a.lastSyncedAt = now
    })
    return null
  }
  if (method === 'get' && path === '/connections/status') {
    return {
      enableBanking: { ready: true, message: 'Application Enable Banking configurée (aperçu)' },
      woob: { ready: true, message: 'woob 3.7 détecté, backend bnp configuré (aperçu)' },
    }
  }
  if (method === 'get' && path === '/enable-banking/aspsps') {
    const country = String(params.country ?? 'FR')
    return ['Boursorama', 'N26', 'Revolut', 'Fortuneo', 'Hello bank!', 'Crédit Agricole'].map((name) => ({
      name,
      country,
      maxConsentDays: 180,
    }))
  }
  if (method === 'post' && (m = path.match(/^\/institutions\/(\d+)\/sync$/))) {
    const now = new Date().toISOString()
    accounts.forEach((a) => {
      if (a.institutionId === Number(m![1]) && a.connectorType !== 'MANUAL') a.lastSyncedAt = now
    })
    return null
  }
  if (method === 'post' && path === '/institutions') {
    const req = body(config) as unknown as Institution
    const inst: Institution = {
      id: Math.max(...institutions.map((i) => i.id)) + 1,
      name: req.name,
      type: req.type,
      connectorType: req.connectorType,
      externalRef: req.externalRef ?? null,
      externalCountry: req.externalCountry ?? null,
      sessionValidUntil: null,
    }
    institutions.push(inst)
    return inst
  }
  if (method === 'post' && (m = path.match(/^\/institutions\/(\d+)\/connect$/))) {
    const inst = institutions.find((i) => i.id === Number(m![1]))
    if (inst) inst.sessionValidUntil = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10)
    // The real flow leaves for the bank's consent page; the preview just stays where it is.
    return { url: `#${window.location.hash.slice(1) || '/'}` }
  }
  if (method === 'post' && (m = path.match(/^\/institutions\/(\d+)\/accounts$/))) {
    const inst = institutions.find((i) => i.id === Number(m![1]))
    if (!inst) throw new HttpError(404, 'Institution inconnue')
    if (inst.connectorType !== 'MANUAL') throw new HttpError(409, 'Institution non manuelle')
    const req = body(config)
    const acc = {
      id: Math.max(...accounts.map((a) => a.id)) + 1,
      institutionId: inst.id,
      institutionName: inst.name,
      label: String(req.label),
      iban: null,
      currency: String(req.currency ?? 'EUR'),
      type: req.type as Account['type'],
      connectorType: inst.connectorType,
      currentBalance: Number(req.initialBalance),
      lastSyncedAt: new Date().toISOString(),
      archived: false,
    }
    accounts.push(acc)
    return publicAccount(acc)
  }
  if (method === 'put' && (m = path.match(/^\/accounts\/(\d+)\/balance$/))) {
    const acc = accounts.find((a) => a.id === Number(m![1]))
    if (!acc) throw new HttpError(404, 'Compte inconnu')
    acc.currentBalance = Number(body(config).balance)
    acc.lastSyncedAt = new Date().toISOString()
    return publicAccount(acc)
  }
  if (method === 'post' && (m = path.match(/^\/accounts\/(\d+)\/merge$/))) {
    const source = accounts.find((a) => a.id === Number(m![1]))
    const target = accounts.find((a) => a.id === Number(body(config).targetId))
    if (!source || !target) throw new HttpError(404, 'Compte inconnu')
    transactions = transactions.map((t) => (t.accountId === source.id ? { ...t, accountId: target.id } : t))
    accounts.splice(accounts.indexOf(source), 1)
    return publicAccount(target)
  }
  if (method === 'post' && path === '/import/linxo') {
    const form = config.data instanceof FormData ? config.data : null
    return linxoReport(form?.get('dryRun') !== 'false')
  }
  if (method === 'get' && path === '/transactions') {
    const page = Number(params.page ?? 0)
    const size = Number(params.size ?? 50)
    const q = String(params.q ?? '').toLowerCase()
    const visible = new Set(active().map((a) => a.id))
    const items = transactions
      .filter((t) => (params.accountId ? t.accountId === Number(params.accountId) : visible.has(t.accountId)))
      .filter((t) => !q || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate) || b.id - a.id)
    const slice = items.slice(page * size, (page + 1) * size).map((t) => {
      const acc = accounts.find((a) => a.id === t.accountId)!
      return { ...t, accountLabel: acc.label, institutionName: acc.institutionName, currency: acc.currency }
    })
    return { items: slice, page, size, total: items.length, hasMore: (page + 1) * size < items.length }
  }
  throw new HttpError(404, `Pas de donnée d'aperçu pour ${method.toUpperCase()} ${path}`)
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const method = (config.method ?? 'get').toLowerCase()
  const path = (config.url ?? '').replace(/^\/api/, '').split('?')[0]
  const respond = (status: number, data: unknown): AxiosResponse => ({
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
    request: {},
  })
  try {
    return respond(200, route(method, path, config))
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500
    const response = respond(status, { message: (e as Error).message })
    throw new AxiosError((e as Error).message, String(status), config, {}, response)
  }
}
