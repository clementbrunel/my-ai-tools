import { useRef, useState } from 'react'
import { install, useInstallPrompt } from '../core/install'
import { go } from '../core/session'
import { exportGames, importGames, useStore } from '../core/store'
import { toast } from '../core/toast'
import { GAMES } from '../games'
import { FinishedGames, newestFirst, OngoingGames } from '../shared/GameLists'
import { Scene } from '../shared/Scene'

const DEMO_PLAYERS = [{ c: 0 }, { c: 1 }, { c: 3 }]

function CopyGames({ any }: { any: boolean }) {
  const [text, setText] = useState(''),
    details = useRef<HTMLDetailsElement>(null),
    field = useRef<HTMLTextAreaElement>(null)
  async function copy() {
    const all = exportGames()
    try {
      await navigator.clipboard.writeText(all)
      toast('Parties copiées.')
    } catch {
      setText(all)
      setTimeout(() => field.current?.select())
      toast('Copie bloquée : copiez le texte affiché.')
    }
  }
  function paste() {
    const n = importGames(text)
    if (n < 0) return toast('Aucune partie reconnue dans ce texte.')
    setText('')
    details.current!.open = false
    toast(n > 1 ? n + ' parties ajoutées.' : n ? '1 partie ajoutée.' : 'Ces parties sont déjà à jour ici.')
  }
  return (
    <details ref={details}>
      <summary>Copier les parties vers un autre appareil</summary>
      <p>Copiez vos parties ici, puis collez-les dans la feuille de scores de l’autre appareil.</p>
      <div className="row" style={{ margin: '12px 0' }}>
        {any && (
          <button className="line" onClick={copy}>
            Copier mes parties
          </button>
        )}
      </div>
      <label htmlFor="colle">Parties à ajouter</label>
      <textarea
        id="colle"
        ref={field}
        rows={3}
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button className="line" onClick={paste}>
        Ajouter ces parties
      </button>
    </details>
  )
}

export function HomePage() {
  const { games, cloud, localOk } = useStore(),
    canInstall = useInstallPrompt(),
    all = newestFirst(games)
  const storage = localOk
    ? 'Chaque manche validée est enregistrée sur cet appareil' + (cloud === 'ok' ? ' et en ligne.' : '.')
    : cloud === 'ok'
      ? 'Cet appareil bloque l’enregistrement local : les parties sont enregistrées en ligne.'
      : 'Attention, rien ne peut être enregistré pour l’instant : gardez cette page ouverte.'
  return (
    <div className="wrap">
      {cloud === 'attente' && (
        <p className="soft" role="status">
          Recherche de vos parties enregistrées…
        </p>
      )}
      <OngoingGames games={all} />
      <h1>À quoi jouez-vous ?</h1>
      <div className="posters">
        {Object.entries(GAMES).map(([id, def]) => (
          <button key={id} className={`poster t-${id}`} onClick={() => go('nouveau-' + id)}>
            <Scene def={def} players={DEMO_PLAYERS} totals={def.demo} target={15} poster />
            <div className="cap">
              <h2>{def.nom}</h2>
              <p>{def.tagline}</p>
            </div>
          </button>
        ))}
      </div>
      <FinishedGames games={all} />
      <p className="soft">
        {!all.length && 'Vos parties apparaîtront ici. '}
        {storage}
      </p>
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
