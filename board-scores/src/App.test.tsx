import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const KEY = 'feuille-scores-v1'
const ENTRY_KEY = 'feuille-scores-saisie'

// Games as the version without React saved them, before and after the expansions
const odin = {
  id: 'my64ehy1cwbd',
  jeu: 'odin',
  titre: '',
  cible: 15,
  cree: 1798392401497,
  maj: 1798393602746,
  fini: false,
  premier: 1,
  sens: 'bas',
  joueurs: [
    { n: 'Ana', c: 0 },
    { n: 'Bob', c: 1 },
  ],
  manches: [{ s: [3, 0] }],
}
const seasalt = {
  ...odin,
  id: 'salt1',
  jeu: 'seasalt',
  cible: 40,
  sens: 'haut',
  options: ['pepper'],
  manches: [{ s: [9, 3], fin: 'stop', par: 0, c: [9, 3], ev: 'kraken' }],
}
const future = { id: 'futur1', jeu: 'futur', maj: 5 }

const stored = () => JSON.parse(localStorage.getItem(KEY)!).parties

// The state lives in modules: each start gets new ones, like a page load
async function start(hash = '') {
  cleanup()
  vi.resetModules()
  history.replaceState(null, '', '#' + hash)
  const { loadGames } = await import('./core/store')
  const { startSession } = await import('./core/session')
  const { App } = await import('./App')
  loadGames()
  startSession(() => render(<App />))
}
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })

beforeEach(() => {
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
  localStorage.clear()
  localStorage.setItem(KEY, JSON.stringify({ parties: { [odin.id]: odin, salt1: seasalt, futur1: future } }))
})
afterEach(cleanup)

test('games saved by the previous version are listed, and saved back unchanged', async () => {
  await start()
  expect(screen.getAllByRole('button', { name: 'Supprimer cette partie' })).toHaveLength(2)
  expect(stored()).toEqual({ [odin.id]: odin, salt1: seasalt, futur1: future })
})

test('an Odin game goes on, with the same saved format', async () => {
  await start('p-' + odin.id)
  await userEvent.click(button('2'))
  await userEvent.click(button('0'))
  await userEvent.click(button('Valider la manche'))
  const g = stored()[odin.id]
  expect(g).toEqual({ ...odin, maj: g.maj, manches: [{ s: [3, 0] }, { s: [2, 0] }] })
})

test('a Sea Salt & Paper round keeps what was typed and its event card', async () => {
  await start('p-salt1')
  await userEvent.selectOptions(screen.getByLabelText('Carte événement de la manche'), 'coffre')
  await userEvent.click(screen.getByLabelText('Dernière chance'))
  await userEvent.click(screen.getByLabelText('Ana'))
  await userEvent.type(screen.getByLabelText('Points des cartes de Ana'), '8')
  await userEvent.type(screen.getByLabelText('Points des cartes de Bob'), '5')
  await userEvent.type(screen.getByLabelText('Bonus couleur de Ana'), '4')
  await userEvent.type(screen.getByLabelText('Bonus couleur de Bob'), '2')
  await userEvent.click(screen.getByLabelText('Le kraken'))
  await userEvent.click(button('Valider la manche'))
  expect(stored().salt1.manches[1]).toEqual({
    s: [12, 2],
    fin: 'chance',
    par: 0,
    c: [8, 5],
    b: [4, 2],
    ev: 'coffre',
    garde: true,
  })
})

test('a round half typed in the previous version is still there', async () => {
  const saisie = { id: odin.id, m: null, v: ['', 4], j: 0, fin: 'stop', par: null, b: ['', ''], ev: '', garde: false }
  localStorage.setItem(ENTRY_KEY, JSON.stringify({ form: null, saisie, h: 'p-' + odin.id }))
  await start()
  await act(async () => {})
  expect(location.hash).toBe('#p-' + odin.id)
  await userEvent.click(button('0'))
  expect(button('Valider la manche').disabled).toBe(false)
})

test('the page of a game starts a new one and lists only its own games', async () => {
  await start('nouveau-odin')
  expect(screen.getAllByRole('button', { name: 'Supprimer cette partie' })).toHaveLength(1)
  await userEvent.click(button('Commencer la partie'))
  const created = Object.values<typeof odin>(stored()).find((g) => g.jeu === 'odin' && g.id !== odin.id)!
  expect(created).toMatchObject({ cible: 15, sens: 'bas', manches: [], joueurs: odin.joueurs })
})

test('a forgotten player joins before the first round, without losing what is typed', async () => {
  localStorage.setItem(KEY, JSON.stringify({ parties: { salt1: { ...seasalt, options: [], manches: [] } } }))
  await start('p-salt1')
  await userEvent.click(screen.getByLabelText('Dernière chance'))
  await userEvent.click(screen.getByLabelText('Ana'))
  await userEvent.type(screen.getByLabelText('Points des cartes de Ana'), '8')
  await userEvent.type(screen.getByLabelText('Bonus couleur de Ana'), '4')
  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.type(screen.getByLabelText('Nom du joueur 3', { selector: '[placeholder]' }), 'Cléo{Enter}')
  expect(stored().salt1).toMatchObject({ cible: 35, joueurs: [...odin.joueurs, { n: 'Cléo', c: 2 }] })
  expect(screen.getByLabelText<HTMLInputElement>('Points des cartes de Ana').value).toBe('8')
  expect(screen.getByLabelText<HTMLInputElement>('Bonus couleur de Ana').value).toBe('4')

  await userEvent.click(button('Annuler'))
  expect(stored().salt1).toMatchObject({ cible: 40, joueurs: odin.joueurs })
  expect(screen.getByLabelText<HTMLInputElement>('Points des cartes de Ana').value).toBe('8')

  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.click(button('Ajouter'))
  await userEvent.type(screen.getByLabelText('Points des cartes de Bob'), '5')
  await userEvent.type(screen.getByLabelText('Bonus couleur de Bob'), '2')
  await userEvent.type(screen.getByLabelText('Points des cartes de Joueur 3'), '6')
  await userEvent.type(screen.getByLabelText('Bonus couleur de Joueur 3'), '3')
  await userEvent.click(button('Valider la manche'))
  expect(stored().salt1.manches).toEqual([{ s: [12, 2, 3], fin: 'chance', par: 0, c: [8, 5, 6], b: [4, 2, 3] }])
  expect(screen.queryByRole('button', { name: 'Ajouter un joueur' })).toBeNull()
})

test.each(['odin', 'flip7', 'sevenwonders', 'pilipili', 'libre'])('a player can join a new game of %s until the table is full', async (jeu) => {
  const { GAMES } = await import('./games')
  const { max } = GAMES[jeu]
  const joueurs = Array.from({ length: max - 1 }, (_, c) => ({ n: 'P' + c, c }))
  localStorage.setItem(KEY, JSON.stringify({ parties: { neuve: { ...odin, id: 'neuve', jeu, joueurs, manches: [] } } }))
  await start('p-neuve')
  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.click(button('Ajouter'))
  expect(stored().neuve.joueurs).toHaveLength(max)
  expect(screen.queryByRole('button', { name: 'Ajouter un joueur' })).toBeNull()
})

test('Odin: the score typed last is kept when someone joins', async () => {
  localStorage.setItem(KEY, JSON.stringify({ parties: { [odin.id]: { ...odin, manches: [] } } }))
  await start('p-' + odin.id)
  await userEvent.click(button('2'))
  await userEvent.click(button('0'))
  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.click(button('Ajouter'))
  await userEvent.click(button('5'))
  await userEvent.click(button('Valider la manche'))
  expect(stored()[odin.id].manches).toEqual([{ s: [2, 0, 5] }])
})

const chips = () => [...document.querySelectorAll('.chip')].map((chip) => chip.textContent)

test('Flip 7: a player who joins, or leaves again, changes neither the selected hand nor the others', async () => {
  localStorage.setItem(KEY, JSON.stringify({ parties: { flip1: { ...odin, id: 'flip1', jeu: 'flip7', cible: 200, sens: 'haut', manches: [] } } }))
  await start('p-flip1')
  await userEvent.click(button('Carte 5'))
  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.click(button('Ajouter'))
  await userEvent.click(button('Carte 12'))
  await userEvent.click(screen.getByRole('button', { name: /^Joueur 3/ }))
  await userEvent.click(button('Carte 9'))
  expect(chips()).toEqual(['Ana17', 'Bob–', 'Joueur 39'])
  await userEvent.click(button('Annuler'))
  expect(chips()).toEqual(['Ana17', 'Bob–'])
  expect(button('Carte 12').getAttribute('aria-pressed')).toBe('true')
})

test('Sea Salt & Paper: a removed player no longer ends the round', async () => {
  localStorage.setItem(KEY, JSON.stringify({ parties: { salt1: { ...seasalt, options: [], manches: [] } } }))
  await start('p-salt1')
  await userEvent.click(button('Ajouter un joueur'))
  await userEvent.click(button('Ajouter'))
  await userEvent.click(screen.getByLabelText('Joueur 3'))
  await userEvent.type(screen.getByLabelText('Points des cartes de Ana'), '8')
  await userEvent.type(screen.getByLabelText('Points des cartes de Bob'), '5')
  await userEvent.click(button('Annuler'))
  expect(button('Valider la manche').disabled).toBe(true)
})

test('7 Wonders is counted once, one player after the other, then its details are shown', async () => {
  await start('nouveau-sevenwonders')
  await userEvent.click(button('Commencer la partie'))
  await userEvent.type(screen.getByLabelText('Points de merveille de Ana'), '10')
  await userEvent.type(screen.getByLabelText('Compas de Ana'), '3')
  await userEvent.type(screen.getByLabelText('Points des guildes de Ana'), '4{Enter}')
  await userEvent.type(screen.getByLabelText('Points de merveille de Bob'), '7')
  await userEvent.click(button('Changer le signe pour Bob'))
  await userEvent.type(screen.getByLabelText('Points de conflits de Bob'), '3')
  await userEvent.click(button('Terminer la partie'))
  expect(screen.getByRole('heading', { name: 'Ana gagne la partie' })).toBeTruthy()
  expect(screen.getByRole('row', { name: 'Science 9 0' })).toBeTruthy()
  const saved = Object.values<any>(stored()).find((g) => g.jeu === 'sevenwonders')
  expect(saved.manches).toHaveLength(1)
  expect(saved.manches[0]).toMatchObject({ s: [23, 4], lignes: { compas: [3, 0], conflits: [0, -3] } })
})

test('Pili Pili: a tap per player, and a mission makes someone discard at most the Pilis they hold', async () => {
  const game = { ...odin, id: 'pili1', jeu: 'pilipili', cible: 7, manches: [{ s: [3, 1] }] }
  localStorage.setItem(KEY, JSON.stringify({ parties: { pili1: game } }))
  await start('p-pili1')
  await userEvent.click(button('Défausser 2'))
  expect(button('Défausser 2').disabled).toBe(true)
  await userEvent.click(button('6'))
  await userEvent.click(button('Valider la manche'))
  expect(stored().pili1.manches).toEqual([{ s: [3, 1] }, { s: [-2, 6] }])
  expect(screen.getByRole('heading', { name: 'Ana gagne la partie' })).toBeTruthy()

  await userEvent.click(button('Corriger la manche 1'))
  expect(screen.queryByRole('button', { name: /^Défausser/ })).toBeNull()
})
