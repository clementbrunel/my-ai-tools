// Importe les arbres de talents WoW Forever depuis les données du calculateur wowhead
// (https://www.wowhead.com/forever/talent-calc), en français.
// Usage : node scripts/import-talents.mjs [fichier]  → réécrit src/features/talents/data/<classe>.json
// Sans argument, télécharge la source ; derrière un proxy que Node n'utilise pas :
//   curl -o /tmp/talents.js '<SOURCE>' && node scripts/import-talents.mjs /tmp/talents.js
import { readFileSync, writeFileSync } from 'node:fs'

const SOURCE = 'https://nether.wowhead.com/forever/data/talents-classic?locale=2'
const OUT = new URL('../src/features/talents/data/', import.meta.url)

// Ordre des arbres tel qu'affiché en jeu ; ids d'arbres wowhead.
const CLASSES = {
  guerrier: [[161, 'Armes'], [164, 'Fureur'], [163, 'Protection']],
  mage: [[81, 'Arcanes'], [41, 'Feu'], [61, 'Givre']],
  voleur: [[182, 'Assassinat'], [181, 'Combat'], [183, 'Finesse']],
  pretre: [[201, 'Discipline'], [202, 'Sacré'], [203, 'Ombre']],
  chaman: [[261, 'Élémentaire'], [263, 'Amélioration'], [262, 'Restauration']],
  druide: [[283, 'Équilibre'], [281, 'Combat farouche'], [282, 'Restauration']],
  demoniste: [[302, 'Affliction'], [303, 'Démonologie'], [301, 'Destruction']],
  chasseur: [[361, 'Maîtrise des bêtes'], [363, 'Précision'], [362, 'Survie']],
  paladin: [[382, 'Sacré'], [383, 'Protection'], [381, 'Vindicte']],
}

const raw = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(SOURCE)).text()
const start = raw.indexOf('{')
// le fichier contient un seul WH.setPageData("…", {…}) suivi d'autres appels : on décode le premier objet
const data = JSON.parse(raw.slice(start, findObjectEnd(raw, start) + 1))

for (const [classId, trees] of Object.entries(CLASSES)) {
  const out = {
    classId,
    source: 'wowhead.com/forever/talent-calc',
    importedAt: new Date().toISOString().slice(0, 10),
    trees: trees.map(([treeId, name]) => {
      const talents = Object.values(data.talents[treeId]).sort((a, b) => a.row - b.row || a.col - b.col)
      // icône d'arbre : celle du talent ultime (dernière ligne), à défaut la première
      const icon = talents.at(-1).icon
      return {
        id: String(treeId),
        name,
        icon,
        talents: talents.map((t) => ({
          id: String(t.id),
          name: t.name,
          icon: t.icon,
          row: t.row,
          col: t.col,
          maxRank: t.ranks.length,
          spell: t.ranks[0],
          definition: t.definition, // id du talent côté armurerie Blizzard
          ranks: Object.keys(t.descriptions).sort((a, b) => a - b).map((k) => clean(t.descriptions[k])),
          ...(t.requires.length ? { requires: String(t.requires[0].id) } : {}),
        })),
      }
    }),
  }
  writeFileSync(new URL(`${classId}.json`, OUT), JSON.stringify(out, null, 1) + '\n')
  console.log(classId, out.trees.map((t) => `${t.name}:${t.talents.length}`).join(' '))
}

// Texte brut : <br> → saut de ligne, commentaires wowhead (<!--singular…-->, <!--sp…-->) et balises retirés.
function clean(html) {
  return html
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/(td|tr|table)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function findObjectEnd(s, i) {
  let depth = 0, inStr = false
  for (; i < s.length; i++) {
    const c = s[i]
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue }
    if (c === '"') inStr = true
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return i
  }
  throw new Error('objet non terminé')
}
