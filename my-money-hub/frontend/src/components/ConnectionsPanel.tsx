import { useEffect, useState } from 'react'
import { fetchAspsps, fetchConnectionStatus, syncInstitution } from '@/api/connections'
import { connectInstitution, createInstitution } from '@/api/institutions'
import type { Aspsp, ConnectionStatus, ConnectorStatus, ConnectorType, Institution } from '@/types'
import { CONNECTION_PRESETS } from './connectionPresets'

const CONNECTOR_LABEL: Record<ConnectorType, string> = {
  ENABLE_BANKING: 'Enable Banking',
  WOOB: 'woob',
  MANUAL: 'Saisie manuelle',
}

function consentLabel(institution: Institution) {
  if (!institution.sessionValidUntil) return 'Non connecté'
  const until = new Date(institution.sessionValidUntil)
  if (until < new Date()) return 'Consentement expiré'
  return `Connecté jusqu'au ${until.toLocaleDateString('fr-FR')}`
}

function StatusLine({ label, status }: { label: string; status: ConnectorStatus | undefined }) {
  if (!status) return null
  return (
    <li className="flex items-start gap-2 py-1 text-sm">
      <span
        className={`mt-1.5 h-2 w-2 flex-none rounded-full ${status.ready ? 'bg-green-600' : 'bg-mh-accent'}`}
        aria-hidden
      />
      <span>
        <b>{label}</b> — <span className="text-gray-600 dark:text-gray-300 break-words">{status.message}</span>
      </span>
    </li>
  )
}

interface Props {
  /** null while not loaded yet (or the load failed): nothing can be added until the existing list is known. */
  institutions: Institution[] | null
  /** Reloads the institutions; awaited so the panel never acts on a stale list. */
  onChanged: () => Promise<void> | void
}

/** Setup of every financial organisation: connector readiness, missing organisations, connect / sync actions. */
export default function ConnectionsPanel({ institutions, onChanged }: Props) {
  const [status, setStatus] = useState<ConnectionStatus | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aspsps, setAspsps] = useState<Aspsp[] | null>(null)

  useEffect(() => {
    fetchConnectionStatus()
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [])

  const known = new Set((institutions ?? []).map((i) => i.name.toLowerCase()))
  const missing = institutions ? CONNECTION_PRESETS.filter((p) => !known.has(p.name.toLowerCase())) : []
  const automated = (institutions ?? []).filter((i) => i.connectorType !== 'MANUAL')
  const aspspNames = aspsps ? new Set(aspsps.map((a) => a.name.toLowerCase())) : null

  async function run(key: string, action: () => Promise<void>, failure: string) {
    setBusy(key)
    setError(null)
    try {
      await action()
    } catch {
      setError(failure)
    } finally {
      setBusy(null)
    }
  }

  const addMissing = () =>
    run(
      'add',
      async () => {
        try {
          for (const preset of missing) await createInstitution(preset)
        } finally {
          // Also after a partial failure, so the ones already created drop out of `missing`.
          await onChanged()
        }
      },
      "Impossible d'ajouter les organismes — le backend est-il démarré ?",
    )

  const connect = (institution: Institution) =>
    run(
      `c${institution.id}`,
      async () => {
        window.location.href = await connectInstitution(institution.id)
      },
      `Impossible de démarrer la connexion à ${institution.name} — Enable Banking est-il configuré ?`,
    )

  const sync = (institution: Institution) =>
    run(
      `s${institution.id}`,
      async () => {
        await syncInstitution(institution.id)
        await onChanged()
      },
      `La synchronisation de ${institution.name} a échoué — voir les logs du backend.`,
    )

  const checkAspsps = () =>
    run(
      'aspsps',
      async () => setAspsps(await fetchAspsps('FR')),
      'Enable Banking ne répond pas — vérifie l’identifiant d’application et la clé privée.',
    )

  return (
    <section className="card mb-6" aria-labelledby="connections-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="connections-title" className="text-lg font-bold">
          Connexions
        </h2>
        {missing.length > 0 && (
          <button className="btn-secondary" onClick={addMissing} disabled={busy !== null}>
            {busy === 'add' ? 'Ajout…' : `Ajouter les ${missing.length} organismes manquants`}
          </button>
        )}
      </div>

      <ul className="mt-2">
        <StatusLine label="Enable Banking" status={status?.enableBanking} />
        <StatusLine label="woob" status={status?.woob} />
      </ul>

      {missing.length > 0 && (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          À ajouter : {missing.map((p) => `${p.name} (${CONNECTOR_LABEL[p.connectorType]})`).join(', ')}.
        </p>
      )}

      {error && <p className="mt-2 text-sm text-mh-danger">{error}</p>}

      {automated.length > 0 && (
        <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-700">
          {automated.map((institution) => {
            const unknownAspsp =
              institution.connectorType === 'ENABLE_BANKING' &&
              aspspNames !== null &&
              !aspspNames.has((institution.externalRef ?? '').toLowerCase())
            return (
              <li key={institution.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  {institution.name}{' '}
                  <span className="badge">{CONNECTOR_LABEL[institution.connectorType]}</span>{' '}
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {institution.connectorType === 'ENABLE_BANKING'
                      ? consentLabel(institution)
                      : `backend « ${institution.externalRef ?? '?'} »`}
                  </span>
                  {unknownAspsp && (
                    <span className="block text-sm text-mh-danger">
                      « {institution.externalRef} » n'est pas dans la liste Enable Banking : corriger le nom.
                    </span>
                  )}
                </span>
                <span className="flex gap-2">
                  {institution.connectorType === 'ENABLE_BANKING' && (
                    <button
                      className="btn-primary"
                      onClick={() => connect(institution)}
                      disabled={busy !== null || status?.enableBanking.ready === false}
                    >
                      {institution.sessionValidUntil ? 'Reconnecter' : 'Connecter'}
                    </button>
                  )}
                  <button
                    className="btn-secondary"
                    onClick={() => sync(institution)}
                    disabled={
                      busy !== null ||
                      (institution.connectorType === 'ENABLE_BANKING' && !institution.sessionValidUntil) ||
                      (institution.connectorType === 'WOOB' && status?.woob.ready === false)
                    }
                  >
                    {busy === `s${institution.id}` ? 'Synchro…' : 'Synchroniser'}
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {status?.enableBanking.ready && (
        <div className="mt-3">
          <button className="btn-secondary" onClick={checkAspsps} disabled={busy !== null}>
            {busy === 'aspsps' ? 'Vérification…' : 'Vérifier les banques Enable Banking'}
          </button>
          {aspsps && (
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {aspsps.length} banques disponibles en France. Enable Banking répond, les identifiants sont bons.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
