// Importe zones, villes et instances de WoW Forever (nom FR, niveaux, territoire, zone parente)
// depuis les tooltips wowhead : https://nether.wowhead.com/forever/tooltip/zone/<id>?locale=2
// Usage : node scripts/import-zones.mjs   (derrière un proxy : NODE_USE_ENV_PROXY=1 node …)
// Requêtes une par une avec une pause : on reste poli avec le serveur.
import { writeFileSync } from 'node:fs'

const EK = [85, 130, 28, 139, 36, 267, 47, 45, 11, 1, 38, 51, 3, 46, 12, 44, 40, 10, 41, 8, 33, 4]
const KALIMDOR = [141, 148, 493, 618, 361, 16, 331, 406, 17, 14, 405, 215, 400, 15, 357, 490, 440, 1377]
// ville → zone qui l'entoure (les tooltips de ville n'indiquent pas toujours le lieu)
const CITIES = { 1497: 85, 1519: 12, 1537: 1, 1637: 14, 1638: 215, 1657: 141 }
const INSTANCES = [
  1581, 717, 718, 719, 721, 722, 491, 209, 796, 1337, 1176, 2100, 1477, 1584, 1583, 2557, 2057, 2017, 2437,
  2717, 2677, 1977, 3429, 3428, 3456, 2159,
]
// Corrections quand le tooltip ne suffit pas (lieu absent, type ou niveau manquant)
const OVERRIDES = {
  491: { parent: 17 }, // Kraal de Tranchebauge : Les Tarides
  3456: { parent: 139, type: 'Raid' }, // Naxxramas : Maleterres de l'est
  1583: { type: 'Donjon' }, // Pic Rochenoire est typé « Zone » chez wowhead
  2159: { type: 'Raid', min: 60, max: 60 }, // Repaire d'Onyxia
  2437: { parent: 14 }, // Gouffre de Ragefeu : sous Orgrimmar, en Durotar
  717: { parent: 12 }, // La Prison : Hurlevent, en Elwynn
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const strip = (s) => s.replace(/\s*\([^)]*\)\s*$/, '').trim() // « Bois de la Pénombre (Duskwood) » → FR seul

async function tooltip(id) {
  const res = await fetch(`https://nether.wowhead.com/forever/tooltip/zone/${id}?locale=2`)
  const d = await res.json()
  const t = d.tooltip ?? ''
  const lvl = t.match(/Niveau\s*(\d+)(?:-(\d+))?/)
  const field = (k) => t.match(new RegExp(`${k}\\s*:\\s*([^<]+)`))?.[1].trim()
  await sleep(250)
  return {
    id,
    name: strip(d.name),
    min: lvl ? Number(lvl[1]) : null,
    max: lvl ? Number(lvl[2] ?? lvl[1]) : null,
    type: field('Type'),
    territory: field('Territoire'),
    location: field('Lieu') ? strip(field('Lieu')) : null,
  }
}

const zones = []
for (const [continent, ids] of [['ek', EK], ['kalimdor', KALIMDOR]]) {
  for (const id of ids) zones.push({ ...(await tooltip(id)), continent })
}
const byName = new Map(zones.map((z) => [z.name, z.id]))

const cities = []
for (const [id, parent] of Object.entries(CITIES)) {
  const c = await tooltip(Number(id))
  cities.push({ id: c.id, name: c.name, territory: c.territory, parent })
}
const cityParent = new Map(cities.map((c) => [c.name, c.parent]))

const instances = []
for (const id of INSTANCES) {
  const i = { ...(await tooltip(id)), ...OVERRIDES[id] }
  i.parent ??= byName.get(i.location) ?? cityParent.get(i.location) ?? null
  if (!i.parent) console.warn('zone parente inconnue :', i.name, i.location)
  delete i.location
  instances.push(i)
}

const out = { source: 'wowhead.com/forever (tooltips de zone)', importedAt: new Date().toISOString().slice(0, 10), zones: zones.map(({ location, ...z }) => z), cities, instances }
writeFileSync(new URL('../src/features/map/zones.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
console.log(`${zones.length} zones, ${cities.length} villes, ${instances.length} instances`)
