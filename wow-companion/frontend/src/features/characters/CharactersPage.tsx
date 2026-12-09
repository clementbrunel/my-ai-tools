import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { classColor } from '../../lib/classes'
import { load, save } from '../../lib/storage'
import { fetchCharacter, isPreview, searchCharacters } from './api'
import CharacterSheet from './CharacterSheet'
import type { CharacterSummary } from './types'
import './characters.css'

const LIST_KEY = 'persos:list'

export default function CharactersPage() {
  const { '*': rest = '' } = useParams()
  const [region, slug] = rest.split('/')
  return region && slug ? <CharacterRoute region={region} slug={decodeURIComponent(slug)} /> : <MyCharacters />
}

function CharacterRoute({ region, slug }: { region: string; slug: string }) {
  const [list, setList] = useState<CharacterSummary[]>(load<CharacterSummary[]>(LIST_KEY) ?? [])
  const saved = list.some((c) => c.region === region && c.slug === slug)
  return (
    <CharacterSheet
      region={region}
      slug={slug}
      saved={saved}
      onSave={(c) => {
        const next = saved ? list.filter((x) => !(x.region === region && x.slug === slug)) : [...list, c]
        setList(next)
        save(LIST_KEY, next)
      }}
      onLoaded={(c) => {
        // garde la liste à jour (niveau, avatar) quand on rouvre une fiche
        if (!saved) return
        const next = list.map((x) => (x.region === region && x.slug === slug ? c : x))
        setList(next)
        save(LIST_KEY, next)
      }}
    />
  )
}

function CharacterRow({ c }: { c: CharacterSummary }) {
  return (
    <Link className="perso-row" to={`/persos/${c.region}/${encodeURIComponent(c.slug)}`} style={{ '--cc': classColor(c.characterClass.slug) } as React.CSSProperties}>
      {c.avatar ? <img src={c.avatar} alt="" loading="lazy" /> : <span className="perso-row__ph" />}
      <span className="perso-row__txt">
        <b>{c.name} {c.surname}</b>
        <small>Niv. {c.level} · {c.race.name} <i>{c.characterClass.name}</i> · {c.ruleset}</small>
      </span>
      <span className={`faction ${c.faction?.toLowerCase()}`} aria-label={c.faction}>{c.faction === 'HORDE' ? 'H' : 'A'}</span>
    </Link>
  )
}

function MyCharacters() {
  const navigate = useNavigate()
  const list = load<CharacterSummary[]>(LIST_KEY) ?? []
  const [q, setQ] = useState('')
  const [results, setResults] = useState<CharacterSummary[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { setError(null) }, [q])

  async function onSearch(e: React.FormEvent) {
    e.preventDefault()
    const query = q.trim()
    if (query.length < 2) return
    setBusy(true)
    setError(null)
    try {
      // « prénom nom » exact → on tente directement la fiche
      const parts = query.split(/\s+/)
      if (parts.length === 2) {
        const slug = parts.join('-').toLowerCase()
        try {
          await fetchCharacter('eu', slug)
          navigate(`/persos/eu/${encodeURIComponent(slug)}`)
          return
        } catch { /* pas trouvé : on passe à la recherche */ }
      }
      setResults(await searchCharacters(parts[0]))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Mes personnages</h1>
      {isPreview && <p className="warn">Aperçu sans serveur : seule la fiche de Hasto Forever est disponible (données figées).</p>}

      {list.length > 0 ? (
        <div className="perso-list">{list.map((c) => <CharacterRow key={c.region + c.slug} c={c} />)}</div>
      ) : (
        <p className="sub">Aucun personnage pour l'instant. Cherche le tien ci-dessous, puis ajoute-le à ta liste.</p>
      )}

      <h2>Ajouter un personnage</h2>
      <form className="perso-search" onSubmit={onSearch} role="search">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Prénom ou « prénom nom »"
          aria-label="Nom du personnage" autoComplete="off" enterKeyHint="search" />
        <button className="chip on" type="submit" disabled={busy || q.trim().length < 2}>{busy ? 'Recherche…' : 'Chercher'}</button>
      </form>
      <p className="sub perso-hint">Armurerie officielle WoW Forever (Europe). Un personnage y apparaît dès le niveau 10, tel qu'à sa dernière déconnexion.</p>
      {error && <p className="perso-error">{error}</p>}
      {results && (
        results.length ? (
          <div className="perso-list">{results.map((c) => <CharacterRow key={c.region + c.slug} c={c} />)}</div>
        ) : <p className="sub">Aucun personnage trouvé.</p>
      )}
    </>
  )
}
