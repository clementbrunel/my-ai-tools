import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CLASS_BY_SLUG, classColor } from '../../lib/classes'
import { TALENT_DATA } from '../talents/data'
import { emptyBuild, encodeBuild, withRank } from '../talents/engine'
import { fetchCharacter } from './api'
import type { CharacterProfile, CharacterSummary, GearItem, Spec } from './types'

const QUALITY: Record<string, string> = {
  POOR: '#9d9d9d', COMMON: '#ffffff', UNCOMMON: '#1eff00', RARE: '#0070dd', EPIC: '#a335ee', LEGENDARY: '#ff8000', ARTIFACT: '#e6cc80',
}
const LEFT = ['head', 'neck', 'shoulder', 'back', 'chest', 'shirt', 'tabard', 'wrist']
const RIGHT = ['hand', 'waist', 'leg', 'foot', 'leftFinger', 'rightFinger', 'leftTrinket', 'rightTrinket']
const BOTTOM = ['weapon', 'offhand', 'ranged']
const SLOT_LABEL: Record<string, string> = {
  head: 'Tête', neck: 'Cou', shoulder: 'Épaules', back: 'Dos', chest: 'Torse', shirt: 'Chemise', tabard: 'Tabard', wrist: 'Poignets',
  hand: 'Mains', waist: 'Taille', leg: 'Jambes', foot: 'Pieds', leftFinger: 'Doigt', rightFinger: 'Doigt', leftTrinket: 'Bijou',
  rightTrinket: 'Bijou', weapon: 'Main droite', offhand: 'Main gauche', ranged: 'À distance',
}
const STAT_LABEL: Record<string, string> = {
  health: 'Points de vie', mana: 'Mana', rage: 'Rage', energy: 'Énergie', strength: 'Force', agility: 'Agilité',
  intellect: 'Intelligence', stamina: 'Endurance', spirit: 'Esprit', 'critical-strike': 'Critique', 'bonus-armor': 'Armure bonus',
  'attack-power': "Puissance d'attaque", 'attack-speed': "Vitesse d'attaque", 'attack-dps': 'DPS (arme)', 'spell-power': 'Puissance des sorts',
  'mana-regen': 'Régén. de mana', armor: 'Armure', dodge: 'Esquive', parry: 'Parade', block: 'Blocage', haste: 'Hâte',
}
const STAT_GROUPS: Record<string, string> = { General: 'Général', Attributes: 'Attributs', Enhancements: 'Améliorations', Attack: 'Attaque', Spell: 'Sorts', Defense: 'Défense' }
const PROFESSIONS: Record<string, string> = {
  Mining: 'Minage', Blacksmithing: 'Forge', Herbalism: 'Herboristerie', Skinning: 'Dépeçage', Alchemy: 'Alchimie',
  Leatherworking: 'Travail du cuir', Tailoring: 'Couture', Engineering: 'Ingénierie', Enchanting: 'Enchantement',
  Cooking: 'Cuisine', Fishing: 'Pêche', 'First Aid': 'Secourisme',
}

const fmt = (type: string, v: number) =>
  type === 'PERCENTAGE' ? `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %`
    : type === 'DECIMAL' ? v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
      : Math.round(v).toLocaleString('fr-FR')

function since(iso: string | null) {
  if (!iso) return ''
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000)
  if (h < 1) return "il y a moins d'une heure"
  if (h < 48) return `il y a ${h} h`
  return `il y a ${Math.round(h / 24)} jours`
}

/** Lien vers le calculateur avec le build du personnage (ids armurerie = champ definition des données wowhead). */
function useTalentLink(classSlug: string, specs: Spec[]) {
  const [link, setLink] = useState<string | null>(null)
  useEffect(() => {
    const classId = CLASS_BY_SLUG[classSlug]
    const loader = classId && TALENT_DATA[classId]
    if (!loader || !specs.length) return
    loader().then(({ default: data }) => {
      let build = emptyBuild(data)
      let found = 0
      for (const t of specs.flatMap((s) => s.talents)) {
        data.trees.forEach((tree, i) => {
          const match = tree.talents.find((x) => x.definition === t.id)
          if (match) { build = withRank(build, i, match.id, Math.min(t.rank, match.maxRank)); found++ }
        })
      }
      if (found) setLink(`/talents/${classId}?b=${encodeBuild(data, build)}`)
    })
  }, [classSlug, specs])
  return link
}

interface Props {
  region: string
  slug: string
  saved: boolean
  onSave: (c: CharacterSummary) => void
  onLoaded: (c: CharacterSummary) => void
}

export default function CharacterSheet({ region, slug, saved, onSave, onLoaded }: Props) {
  const [profile, setProfile] = useState<CharacterProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<GearItem | null>(null)

  useEffect(() => {
    setProfile(null)
    setError(null)
    fetchCharacter(region, slug)
      .then((p) => { setProfile(p); onLoaded(p.summary) })
      .catch((e: Error) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, slug])

  const talentLink = useTalentLink(profile?.summary.characterClass.slug ?? '', profile?.specs ?? [])

  if (error) return (
    <>
      <nav className="crumbs"><Link to="/persos">← Mes personnages</Link></nav>
      <p className="perso-error">{error}</p>
    </>
  )
  if (!profile) return <p className="sub">Chargement de la fiche…</p>

  const c = profile.summary
  const color = classColor(c.characterClass.slug)
  const bySlot = new Map(profile.gear.map((g) => [g.slot, g]))

  const slotButton = (slot: string) => {
    const g = bySlot.get(slot)
    if (!g) return <div key={slot} className="slot empty"><span className="slot__icon" /><span className="slot__txt"><small>{SLOT_LABEL[slot]}</small><b>—</b></span></div>
    return (
      <button key={slot} className={`slot${selected?.slot === slot ? ' sel' : ''}`} style={{ '--q': QUALITY[g.quality] ?? '#fff' } as React.CSSProperties}
        onClick={() => setSelected(selected?.slot === slot ? null : g)} aria-expanded={selected?.slot === slot}>
        <span className="slot__icon">{g.icon && <img src={g.icon} alt="" loading="lazy" />}</span>
        <span className="slot__txt"><small>{SLOT_LABEL[slot] ?? g.slotName}</small><b>{g.name}</b></span>
      </button>
    )
  }

  return (
    <>
      <nav className="crumbs"><Link to="/persos">← Mes personnages</Link></nav>
      <header className="perso-head" style={{ '--cc': color } as React.CSSProperties}>
        {c.avatar && <img className="perso-head__avatar" src={c.avatar} alt="" />}
        <div>
          <h1>{c.name} <span>{c.surname}</span></h1>
          <p>Niveau {c.level} · {c.race.name} <b>{c.characterClass.name}</b></p>
          <p className="mute">{c.faction === 'HORDE' ? 'Horde' : 'Alliance'} · {c.ruleset} · mis à jour {since(c.lastUpdated)}</p>
        </div>
        <div className="perso-head__actions">
          <button className={`chip${saved ? ' on' : ''}`} onClick={() => onSave(c)}>{saved ? '★ Dans ma liste' : '☆ Ajouter à ma liste'}</button>
          <a className="chip" href={profile.armoryUrl} target="_blank" rel="noreferrer">Armurerie</a>
        </div>
      </header>

      <section className="perso-grid">
        <div className="perso-gear">
          <h2>Équipement</h2>
          <div className="paperdoll" style={profile.background ? { backgroundImage: `url(${profile.background})` } : undefined}>
            <div className="paperdoll__col">{LEFT.map(slotButton)}</div>
            {profile.render && <img className="paperdoll__render" src={profile.render} alt={`${c.name} ${c.surname}`} />}
            <div className="paperdoll__col">{RIGHT.map(slotButton)}</div>
            <div className="paperdoll__bottom">{BOTTOM.map(slotButton)}</div>
          </div>
          {selected && (
            <div className="item-tip" style={{ '--q': QUALITY[selected.quality] ?? '#fff' } as React.CSSProperties} role="region" aria-label={selected.name}>
              <b className="item-tip__name">{selected.name}</b>
              {selected.binding && <span>{selected.binding}</span>}
              <span className="item-tip__row"><span>{selected.inventoryType}</span><span>{selected.itemSubclass}</span></span>
              {selected.weaponDamage && <span className="item-tip__row"><span>{selected.weaponDamage}</span><span>{selected.weaponSpeed}</span></span>}
              {selected.weaponDps && <span>{selected.weaponDps}</span>}
              {selected.armor != null && <span>Armure : {selected.armor}</span>}
              {selected.stats.map((s) => <span key={s}>{s}</span>)}
              {selected.requirements && <span>{selected.requirements}</span>}
              {selected.effects.map((e) => <span key={e} className="item-tip__use">{e}</span>)}
              {selected.set && <span className="item-tip__set">Ensemble : {selected.set}</span>}
              {selected.description && <span className="item-tip__desc">« {selected.description} »</span>}
              <a href={`https://www.wowhead.com/forever/item=${selected.itemId}`} target="_blank" rel="noreferrer">Voir sur wowhead</a>
            </div>
          )}
        </div>

        <div className="perso-side">
          <h2>Talents</h2>
          {profile.specs.length ? profile.specs.map((s) => (
            <div key={s.id} className="perso-spec">
              <div className="perso-spec__head">
                {s.icon && <img src={s.icon} alt="" />}
                <b>{s.name}</b><span>{s.spentPoints} points</span>
              </div>
              <div className="perso-talents">
                {s.talents.map((t) => (
                  <span key={t.id} className="perso-talent" title={`${t.name} (rang ${t.rank})\n${t.description ?? ''}`}>
                    {t.icon && <img src={t.icon} alt={t.name} loading="lazy" />}<i>{t.rank}</i>
                  </span>
                ))}
              </div>
            </div>
          )) : <p className="mute">Aucun talent.</p>}
          {talentLink && <Link className="chip on perso-calc" to={talentLink}>Ouvrir dans le calculateur</Link>}

          <h2>Caractéristiques</h2>
          <div className="perso-stats">
            {profile.stats.map((g) => {
              const rows = g.stats.filter((s) => s.value != null && STAT_LABEL[s.key] && (s.value !== 0 || g.name === 'Attributes'))
              if (!rows.length) return null
              return (
                <dl key={g.name}>
                  <dt className="perso-stats__group">{STAT_GROUPS[g.name] ?? g.name}</dt>
                  {rows.map((s) => <div key={s.key}><dt>{STAT_LABEL[s.key]}</dt><dd>{fmt(s.type, s.value!)}</dd></div>)}
                </dl>
              )
            })}
          </div>

          {profile.professions.length > 0 && (
            <>
              <h2>Métiers</h2>
              <ul className="perso-profs">
                {profile.professions.map((p) => (
                  <li key={p.name}>
                    {p.icon && <img src={p.icon} alt="" />}
                    <span>{PROFESSIONS[p.name] ?? p.name}<small>{p.skill} / {p.max}</small></span>
                    <span className="bar"><i style={{ width: `${p.max ? (100 * p.skill) / p.max : 0}%` }} /></span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {profile.pvp.honorableKills > 0 && <p className="mute">Victoires honorables : {profile.pvp.honorableKills}</p>}
        </div>
      </section>
    </>
  )
}
