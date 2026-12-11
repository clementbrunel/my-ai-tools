import type { CharacterProfile, CharacterSummary } from './types'

// Le navigateur ne peut pas lire l'armurerie Blizzard directement (pas d'en-têtes CORS) :
// le backend s'en charge. Dans l'aperçu publié en artefact, il n'y a pas de backend :
// on sert des données figées (preview-fixture.json, images embarquées par le build d'aperçu).
const PREVIEW = !!import.meta.env.VITE_PREVIEW

type Fixture = { search: CharacterSummary[]; profiles: Record<string, CharacterProfile> }
let fixture: Promise<Fixture> | null = null
const loadFixture = () => (fixture ??= import('./preview-fixture.json').then((m) => localizeUrls(m.default as unknown as Fixture)))

/** Dans l'aperçu, les images Blizzard sont copiées dans ./persos/ (scripts/fetch-preview-persos.sh). */
export function localizeUrls<T>(data: T): T {
  return JSON.parse(JSON.stringify(data), (_k, v) =>
    typeof v === 'string' && v.startsWith('https://render.worldofwarcraft.com/')
      ? './persos/' + v.slice('https://render.worldofwarcraft.com/'.length).replaceAll('/', '_')
      : v,
  )
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.message ?? body?.error ?? `Erreur ${res.status}`)
  }
  return res.json()
}

export async function searchCharacters(q: string, region = 'eu'): Promise<CharacterSummary[]> {
  if (PREVIEW) {
    const f = await loadFixture()
    return f.search.filter((c) => `${c.name} ${c.surname}`.toLowerCase().includes(q.trim().toLowerCase()))
  }
  return get(`/api/characters/search?q=${encodeURIComponent(q)}&region=${region}`)
}

export async function fetchCharacter(region: string, slug: string): Promise<CharacterProfile> {
  if (PREVIEW) {
    const p = (await loadFixture()).profiles[`${region}/${slug}`]
    if (!p) throw new Error("Aperçu : seule la fiche de démonstration est disponible (pas de backend).")
    return p
  }
  return get(`/api/characters/${region}/${encodeURIComponent(slug)}`)
}

export const isPreview = PREVIEW
