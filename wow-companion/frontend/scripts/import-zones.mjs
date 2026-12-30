// Importe zones, villes et instances de WoW Forever (nom FR, niveaux, territoire, zone parente)
// depuis les tooltips wowhead : https://nether.wowhead.com/forever/tooltip/zone/<id>?locale=2
// Usage : node scripts/import-zones.mjs   (derrière un proxy : NODE_USE_ENV_PROXY=1 node …)
// Requêtes une par une avec une pause : on reste poli avec le serveur.
import { writeFileSync } from 'node:fs'

const EK = [85, 130, 28, 139, 36, 267, 47, 45, 11, 1, 38, 51, 3, 46, 12, 44, 40, 10, 41, 8, 33, 4, 16591]
const KALIMDOR = [141, 148, 493, 618, 361, 16, 331, 406, 17, 14, 405, 215, 400, 15, 357, 490, 440, 1377, 616, 16651]
const ZEPHRAS = [16593] // island outside both continents (Plane of Air)
// ville → zone qui l'entoure (les tooltips de ville n'indiquent pas toujours le lieu)
const CITIES = { 1497: 85, 1519: 12, 1537: 1, 1637: 14, 1638: 215, 1657: 141 }
const INSTANCES = [
  1581, 717, 718, 719, 721, 722, 491, 209, 796, 1337, 1176, 2100, 1477, 1584, 1583, 2557, 2057, 2017, 2437,
  2717, 2677, 1977, 3429, 3428, 3456, 2159,
  // New in Forever: 9 dungeons, then 2 raids
  16919, 16611, 16732, 16560, 16550, 16842, 16620, 16554, 16667, 16597, 16871,
]
// Corrections quand le tooltip ne suffit pas (lieu absent, type ou niveau manquant)
const OVERRIDES = {
  491: { parent: 17 }, // Kraal de Tranchebauge : Les Tarides
  3456: { parent: 139, type: 'Raid' }, // Naxxramas : Maleterres de l'est
  1583: { type: 'Donjon' }, // Pic Rochenoire est typé « Zone » chez wowhead
  2159: { type: 'Raid', min: 60, max: 60 }, // Repaire d'Onyxia
  2437: { parent: 14 }, // Gouffre de Ragefeu : sous Orgrimmar, en Durotar
  717: { parent: 12 }, // La Prison : Hurlevent, en Elwynn
  // Zones without levels on wowhead: estimated from player guides, which disagree (approx)
  616: { min: 55, max: 60, approx: true }, // Mont Hyjal
  16651: { min: 38, max: 45, approx: true }, // Shen'dralas
  // Forever dungeons: levels and locations announced by Blizzard ("Explore the New Dungeons")
  16919: { parent: 1, min: 13, max: 18 }, // Hall of Thanes: below Ironforge
  16611: { parent: 85, min: 15, max: 20 }, // Ruins of Lordaeron
  16732: { parent: 11, min: 24, max: 29 }, // Excavation Site: Wetlands
  16560: { parent: 36, min: 28, max: 33 }, // City of Dalaran (16544 is a second entry, tagged Sanctuary)
  16550: { parent: 33, min: 35, max: 40 }, // The Drowned City: off the Stranglethorn coast
  16842: { parent: 16591, min: 40, max: 45 }, // Krol'dok Stronghold
  16620: { parent: 15, min: 48, max: 53 }, // Alcaz Prison
  16554: { parent: 16, min: 55, max: 60 }, // Blackmaw Hold
  16667: { parent: 490, min: 58, max: 60 }, // The Shaper's Terrace
  16597: { parent: 616, min: 60, max: 60 }, // Hyjal Summit
  16871: { parent: 616, min: 60, max: 60 }, // The Barrow Deeps (also entered from Winterspring and Azshara)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// "[Name]": not translated on wowhead yet
const strip = (s) => s.replace(/^\[(.*)\]$/, '$1').replace(/\s*\([^)]*\)\s*$/, '').trim() // « Bois de la Pénombre (Duskwood) » → FR seul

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
for (const [continent, ids] of [['ek', EK], ['kalimdor', KALIMDOR], ['zephras', ZEPHRAS]]) {
  for (const id of ids) zones.push({ ...(await tooltip(id)), ...OVERRIDES[id], continent })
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
