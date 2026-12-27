import { storageOk } from '../../core/storage'
import { cloudState } from '../../core/sync'

/** Tells where the games are saved. */
export function StorageNote({ empty }: { empty: boolean }) {
  const online = cloudState.use() === 'ok',
    local = storageOk.use()
  return (
    <p className="soft">
      {empty && 'Vos parties apparaîtront ici. '}
      {local
        ? 'Chaque manche validée est enregistrée sur cet appareil' + (online ? ' et en ligne.' : '.')
        : online
          ? 'Cet appareil bloque l’enregistrement local : les parties sont enregistrées en ligne.'
          : 'Attention, rien ne peut être enregistré pour l’instant : gardez cette page ouverte.'}
    </p>
  )
}
