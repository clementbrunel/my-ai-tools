import { fill, html } from './dom.js'
import { mergeGame, same } from './merge.js'
import { awardEvent, betWon, EVENTS, heldEvents, seaSaltScores, seaSaltTarget, seaSaltTie } from './rules.js'

/* ---------- Game catalogue: to add a game, add an entry here, a .t-<id> theme in style.css and a scene below ----------
   Persisted fields keep their French names (jeu, joueurs, manches, cible, sens, fini, premier, gagnant, cree, maj): never rename them,
   saved games rely on them. */
const GAMES = {
  odin: {
    nom: 'Odin',
    min: 2,
    max: 6,
    sens: 'bas',
    keypad: true,
    turnOrder: true,
    targets: [
      [10, '10, courte'],
      [15, '15, classique'],
      [20, '20, longue'],
      [0, 'Une seule manche'],
    ],
    cible: 15,
    extendable: true,
    demo: [0, 0, 0],
    tagline: 'Videz votre main avant les autres : chaque carte restante coûte un point.',
    question: 'Cartes restantes en main',
    rules: [
      'Chaque manche commence avec 9 cartes par personne.',
      'On pose des cartes de même valeur ou de même couleur, en formant un nombre strictement supérieur à celui du centre, avec autant de cartes ou une de plus.',
      'Après avoir posé, on reprend en main une des cartes qui étaient au centre.',
      'La manche s’arrête dès qu’une main est vide. Chaque carte restante vaut 1 point.',
      'La partie s’arrête quand quelqu’un atteint le seuil. Le plus petit total gagne, et une égalité se partage.',
      'À deux, la règle conseille de retirer deux couleurs du paquet.',
    ],
  },
  seasalt: {
    nom: 'Sea Salt & Paper',
    min: 2,
    max: 4,
    sens: 'haut',
    turnOrder: true,
    endings: true,
    tieBreak: seaSaltTie,
    options: [
      {
        id: 'salt',
        nom: 'Extra Salt',
        rules: [
          'Panier de crabes : 1 point par crabe. Il ne compte pas comme un crabe.',
          'Nageur et méduse : 1 point. Au prochain tour, les autres prennent seulement la première carte de la pioche, sans poser de carte ni finir la manche.',
          'Homard et crabe : 1 point. Regardez les cinq premières cartes de la pioche, gardez-en une, puis mélangez les autres dans la pioche.',
          'Étoile de mer, posée avec une paire : 2 points de plus, donc 3 en tout, mais l’effet de la paire est annulé.',
          'Hippocampe : remplace une carte manquante d’une collection dont vous avez déjà une carte, sans dépasser le maximum de cette collection.',
        ],
      },
      {
        id: 'pepper',
        nom: 'Extra Pepper',
        rules: [
          'Au début de chaque manche, révélez une carte événement : sa règle vaut pour tout le monde pendant la manche.',
          'En fin de manche, la carte marquée + va au plus haut total, la carte marquée − au plus bas. En cas d’égalité, elle est défaussée.',
          'La règle ne vaut alors que pour la personne qui a la carte, tant qu’elle garde sa place. On ne conserve qu’une seule carte.',
        ],
      },
    ],
    targetFor: seaSaltTarget,
    demo: [6, 11, 3],
    tagline: 'Dites stop, ou tentez la dernière chance : le plus haut total gagne.',
    question: 'Points des cartes, en main et posées',
    rules: [
      'Avec au moins 7 points, on peut finir la manche à la fin de son tour.',
      'Stop : la manche s’arrête, chacun marque les points de ses cartes.',
      'Dernière chance : les autres jouent encore un tour. Si personne ne dépasse la personne qui a parié, elle marque ses cartes et son bonus couleur, les autres leur seul bonus couleur. Sinon, elle ne marque que son bonus couleur et les autres marquent leurs cartes.',
      'Bonus couleur : 1 point par carte de sa couleur la plus présente.',
      'Paires de crabes, de bateaux, de poissons, ou nageur et requin : 1 point chacune.',
      'Coquillages, de 1 à 6 : 0, 2, 4, 6, 8, 10. Poulpes, de 1 à 5 : 0, 3, 6, 9, 12.',
      'Pingouins, de 1 à 3 : 1, 3, 5. Marins, 1 ou 2 : 0, 5.',
      'Phare : 1 par bateau. Banc de poissons : 1 par poisson. Colonie : 2 par pingouin. Capitaine : 3 par marin.',
      'Sirène : 1 point par carte de sa couleur la plus présente, puis de la suivante pour chaque autre sirène. Quatre sirènes font gagner la partie.',
      'En cas d’égalité finale, la personne qui a marqué le plus de points dans la dernière manche gagne.',
      'Si la pioche est vide à la fin d’un tour, la manche s’arrête et personne ne marque : ne la notez pas.',
    ],
  },
  libre: {
    nom: 'Autre jeu',
    min: 1,
    max: 8,
    demo: [3, 9, 5],
    tagline: 'Une feuille à régler vous-même : le plus haut ou le plus bas total gagne.',
    question: 'Points de la manche',
  },
}
const COLORS = ['#e0443e', '#3d7fe0', '#3f9b4f', '#f2b820', '#8e5bd0', '#f07f2e', '#19a3a3', '#e05c9c']
const $ = (i) => document.getElementById(i),
  app = $('app')
const points = (n) => n + (Math.abs(n) > 1 ? ' points' : ' point')
const joinNames = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1))

/* ---------- Data ---------- */
let games = {},
  dirty = {},
  deleted = {},
  synced = {}, // last online version of each game, to merge edits made on two devices
  unknown = {}, // saved games this version cannot read: kept as they are
  db = null,
  readOnly = false,
  form = null,
  entry = null,
  view = ''
let installPrompt = null
let cloud = 'attente',
  localOk = true // attente (waiting) | ok | absent
const busy = {},
  sent = {},
  KEY = 'feuille-scores-v1',
  ENTRY_KEY = 'feuille-scores-saisie'
const readStore = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {}
  } catch {
    return {}
  }
}
// Saved games can come from a paste, the shared database or another page of the same origin: check every field we display.
const validGame = (g) =>
  g &&
  typeof g.id === 'string' &&
  /^[a-z0-9]{4,40}$/.test(g.id) &&
  Object.hasOwn(GAMES, g.jeu) &&
  Number.isFinite(g.maj) &&
  Number.isFinite(g.cree) &&
  (g.cible == null || Number.isFinite(g.cible)) &&
  Number.isInteger(g.premier) &&
  (g.options == null || (Array.isArray(g.options) && g.options.every((o) => typeof o === 'string'))) &&
  (g.gagnant == null || (Number.isInteger(g.gagnant) && !!g.joueurs?.[g.gagnant])) &&
  Array.isArray(g.joueurs) &&
  g.joueurs.length > 0 &&
  g.joueurs.every((j) => j && typeof j.n === 'string' && Number.isInteger(j.c)) &&
  Array.isArray(g.manches) &&
  g.manches.every((m) => Array.isArray(m?.s) && m.s.length === g.joueurs.length && m.s.every(Number.isFinite))
// Merges with what this device already holds (another tab included): the most recent version wins.
function mergeStore(x) {
  for (const [id, g] of Object.entries(x.base || {})) if (validGame(g) && !(synced[id]?.maj >= g.maj)) synced[id] = g
  for (const [id, g] of Object.entries(x.parties || {}))
    if (!validGame(g)) unknown[id] = g
    else if (!(games[id]?.maj >= g.maj) && !(deleted[id] >= g.maj)) {
      games[id] = g
      delete deleted[id]
      if (x.sales?.[id]) dirty[id] = 1
    }
  for (const [id, m] of Object.entries(x.supp || {}))
    if (!(deleted[id] >= m) && !(games[id]?.maj > m)) {
      delete games[id]
      deleted[id] = m
      if (x.sales?.[id]) dirty[id] = 1
    }
}
{
  const x = readStore(KEY)
  mergeStore(x)
  dirty = x.sales || {}
}
const saveLocal = () => {
  mergeStore(readStore(KEY))
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ parties: { ...unknown, ...games }, sales: dirty, supp: deleted, base: synced }),
    )
  } catch {
    localOk = false
  }
}
// The half-entered round and the open screen are kept too.
const saveEntry = () => {
  try {
    localStorage.setItem(ENTRY_KEY, JSON.stringify({ form, saisie: entry, h: location.hash.slice(1) }))
  } catch {
    localOk = false
  }
}
addEventListener('storage', (e) => {
  if (e.key === KEY) {
    mergeStore(readStore(KEY))
    refresh()
  }
})
function saveGame(g) {
  g.maj = Math.max(Date.now(), (g.maj || 0) + 1, (deleted[g.id] || 0) + 1)
  delete deleted[g.id]
  games[g.id] = g
  dirty[g.id] = 1
  saveLocal()
  push(g.id)
}
function deleteGame(id) {
  deleted[id] = Math.max(Date.now(), (games[id]?.maj || 0) + 1)
  delete games[id]
  dirty[id] = 1
  saveLocal()
  push(id)
}
// Brings an online version into this device. Returns true when something changed here.
function reconcile(id, remote) {
  const local = games[id],
    known = local?.maj || deleted[id] || 0
  if (remote.suppr) {
    if (!(remote.maj > known)) return false
    delete games[id]
    delete dirty[id]
    delete synced[id]
    deleted[id] = remote.maj
    return !!local
  }
  if (!validGame(remote)) return false
  const copy = structuredClone(remote)
  if (!local || !dirty[id]) {
    if (local && remote.maj === known) synced[id] = copy
    if (!(remote.maj > known)) return false
    games[id] = copy
    synced[id] = structuredClone(remote)
    delete deleted[id]
    delete dirty[id]
    return true
  }
  // Unsent changes here: merge, unless this is the version we started from or our own write coming back
  if (remote.maj === synced[id]?.maj || remote.maj === sent[id]) return false
  const { game, conflict } = mergeGame(local, remote, synced[id])
  games[id] = game
  synced[id] = copy
  if (conflict) {
    const apart = structuredClone(local)
    apart.id = newId()
    apart.titre = gameName(local) + ' (autre version)'
    saveGame(apart)
    toast('Deux appareils ont noté des manches différentes : les deux versions sont gardées.')
  }
  return true
}
async function push(id, attempt = 0) {
  if (!db || cloud !== 'ok' || busy[id] || !dirty[id] || readOnly) return
  busy[id] = 1
  let again = false
  try {
    const ref = db.doc('parties/' + id),
      snap = await ref.get()
    if (snap.exists && reconcile(id, snap.data())) {
      saveLocal()
      refresh()
    }
    const g = games[id],
      v = g ? g.maj : deleted[id]
    if (v && dirty[id]) {
      const body = g ? structuredClone(g) : { suppr: true, maj: v }
      sent[id] = v
      await ref.set(body)
      if (g) synced[id] = body
      else delete synced[id]
      if ((games[id]?.maj || deleted[id]) === v) delete dirty[id]
      else again = true
      saveLocal()
    }
  } catch (e) {
    if (e?.code === 'invalid_argument') {
      readOnly = true
      toast('Vous pouvez consulter cette feuille, mais pas la modifier.')
    } else if (attempt < 5) setTimeout(() => push(id, attempt + 1), 1500 * 2 ** attempt)
    else toast('Pas de connexion : le score reste noté sur cet appareil.')
  }
  busy[id] = 0
  if (again) push(id)
}
const pushAll = () => Object.keys(dirty).forEach((id) => push(id))
addEventListener('online', pushAll)
function receive(s) {
  const seen = {}
  let changed = false
  for (const d of s.docs) {
    const r = d.data()
    if (!r) continue
    seen[d.id] = 1
    if (reconcile(d.id, r)) changed = true
  }
  if (!s.metadata.fromCache) {
    if (cloud !== 'ok') {
      cloud = 'ok'
      changed = true
    }
    // A game missing online is never erased here: it is sent again, like every change not sent yet.
    for (const id in games) if (!seen[id]) dirty[id] = 1
    pushAll()
  }
  if (changed) {
    saveLocal()
    refresh()
  }
}
async function connect() {
  setTimeout(() => {
    if (cloud === 'attente') {
      cloud = 'absent'
      refresh()
    }
  }, 10000)
  try {
    db = (await window.claude?.use('db')) || null
  } catch {}
  if (!db) {
    cloud = 'absent'
    refresh()
    return
  }
  db.collection('parties').onSnapshot(receive, () => {
    cloud = 'absent'
    toast('Synchronisation interrompue : les scores restent sur cet appareil.')
  })
}

/* ---------- Scoring ---------- */
// Rounded: decimal scores must not add up to 0.30000000000000004
const totals = (g) => g.joueurs.map((_, i) => Math.round(g.manches.reduce((a, m) => a + (+m.s[i] || 0), 0) * 1e6) / 1e6)
function status(g) {
  const t = totals(g),
    n = g.manches.length,
    best = g.sens === 'bas' ? Math.min(...t) : Math.max(...t)
  if (g.gagnant != null) return { t, n, best, over: true, winners: [g.joueurs[g.gagnant].n] }
  const over = n > 0 && (!!g.fini || g.cible === 0 || (g.cible > 0 && t.some((x) => x >= g.cible)))
  const first = n ? t.flatMap((x, i) => (x === best ? [i] : [])) : [],
    { tieBreak } = GAMES[g.jeu],
    winners = over && first.length > 1 && tieBreak ? tieBreak(first, g.manches[n - 1].s) : first
  return { t, n, best, over, winners: winners.map((i) => g.joueurs[i].n), tieBroken: winners.length < first.length }
}
// Who starts a round: clockwise from the first starter, or the player after the one who ended the previous round
function starterOf(g, round) {
  const n = g.joueurs.length,
    caller = GAMES[g.jeu].endings && g.manches[round - 1]?.par
  return g.joueurs[(Number.isInteger(caller) ? caller + 1 : g.premier + round) % n]
}
const gameName = (g) => g.titre || GAMES[g.jeu].nom

/* ---------- Drawings ---------- */
const BEARDS = ['#c8622a', '#e9c46a', '#6b4229', '#d9d4cc', '#30282a', '#a8432f']
const viking = (c, i) => {
  const b = BEARDS[i % 6]
  return html`<svg viewBox="0 0 130 124" aria-hidden="true">
<path d="M64 8v52" stroke="#5b3620" stroke-width="5"/>
<path d="M30 12q34 -10 68 0q8 22 0 44q-34 -9 -68 0q-8 -22 0 -44z" fill="#fff6e3"/><path d="M47 8.500q-7 22 0 44l12 -1.500q-5 -22 0 -44zM81 8.500l-12 -1.500q5 22 0 44l12 1.500q7 -22 0 -44z" fill="${c}"/>
<path d="M42 100q0 -28 23 -28t23 28z" fill="${c}"/><path d="M65 72q23 0 23 28h-12q0 -20 -11 -28z" fill="#0003"/>
<path d="M46 52q-14 -2 -14 -17q9 9 18 8zM84 52q14 -2 14 -17q-9 9 -18 8z" fill="#fff3d6" stroke="#0004"/>
<ellipse cx="65" cy="61" rx="18" ry="16" fill="#f3b98d"/>
${i % 3 === 1 ? html`<path d="M45 62v26M85 62v26" stroke="${b}" stroke-width="7" stroke-linecap="round"/>` : ''}
<path d="M46 62q5 5 19 3q14 2 19 -3q3 ${i % 2 ? 22 : 32} -19 ${i % 2 ? 28 : 36}q-22 ${i % 2 ? -6 : -4} -19 ${i % 2 ? -28 : -36}z" fill="${b}"/>
<path d="M58 71q7 5 14 0" stroke="#5a2418" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="65" cy="64" r="4.500" fill="#e2966b"/>
<circle cx="58" cy="58" r="2.600" fill="#1d1a16"/><circle cx="72" cy="58" r="2.600" fill="#1d1a16"/>
<path d="M45 54q0 -22 20 -22t20 22q-20 -6 -40 0z" fill="#9fb0b8"/><path d="M65 32q20 0 20 22l-9 -2q0 -14 -11 -20z" fill="#0002"/><path d="M44 55q21 -8 42 0v-6q-21 -7 -42 0z" fill="#5f7078"/>
<path d="M8 74q-4 -14 7 -19q-3 8 3 14q5 18 22 20h50q17 -2 20 -22q-1 -10 4 -15l13 2q4 4 1 8l-9 2q-1 34 -24 52q-31 10 -62 0q-22 -14 -25 -42z" fill="#8a4f2a"/>
<path d="M13 96q50 14 102 -4q-6 14 -20 24q-31 10 -62 0q-14 -8 -20 -20z" fill="#5d3219"/><circle cx="121" cy="56" r="1.800" fill="#fff"/>
${[40, 65, 90].map((x) => html`<circle cx="${x}" cy="97" r="11" fill="${c}" stroke="#ffe7b0" stroke-width="2.500"/><circle cx="${x}" cy="97" r="3.500" fill="#ffe7b0"/>`)}</svg>`
}
const meeple = (c) =>
  html`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c7 0 11 5 11 11 0 3-1 5-2 7 9 2 20 6 20 11 0 4-7 5-14 5 2 7 8 13 8 18 0 3-2 4-5 4H39c-2 0-3-9-7-9s-5 9-7 9H14c-3 0-5-1-5-4 0-5 6-11 8-18-7 0-14-1-14-5 0-5 11-9 20-11-1-2-2-4-2-7 0-6 4-11 11-11z" fill="${c}" stroke="#1d1a10" stroke-width="2.500"/><path d="M24 12q2 -5 8 -5" stroke="#fff9" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`
const crane = (c) =>
  html`<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M44 48L22 2L66 38z" fill="${c}"/><path d="M44 48L22 2L66 38z" fill="#0004"/><path d="M36 54L2 40L46 62z" fill="${c}"/><path d="M36 54L2 40L46 62z" fill="#fff5"/><path d="M34 54L62 36L88 54L60 74z" fill="${c}"/><path d="M34 54L88 54L60 74z" fill="#0003"/><path d="M50 48L78 0L82 52z" fill="${c}"/><path d="M50 48L78 0L66 50z" fill="#fff6"/><path d="M76 52L102 20L108 30L88 58z" fill="${c}"/><path d="M102 20L118 32L106 32z" fill="${c}"/><path d="M102 20L118 32L106 32z" fill="#0004"/><path d="M76 52L102 20L104 25L84 56z" fill="#fff5"/></svg>`
let gradientId = 0
const PIECES = { odin: (c, i) => viking(c, i), seasalt: (c) => crane(c), libre: (c) => meeple(c) }
const folds = (y, h, step, light, dark) =>
  Array.from({ length: Math.ceil(900 / step) + 1 }, (_, i) => {
    const x = i * step - step / 2
    return html`<path d="M${x} ${y + h}L${x + step / 2} ${y}V300H${x}z" fill="${light}"/><path d="M${x + step} ${y + h}L${x + step / 2} ${y}V300H${x + step}z" fill="${dark}"/>`
  })
const BACKDROPS = {
  seasalt: () =>
    html`<svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="900" height="300" fill="var(--sky1)"/><circle cx="560" cy="84" r="46" fill="var(--sun)"/><path d="M514 84A46 46 0 0 0 606 84z" fill="var(--sun2)"/>${folds(168, 34, 150, 'var(--far)', 'var(--far2)')}${folds(192, 26, 100, 'var(--near)', 'var(--near2)')}</svg>`,
  odin: () => {
    const k = 'g' + ++gradientId
    return html`<svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${k}" x2="0" y2="1"><stop style="stop-color:var(--sky1)"/><stop offset=".62" style="stop-color:var(--sky2)"/></linearGradient></defs><rect width="900" height="300" fill="url(#${k})"/>
<path d="M0 60Q200 0 420 60T900 40V62Q680 90 430 84T0 92z" fill="var(--aur)" opacity=".35"/><path d="M200 110Q420 60 900 100V112Q500 90 200 122z" fill="var(--aur)" opacity=".3"/>
<circle cx="520" cy="96" r="44" fill="var(--sun)"/>
<path d="M0 200V130Q60 70 110 60Q170 90 220 150Q290 100 330 92Q400 120 450 190zM500 200Q590 120 640 84Q700 100 740 140Q800 90 900 70V200z" fill="var(--far)"/><path d="M110 60Q82 66 62 86L88 82L102 96L124 80L146 82Q126 66 110 60zM640 84L612 106L636 102L650 112L676 98Q656 86 640 84z" fill="var(--snow)"/>
<path d="M0 210V170Q90 120 190 172Q260 196 330 210zM600 210Q700 140 790 150Q850 140 900 120V210z" fill="var(--near)"/></svg>`
  },
  libre: () =>
    html`<svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g opacity=".13" fill="var(--ink)">${[
      [120, 60, -14],
      [330, 40, 10],
      [520, 86, -6],
      [740, 50, 16],
      [880, 120, -10],
      [20, 150, 12],
    ].map(
      ([x, y, r]) =>
        html`<g transform="translate(${x} ${y}) rotate(${r})"><path fill-rule="evenodd" d="M-24 -32h48a8 8 0 0 1 8 8v48a8 8 0 0 1 -8 8h-48a8 8 0 0 1 -8 -8v-48a8 8 0 0 1 8 -8zM-14 -20a6 6 0 1 0 .1 0zM14 8a6 6 0 1 0 .1 0zM0 -6a6 6 0 1 0 .1 0z"/></g>`,
    )}</g></svg>`,
}
function scene(jeu, js, t, cible, tags) {
  const lo = Math.min(0, ...t),
    hi = Math.max(1, cible || 0, ...t),
    best = tags?.best
  return html`<div class="scene ${js.length > 5 ? 'many' : ''}">${BACKDROPS[jeu]()}<div class="guys">${js.map(
    (j, i) => {
      const p = Math.min(1, (t[i] - lo) / (hi - lo)).toFixed(3),
        c = COLORS[j.c % 8]
      return html`<div class="col ${tags && t[i] === best ? 'lead' : ''}" style="--p:${p};--c:${c}"><div class="guy">${PIECES[jeu](c, j.c)}</div>${jeu === 'libre' ? html`<div class="stack"></div>` : ''}</div>`
    },
  )}</div>
 ${jeu === 'odin' ? html`<div class="sea"><svg viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14V8Q12 0 25 8T50 8T75 8T100 8T125 8T150 8T175 8T200 8T225 8T250 8T275 8T300 8T325 8T350 8T375 8T400 8V14z"/></svg></div>` : html`<div class="floor"></div>`}
 ${tags ? html`<div class="guys">${js.map((j, i) => html`<div class="col ${t[i] === best ? 'lead' : ''}"><div class="tag"><span class="num">${t[i]}</span><span class="nm">${j.n}</span></div></div>`)}</div>` : ''}</div>`
}

/* ---------- Views ---------- */
const header = (t, extra = '') =>
  html`<header class="top"><button data-a="go" data-v="jeux" aria-label="Retour aux jeux">← Jeux</button><h2>${t}</h2>${extra}</header>`
function homeView() {
  const g = Object.values(games).sort((a, b) => b.cree - a.cree),
    ongoing = g.filter((x) => !status(x).over),
    finished = g.filter((x) => status(x).over)
  const li = (x) => {
    const e = status(x),
      d = new Date(x.cree).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
    return html`<li><button class="open" data-a="go" data-v="p-${x.id}"><b>${gameName(x)}</b>, ${d}<br/>${e.over ? `${joinNames(e.winners)} ${e.winners.length > 1 ? 'gagnent' : 'gagne'} avec ${x.gagnant != null ? 'ses sirènes' : points(e.best)}` : `${joinNames(x.joueurs.map((j) => j.n))}, ${e.n ? e.n + (e.n > 1 ? ' manches jouées' : ' manche jouée') : 'pas encore commencée'}`}</button><button data-a="deleteGame" data-v="${x.id}" aria-label="Supprimer cette partie">Supprimer</button></li>`
  }
  const w = {}
  finished.forEach((x) => {
    const e = status(x)
    new Set(x.joueurs.map((j) => j.n)).forEach((n) => {
      w[n] ??= { n, v: 0, p: 0 }
      w[n].p++
      if (e.winners.includes(n)) w[n].v++
    })
  })
  const ranking = Object.values(w)
    .sort((a, b) => b.v - a.v || a.p - b.p)
    .slice(0, 8)
  const demo = [{ c: 0 }, { c: 1 }, { c: 3 }]
  return html`<div class="wrap">${cloud === 'attente' ? html`<p class="soft" role="status">Recherche de vos parties enregistrées…</p>` : ''}${ongoing.length ? html`<h2>Reprendre une partie</h2><ul class="list">${ongoing.map(li)}</ul>` : ''}<h1>À quoi jouez-vous ?</h1><div class="posters">${Object.entries(
    GAMES,
  ).map(
    ([k, j]) =>
      html`<button class="poster t-${k}" data-a="go" data-v="nouveau-${k}">${scene(k, demo, j.demo, 15)}<div class="cap"><h2>${j.nom}</h2><p>${j.tagline}</p></div></button>`,
  )}</div>
 ${finished.length ? html`<h2>Parties terminées</h2><ul class="list">${finished.map(li)}</ul><h2>Victoires</h2><div class="wins">${ranking.map((p) => html`<div><span>${p.n}</span><div class="bar"><i style="width:${(p.v / p.p) * 100}%"></i></div><b>${p.v} sur ${p.p}</b></div>`)}</div>` : ''}
 <p class="soft">${g.length ? '' : 'Vos parties apparaîtront ici. '}${localOk ? 'Chaque manche validée est enregistrée sur cet appareil' + (cloud === 'ok' ? ' et en ligne.' : '.') : cloud === 'ok' ? 'Cet appareil bloque l’enregistrement local : les parties sont enregistrées en ligne.' : 'Attention, rien ne peut être enregistré pour l’instant : gardez cette page ouverte.'}</p>
 <div class="row">${installPrompt ? html`<button class="go" data-a="install">Installer sur cet appareil</button>` : ''}</div>
 <details id="copie"><summary>Copier les parties vers un autre appareil</summary><p>Copiez vos parties ici, puis collez-les dans la feuille de scores de l’autre appareil.</p><div class="row" style="margin:12px 0">${g.length ? html`<button class="line" data-a="copyGames">Copier mes parties</button>` : ''}</div><label for="colle">Parties à ajouter</label><textarea id="colle" rows="3" autocomplete="off"></textarea><button class="line" data-a="pasteGames">Ajouter ces parties</button></details></div>`
}
function importGames(txt) {
  let x
  try {
    x = JSON.parse(txt)
  } catch {
    return -1
  }
  const found = Object.values(x?.parties || {}).filter(validGame)
  let added = 0
  for (const g of found) {
    if (games[g.id]?.maj >= g.maj) continue
    // Pasting back a game deleted here restores it
    if (deleted[g.id] >= g.maj) g.maj = deleted[g.id] + 1
    delete deleted[g.id]
    games[g.id] = g
    dirty[g.id] = 1
    added++
  }
  saveLocal()
  pushAll()
  return found.length ? added : -1
}
function newGameView(k) {
  const J = GAMES[k]
  if (!form || form.jeu !== k) {
    const last = Object.values(games).sort((a, b) => b.cree - a.cree)[0]
    form = {
      jeu: k,
      names: last ? last.joueurs.map((j) => j.n).slice(0, J.max) : ['', '', ''],
      cible: J.cible ?? '',
      sens: 'haut',
      titre: '',
      options: Object.values(games)
        .filter((g) => g.jeu === k)
        .sort((a, b) => b.cree - a.cree)[0]?.options,
    }
    while (form.names.length < J.min) form.names.push('')
  }
  const known = [...new Set(Object.values(games).flatMap((g) => g.joueurs.map((j) => j.n)))]
      .filter((n) => !form.names.includes(n))
      .slice(0, 8),
    n = form.names.length
  return [
    header('Nouvelle partie'),
    html`<div class="wrap"><form class="panel" id="f"><h1>${J.nom}</h1>
 ${k === 'libre' ? html`<fieldset><legend><label for="titre">Nom du jeu</label></legend><input type="text" id="titre" data-f="titre" maxlength="40" placeholder="Skyjo, belote, Triominos…" value="${form.titre}"/></fieldset>` : ''}
 <fieldset><legend>Joueurs${J.turnOrder ? ', dans l’ordre autour de la table' : ''}</legend>${form.names.map((x, i) => html`<div class="pl"><i class="dot" style="--c:${COLORS[i]}"></i><input type="text" id="n${i}" data-f="nom" data-i="${i}" maxlength="20" autocomplete="off" aria-label="Nom du joueur ${i + 1}" placeholder="Joueur ${i + 1}" value="${x}"/><button type="button" data-a="moveUp" data-v="${i}" disabled=${!i} aria-label="Monter">↑</button><button type="button" data-a="removePlayer" data-v="${i}" disabled=${!(n > J.min)} aria-label="Retirer">✕</button></div>`)}
 <div class="row"><button type="button" class="line" data-a="addPlayer" disabled=${!(n < J.max)}>Ajouter un joueur</button>${known.map((c) => html`<button type="button" class="line" data-a="addKnown" data-v="${c}">+ ${c}</button>`)}</div></fieldset>
 ${J.options ? html`<fieldset><legend>Extensions</legend><div class="opts">${J.options.map((o) => html`<label><input type="checkbox" id="o-${o.id}" data-f="option" value="${o.id}" checked=${!!form.options?.includes(o.id)}/><span>${o.nom}</span></label>`)}</div></fieldset>` : ''}
 ${
   J.targetFor
     ? html`<p>À ${n} joueurs, la partie s’arrête à ${J.targetFor(n)} points.</p>`
     : k === 'libre'
       ? html`<fieldset><legend>Qui gagne ?</legend><div class="opts">${[
           ['haut', 'Le plus de points'],
           ['bas', 'Le moins de points'],
         ].map(
           ([v, t]) =>
             html`<label><input type="radio" name="sens" id="s-${v}" data-f="sens" value="${v}" checked=${form.sens === v}/><span>${t}</span></label>`,
         )}</div></fieldset>
 <fieldset><legend><label for="cible">Fin de partie à</label></legend><input type="text" inputmode="numeric" id="cible" data-f="cible" maxlength="6" placeholder="Laisser vide pour décider vous-même" value="${form.cible}"/></fieldset>`
       : html`<fieldset><legend>Fin de partie, en points</legend><div class="opts">${J.targets.map(([v, t]) => html`<label><input type="radio" name="cible" id="c-${v}" data-f="cible" value="${v}" checked=${+form.cible === v}/><span>${t}</span></label>`)}</div></fieldset>`
 }
 <button class="go">Commencer la partie</button></form></div>`,
  ]
}
// fin: how the round ended (stop, chance, sirenes), par: who ended it, b: colour bonuses. Only used by GAMES.endings.
// ev: event card of the round, garde: its future owner prefers the card they already have. Only used by Extra Pepper.
const newEntry = (id, n) => ({
  id,
  m: null,
  v: Array(n).fill(''),
  j: 0,
  fin: 'stop',
  par: null,
  b: Array(n).fill(''),
  ev: '',
  garde: false,
})
const hasOption = (g, id) => !!g.options?.includes(id)
// Rounds played before the one being entered or corrected
const roundsBefore = (g, s) => (s.m === null ? g.manches : g.manches.slice(0, s.m))
const isNumber = (x) => x !== '' && Number.isFinite(+x)
const isCount = (x) => isNumber(x) && Number.isInteger(+x) && +x >= 0
function isComplete(g, s) {
  if (!GAMES[g.jeu].endings) return s.v.every(isNumber)
  if (!Number.isInteger(s.par)) return false
  return s.fin === 'sirenes' || (s.v.every(isCount) && (s.fin === 'stop' || s.b.every(isCount)))
}
const entryScores = (g, s) =>
  GAMES[g.jeu].endings ? seaSaltScores(s.fin, s.par, s.v.map(Number), s.b.map(Number)) : s.v.map(Number)
// What the round will score, shown while typing
function preview(g, s) {
  if (s.fin === 'sirenes' || !isComplete(g, s)) return { scores: null, note: '' }
  const name = g.joueurs[s.par].n,
    cards = s.v.map(Number)
  if (s.fin === 'chance')
    return {
      scores: entryScores(g, s),
      note: betWon(cards, s.par) ? `Pari gagné pour ${name}.` : `Pari perdu pour ${name}.`,
    }
  const rules = hasOption(g, 'pepper') ? [s.ev, heldEvents(roundsBefore(g, s), g.joueurs.length)[s.par]] : [],
    min = rules.includes('coffre') ? 10 : 7
  let note = ''
  if (rules.includes('diodon'))
    note = `Avec le diodon, ${name} ne peut pas dire stop, seulement tenter la dernière chance.`
  else if (cards[s.par] < min) note = `Il faut au moins ${min} points pour dire stop, et ${name} en a ${cards[s.par]}.`
  return { scores: entryScores(g, s), note }
}
const lower = (nom) => nom[0].toLowerCase() + nom.slice(1)
// Extra Pepper: the cards players hold, and who gets the card of this round
function eventNotes(g, s, scores) {
  const before = roundsBefore(g, s),
    held = heldEvents(before, g.joueurs.length),
    lines = held.map((id, i) =>
      id ? html`<p><b>${g.joueurs[i].n} a ${lower(EVENTS[id].nom)}.</b> ${EVENTS[id].effet}</p>` : '',
    )
  if (!scores || !Object.hasOwn(EVENTS, s.ev)) return lines
  const totals = scores.map((x, i) => before.reduce((a, m) => a + m.s[i], x)),
    { to, other } = awardEvent(held, totals, s.ev)
  if (to === null) return [...lines, html`<p>Après cette manche, égalité : la carte événement est défaussée.</p>`]
  const name = g.joueurs[to].n
  if (!other) return [...lines, html`<p>Après cette manche, ${name} prend ${lower(EVENTS[s.ev].nom)}.</p>`]
  return [
    ...lines,
    html`<p class="ask">${name} ne peut avoir qu’une carte événement. Laquelle garder ?</p><div class="opts">${[
      ['', s.ev],
      ['oui', other],
    ].map(
      ([v, id]) =>
        html`<label><input type="radio" name="garde" id="e-${id}" data-f="garde" value="${v}" checked=${!!s.garde === !!v}/><span>${EVENTS[id].nom}</span></label>`,
    )}</div>`,
  ]
}
function showPreview() {
  const g = currentGame(),
    p = preview(g, entry)
  $('ok').disabled = !isComplete(g, entry)
  g.joueurs.forEach((_, i) => ($('p' + i).textContent = p.scores ? '+' + p.scores[i] : ''))
  $('note').textContent = p.note
  if ($('cartes')) {
    $('cartes').replaceChildren()
    fill($('cartes'), eventNotes(g, entry, p.scores))
  }
}
function endingsForm(g, s) {
  const p = preview(g, s),
    pepper = hasOption(g, 'pepper'),
    chance = s.fin === 'chance',
    endings = [
      ['stop', 'Stop'],
      ['chance', 'Dernière chance'],
    ]
  if (s.m === null) endings.push(['sirenes', pepper ? 'Sirènes' : 'Quatre sirènes'])
  const field = (f, i, value, label) =>
    html`<input type="text" inputmode="numeric" id="${f === 'val' ? 'v' : 'b'}${i}" data-f="${f}" data-i="${i}" maxlength="3" autocomplete="off" aria-label="${label} ${g.joueurs[i].n}" value="${value}"/>`
  return [
    pepper
      ? html`<p class="ask"><label for="ev">Carte événement de la manche</label></p><select id="ev" data-f="ev"><option value="">À choisir</option>${Object.entries(
          EVENTS,
        ).map(
          ([id, e]) => html`<option value="${id}" selected=${s.ev === id}>${e.nom} (${e.most ? '+' : '−'})</option>`,
        )}</select>${Object.hasOwn(EVENTS, s.ev || '') ? html`<p class="effect">${EVENTS[s.ev].effet}</p>` : ''}`
      : '',
    html`<p class="ask">Comment finit la manche ?</p><div class="opts">${endings.map(([v, t]) => html`<label><input type="radio" name="fin" id="f-${v}" data-f="fin" value="${v}" checked=${s.fin === v}/><span>${t}</span></label>`)}</div>
 <p class="ask">${s.fin === 'sirenes' ? (pepper ? 'Qui gagne avec ses sirènes ?' : 'Qui a posé les quatre sirènes ?') : chance ? 'Qui a parié ?' : 'Qui a dit stop ?'}</p>
 <div class="opts">${g.joueurs.map((j, i) => html`<label><input type="radio" name="par" id="q-${i}" data-f="par" value="${i}" checked=${s.par === i}/><span><i class="dot" style="--c:${COLORS[j.c % 8]}"></i>${j.n}</span></label>`)}</div>`,
    s.fin === 'sirenes'
      ? html`<p class="ask">La partie s’arrête tout de suite.</p>`
      : html`<div class="count ${chance ? 'two' : ''}"><b></b><b>Cartes</b>${chance ? html`<b>Couleur</b>` : ''}<b></b>${g.joueurs.map(
          (j, i) => [
            html`<span class="nm"><i class="dot" style="--c:${COLORS[j.c % 8]}"></i><span>${j.n}</span></span>`,
            field('val', i, s.v[i], 'Points des cartes de'),
            chance ? field('bonus', i, s.b[i], 'Bonus couleur de') : '',
            html`<output id="p${i}">${p.scores ? '+' + p.scores[i] : ''}</output>`,
          ],
        )}</div>
 <p id="note" role="status">${p.note}</p>${pepper ? html`<div id="cartes">${eventNotes(g, s, p.scores)}</div>` : ''}`,
  ]
}
// The round being corrected was changed or deleted meanwhile, on another tab or device
// The details of a round are optional: without them, a correction starts from its scores
const validEnding = (m, n) => {
  const list = (a) => Array.isArray(a) && a.length === n && a.every(Number.isFinite)
  return (
    ['stop', 'chance'].includes(m.fin) &&
    Number.isInteger(m.par) &&
    m.par >= 0 &&
    m.par < n &&
    list(m.c) &&
    (m.fin === 'stop' || list(m.b))
  )
}
const isStale = (g) => entry.m !== null && !same(g.manches[entry.m]?.s, entry.before)
function gameView(id) {
  const g = games[id]
  if (!g)
    return [
      header('Partie introuvable'),
      html`<div class="wrap"><p>Cette partie n’est pas sur la feuille. Elle a peut-être été supprimée, ou se charge encore.</p></div>`,
    ]
  const J = GAMES[g.jeu],
    e = status(g),
    n = g.joueurs.length
  if (!entry || entry.id !== id || entry.v.length !== n || isStale(g)) entry = newEntry(id, n)
  const s = entry,
    editing = s.m !== null,
    showEntry = editing || !e.over,
    complete = isComplete(g, s),
    zeros = s.v.filter((x) => +x === 0).length
  const starter = starterOf(g, editing ? s.m : e.n)
  return [
    header(
      gameName(g),
      html`<span class="soft">${g.cible > 0 ? 'Seuil ' + g.cible : g.cible === 0 ? 'Une manche' : ''}</span>`,
    ),
    scene(g.jeu, g.joueurs, e.t, g.cible, { best: e.n ? e.best : null }),
    e.over
      ? html`<section class="win"><h1>${joinNames(e.winners)} ${e.winners.length > 1 ? 'se partagent la victoire' : 'gagne la partie'}</h1>${e.tieBroken ? html`<p>Égalité à ${points(e.best)}, départagée par la dernière manche.</p>` : ''}<div class="row"><button class="go" data-a="rematch">Revanche</button>${g.fini || g.gagnant != null ? html`<button class="line" data-a="reopen">Reprendre la partie</button>` : g.cible > 0 && J.extendable ? html`<button class="line" data-a="extend">Prolonger de 5 points</button>` : ''}</div></section>`
      : '',
    html`<div class="wrap cols">${
      showEntry
        ? html`<section class="panel"><h2>${editing ? 'Corriger la manche' : 'Manche'} ${editing ? s.m + 1 : e.n + 1}</h2>${J.turnOrder ? html`<div class="row"><span>${starter.n} commence.</span>${!e.n && !editing ? html`<button data-a="nextStarter">Changer</button>` : ''}</div>` : ''}
 ${J.endings ? '' : html`<p style="margin-top:10px"><b>${J.question}</b></p>`}
 ${
   J.endings
     ? endingsForm(g, s)
     : J.keypad
       ? html`<div class="who">${g.joueurs.map((j, i) => html`<button class="chip" id="j${i}" data-a="selectPlayer" data-v="${i}" aria-pressed="${String(s.j === i)}"><i class="dot" style="--c:${COLORS[j.c % 8]}"></i><span>${j.n}</span><b>${s.v[i] === '' ? '–' : s.v[i]}</b></button>`)}</div>
 <div class="pad">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => html`<button id="k${k}" data-a="key" data-v="${k}" style="--k:${['#b5353f', '#2f66b8', '#2f7a3e', '#9a6500', '#7446b3'][k % 5]}">${k}</button>`)}</div>
 ${complete && zeros !== 1 ? html`<p style="margin-bottom:12px">${zeros ? 'Plusieurs personnes sont à 0 carte.' : 'Personne n’est à 0 carte.'} D’habitude, une seule main est vide en fin de manche.</p>` : ''}`
       : html`<div class="free">${g.joueurs.map((j, i) => html`<label><i class="dot" style="--c:${COLORS[j.c % 8]}"></i><span>${j.n}</span><button type="button" class="line" data-a="sign" data-v="${i}" aria-label="Changer le signe pour ${j.n}">±</button><input type="text" inputmode="decimal" id="v${i}" data-f="val" data-i="${i}" maxlength="7" autocomplete="off" aria-label="Points de ${j.n}" value="${s.v[i]}"/></label>`)}</div>`
 }
 <div class="row"><button class="go" id="ok" data-a="submitRound" disabled=${!complete}>${editing ? 'Enregistrer' : s.fin === 'sirenes' ? 'Terminer la partie' : 'Valider la manche'}</button>${editing ? html`<button data-a="cancel">Annuler</button><button data-a="deleteRound">Supprimer la manche</button>` : ''}</div></section>`
        : ''
    }
 <section class="panel"><h2>Manches</h2>${
   e.n
     ? html`<div class="scroll"><table><thead><tr><th>N°</th>${g.joueurs.map((j) => html`<th title="${j.n}">${j.n}</th>`)}</tr></thead><tbody>${g.manches.map(
         (m, r) => {
           const b = g.sens === 'bas' ? Math.min(...m.s) : Math.max(...m.s)
           return html`<tr><td><button data-a="editRound" data-v="${r}" aria-label="Corriger la manche ${r + 1}">${r + 1}</button></td>${m.s.map((x) => html`<td class="${x === b ? 'z' : ''}"><span>${+x}</span></td>`)}</tr>`
         },
       )}</tbody><tfoot><tr><td></td>${e.t.map((x) => html`<td>${x}</td>`)}</tr></tfoot></table></div><p class="soft" style="margin-top:10px">Touchez un numéro pour corriger une manche.</p>`
     : html`<p style="margin-top:8px">La première manche validée s’inscrira ici.</p>`
 }
 ${!e.over && e.n ? html`<div class="row" style="margin-top:12px"><button class="line" data-a="finish">Terminer la partie maintenant</button></div>` : ''}
 ${J.rules ? html`<details id="regles"><summary>Rappel des règles</summary><ul>${J.rules.map((r) => html`<li>${r}</li>`)}</ul>${(J.options || []).filter((o) => hasOption(g, o.id)).map((o) => html`<p class="ask">${o.nom}</p><ul>${o.rules.map((r) => html`<li>${r}</li>`)}</ul>`)}</details>` : ''}
 <details id="noms"><summary>Modifier les noms</summary>${g.joueurs.map((j, i) => html`<div class="pl"><i class="dot" style="--c:${COLORS[j.c % 8]}"></i><input type="text" id="r${i}" data-f="renommer" data-i="${i}" maxlength="20" aria-label="Nom du joueur ${i + 1}" value="${j.n}"/></div>`)}</details></section></div>`,
  ]
}

// Background updates and saved names wait for the end of a click: replacing a button being pressed would lose the click.
let pressed = false,
  waiting = false,
  rendering = false
const release = () =>
  setTimeout(() => {
    pressed = false
    if (waiting) refresh()
  })
addEventListener('pointerdown', () => (pressed = true), true)
addEventListener('pointerup', release, true)
addEventListener('pointercancel', release, true)
function refresh() {
  waiting = pressed
  if (!pressed && view !== 'form') render()
}

function render() {
  const h = decodeURIComponent(location.hash.slice(1)),
    a = document.activeElement,
    fid = a?.id,
    sel = a?.selectionStart,
    openIds = [...document.querySelectorAll('details[open]')].map((d) => d.id),
    previous = app.dataset.h
  let t = 'home',
    page
  const k = h.replace(/^nouveau-/, '')
  if (h.startsWith('nouveau-') && Object.hasOwn(GAMES, k)) {
    view = 'form'
    t = k
    page = newGameView(k)
  } else if (h.startsWith('p-')) {
    view = 'partie'
    const id = h.slice(2)
    t = games[id]?.jeu || 'home'
    page = gameView(id)
  } else {
    view = 'home'
    page = homeView()
  }
  // Keep the previous positions so the pieces animate
  const old =
    previous === h
      ? [...app.querySelectorAll('.scene .guys:first-of-type .col')].map((c) => c.style.getPropertyValue('--p'))
      : []
  document.body.className = 't-' + t
  // Text not saved in the state yet: pasted games and names being edited
  const drafts =
    previous === h
      ? [...app.querySelectorAll('#colle, [data-f="renommer"]')].filter((f) => f.value !== f.defaultValue)
      : []
  rendering = true
  app.replaceChildren()
  fill(app, page)
  rendering = false
  for (const d of drafts) if ($(d.id)) $(d.id).value = d.value
  app.dataset.h = h
  saveEntry()
  if (previous !== h) scrollTo(0, 0)
  else {
    openIds.forEach((i) => {
      if ($(i)) $(i).open = true
    })
    const cs = [...app.querySelectorAll('.scene .guys:first-of-type .col')]
    cs.forEach((c, i) => {
      const p = c.style.getPropertyValue('--p')
      if (old[i] && old[i] !== p) {
        c.style.setProperty('--p', old[i])
        c.offsetHeight
        c.style.setProperty('--p', p)
      }
    })
    const f = fid && $(fid)
    if (f) {
      f.focus({ preventScroll: true })
      try {
        if (sel != null) f.setSelectionRange(sel, sel)
      } catch {}
    }
  }
}
const go = (h) => {
  if (location.hash === '#' + h) render()
  else location.hash = h
}
let tt
function toast(m, undo) {
  const b = $('toast')
  const text = document.createElement('span')
  text.textContent = m
  b.replaceChildren(text)
  if (undo) {
    const x = document.createElement('button')
    x.textContent = 'Annuler'
    x.onclick = () => {
      b.hidden = true
      undo()
    }
    b.append(x)
  }
  b.hidden = false
  clearTimeout(tt)
  tt = setTimeout(() => (b.hidden = true), 7000)
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
function createGame(o) {
  const g = {
    id: newId(),
    cree: Date.now(),
    manches: [],
    fini: false,
    premier: Math.floor(Math.random() * o.joueurs.length),
    ...o,
  }
  saveGame(g)
  go('p-' + g.id)
}

/* ---------- Actions ---------- */
function staleEntry() {
  render()
  toast('Cette manche a été modifiée ailleurs entre-temps.')
}
const ACTIONS = {
  async install() {
    const i = installPrompt
    installPrompt = null
    await i.prompt()
    render()
  },
  async copyGames() {
    const t = JSON.stringify({ parties: games })
    try {
      await navigator.clipboard.writeText(t)
      toast('Parties copiées.')
    } catch {
      $('colle').value = t
      $('colle').select()
      toast('Copie bloquée : copiez le texte affiché.')
    }
  },
  pasteGames() {
    const n = importGames($('colle').value)
    if (n < 0) return toast('Aucune partie reconnue dans ce texte.')
    $('colle').value = ''
    render()
    $('copie').open = false
    toast(n > 1 ? n + ' parties ajoutées.' : n ? '1 partie ajoutée.' : 'Ces parties sont déjà à jour ici.')
  },
  go,
  deleteGame(id) {
    const g = games[id]
    deleteGame(id)
    render()
    toast('Partie supprimée.', () => {
      saveGame(g)
      render()
    })
  },
  addPlayer() {
    form.names.push('')
    render()
    $('n' + (form.names.length - 1)).focus()
  },
  addKnown(n) {
    const i = form.names.findIndex((x) => !x.trim())
    if (i >= 0) form.names[i] = n
    else if (form.names.length < GAMES[form.jeu].max) form.names.push(n)
    else return toast('La table est complète.')
    render()
  },
  removePlayer(i) {
    form.names.splice(i, 1)
    render()
  },
  moveUp(i) {
    i = +i
    ;[form.names[i - 1], form.names[i]] = [form.names[i], form.names[i - 1]]
    render()
  },
  selectPlayer(i) {
    entry.j = +i
    render()
  },
  key(k) {
    const s = entry
    s.v[s.j] = +k
    for (let d = 1; d <= s.v.length; d++) {
      const i = (s.j + d) % s.v.length
      if (s.v[i] === '') {
        s.j = i
        break
      }
    }
    render()
  },
  sign(i) {
    const v = String(entry.v[i])
    entry.v[i] = v.startsWith('-') ? v.slice(1) : '-' + v
    render()
    $('v' + i).focus()
  },
  cancel() {
    entry = null
    render()
  },
  editRound(r) {
    const g = currentGame()
    const m = g.manches[r]
    entry = { ...newEntry(g.id, g.joueurs.length), m: +r, v: [...m.s], before: [...m.s] }
    if (hasOption(g, 'pepper')) Object.assign(entry, { ev: m.ev || '', garde: !!m.garde })
    if (GAMES[g.jeu].endings && validEnding(m, g.joueurs.length)) {
      const { fin, par, c, b } = structuredClone(m)
      Object.assign(entry, { fin, par, v: c, b: b || entry.b })
    }
    render()
    app.querySelector('.cols').scrollIntoView({ block: 'start' })
  },
  submitRound() {
    const g = currentGame(),
      s = entry
    if (!isComplete(g, s)) return
    if (s.fin === 'sirenes') {
      g.gagnant = s.par
      entry = null
      saveGame(g)
      render()
      return scrollTo({ top: 0 })
    }
    if (isStale(g)) return staleEntry()
    const m = { s: entryScores(g, s) }
    // Keep what was typed, to correct the round later
    if (GAMES[g.jeu].endings) {
      Object.assign(m, { fin: s.fin, par: s.par, c: s.v.map(Number) })
      if (s.fin === 'chance') m.b = s.b.map(Number)
      if (hasOption(g, 'pepper') && s.ev) m.ev = s.ev
      if (m.ev && s.garde) m.garde = true
    }
    if (s.m === null) g.manches.push(m)
    else g.manches[s.m] = m
    entry = null
    saveGame(g)
    render()
    if (status(g).over) scrollTo({ top: 0 })
  },
  deleteRound() {
    const g = currentGame()
    if (isStale(g)) return staleEntry()
    const r = entry.m,
      fini = g.fini,
      [m] = g.manches.splice(r, 1)
    if (!g.manches.length) g.fini = false
    entry = null
    saveGame(g)
    render()
    toast('Manche supprimée.', () => {
      const x = games[g.id]
      if (!x) return
      if (!x.manches.length) x.fini = fini
      x.manches.splice(r, 0, m)
      saveGame(x)
      render()
    })
  },
  nextStarter() {
    const g = currentGame()
    g.premier = (g.premier + 1) % g.joueurs.length
    saveGame(g)
    render()
  },
  finish() {
    const g = currentGame()
    g.fini = true
    entry = null
    saveGame(g)
    render()
    scrollTo({ top: 0 })
  },
  reopen() {
    const g = currentGame()
    g.fini = false
    g.gagnant = null
    saveGame(g)
    render()
  },
  extend() {
    const g = currentGame(),
      m = Math.max(...totals(g))
    do g.cible += 5
    while (g.cible <= m)
    saveGame(g)
    render()
  },
  rematch() {
    const { jeu, titre, joueurs, cible, sens, options } = currentGame()
    createGame({ jeu, titre, joueurs: JSON.parse(JSON.stringify(joueurs)), cible, sens, ...(options && { options }) })
  },
}
const currentGame = () => games[location.hash.slice(3)]
const WRITES = ['deleteGame', 'submitRound', 'deleteRound', 'nextStarter', 'finish', 'reopen', 'extend', 'rematch']
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (!b || b.disabled) return
  if (readOnly && WRITES.includes(b.dataset.a))
    return toast('Vous pouvez consulter cette feuille, mais pas la modifier.')
  if (b.dataset.a === 'sign') e.preventDefault()
  ACTIONS[b.dataset.a](b.dataset.v)
})
app.addEventListener('input', (e) => {
  const { f, i } = e.target.dataset,
    v = e.target.value
  if (f === 'nom') form.names[i] = v
  else if (f === 'val') {
    entry.v[i] = v.trim().replace(',', '.').replace('−', '-')
    if (GAMES[currentGame().jeu].endings) showPreview()
    else $('ok').disabled = !isComplete(currentGame(), entry)
  } else if (f === 'bonus') {
    entry.b[i] = v.trim()
    showPreview()
  } else if (f === 'fin' || f === 'par' || f === 'ev') {
    entry[f] = f === 'par' ? +v : v
    render()
  } else if (f === 'garde') entry.garde = !!v
  else if (f === 'option') {
    const others = (form.options || []).filter((o) => o !== v)
    form.options = e.target.checked ? [...others, v] : others
  } else if (f && f !== 'renommer') form[f] = v
  saveEntry()
})
function rename(e) {
  if (e.target.dataset?.f !== 'renommer' || readOnly || rendering) return
  const g = currentGame(),
    j = g?.joueurs[e.target.dataset.i],
    n = e.target.value.trim()
  if (!j) return
  if (!n) e.target.value = j.n
  if (!n || n === j.n) return
  j.n = n
  saveGame(g)
  setTimeout(refresh)
}
app.addEventListener('change', rename)
app.addEventListener('focusout', rename)
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !['val', 'bonus'].includes(e.target.dataset.f)) return
  const fields = [...app.querySelectorAll('[data-f="val"], [data-f="bonus"]')],
    n = fields[fields.indexOf(e.target) + 1]
  n ? n.focus() : $('ok').click()
})
app.addEventListener('submit', (e) => {
  e.preventDefault()
  if (readOnly) return toast('Vous pouvez consulter cette feuille, mais pas la modifier.')
  const J = GAMES[form.jeu],
    c = String(form.cible).trim(),
    cible = J.targetFor ? J.targetFor(form.names.length) : c === '' ? null : Number(c)
  if (form.jeu === 'libre' && c !== '' && !(cible > 0)) return toast('Le total de fin doit être un nombre positif.')
  const o = {
    jeu: form.jeu,
    titre: form.titre.trim(),
    joueurs: form.names.map((n, i) => ({ n: n.trim() || 'Joueur ' + (i + 1), c: i })),
    cible,
    sens: J.sens || form.sens,
    ...(J.options && form.options?.length && { options: form.options }),
  }
  form = null
  createGame(o)
})
addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#nouveau-')) form = null
  render()
})
// Installable only outside claude.ai, whose frame forbids service workers.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installPrompt = e
  refresh()
})
if (!window.claude && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {})
  navigator.storage?.persist?.().catch(() => {})
}
const hot = window.claude?.hot
hot?.snapshot?.(() => ({ form, saisie: entry, h: location.hash.slice(1) }))
const start = (d) => {
  if (!d?.h && !d?.saisie && !d?.form) d = readStore(ENTRY_KEY)
  form = d.form || null
  entry = d.saisie?.b ? d.saisie : null // older versions saved entries without the round ending
  const p = games[d.h?.slice(2)]
  if (d.h && !location.hash && (d.h.startsWith('nouveau-') || (p && !status(p).over))) location.hash = d.h
  saveLocal()
  render()
  connect()
}
hot?.ready ? hot.ready(start) : start(hot?.data)
