import { install, useInstallPrompt } from '../../core/install'
import { useGames } from '../../core/store'
import { cloudState } from '../../core/sync'
import { FinishedGames, newestFirst, OngoingGames } from '../../shared/GameLists'
import { CopyGames } from './CopyGames'
import { Posters } from './Posters'
import { StorageNote } from './StorageNote'

export function HomePage() {
  const all = newestFirst(useGames()),
    cloud = cloudState.use(),
    canInstall = useInstallPrompt()
  return (
    <div className="wrap">
      {cloud === 'attente' && (
        <p className="soft" role="status">
          Recherche de vos parties enregistrées…
        </p>
      )}
      <OngoingGames games={all} />
      <h1>À quoi jouez-vous ?</h1>
      <Posters />
      <FinishedGames games={all} />
      <StorageNote empty={!all.length} />
      <div className="row">
        {canInstall && (
          <button className="go" onClick={install}>
            Installer sur cet appareil
          </button>
        )}
      </div>
      <CopyGames any={all.length > 0} />
    </div>
  )
}
