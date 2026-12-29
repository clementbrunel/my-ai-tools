import { useRef, useState } from 'react'
import { toast } from '../../core/toast'
import { exportGames, importGames } from '../../core/transfer'
import { Details } from '../../shared/Details'

export function CopyGames({ any }: { any: boolean }) {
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
    <Details ref={details} title="Copier les parties vers un autre appareil">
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
    </Details>
  )
}
