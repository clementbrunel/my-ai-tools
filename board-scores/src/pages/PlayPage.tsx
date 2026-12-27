import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import { joinNames, points } from '../core/format'
import { correctionOf, entryFor, isComplete, isStale, starterOf, status, totals, toRound } from '../core/scoring'
import { go, savedEntry, setEntry, useSession } from '../core/session'
import { canWrite, createGame, updateGame, useStore } from '../core/store'
import { toast } from '../core/toast'
import type { Game } from '../core/types'
import { GAMES, gameName } from '../games'
import { Header } from '../shared/Header'
import { Scene } from '../shared/Scene'
import { ScoreFields } from '../shared/ScoreFields'
import { Dot, RuleList } from '../shared/ui'

const toTop = () => setTimeout(() => scrollTo({ top: 0 }))

function change(g: Game, apply: (g: Game) => void) {
  if (canWrite()) return updateGame(g.id, apply)
}

function Result({ game }: { game: Game }) {
  const e = status(game),
    def = GAMES[game.jeu]
  const reopen = () =>
    change(game, (g) => {
      g.fini = false
      g.gagnant = null
    })
  const extend = () =>
    change(game, (g) => {
      const max = Math.max(...totals(g))
      do g.cible! += 5
      while (g.cible! <= max)
    })
  function rematch() {
    if (!canWrite()) return
    const { jeu, titre, joueurs, cible, sens, options } = structuredClone(game)
    go('p-' + createGame({ jeu, titre, joueurs, cible, sens, ...(options && { options }) }))
  }
  return (
    <section className="win">
      <h1>
        {joinNames(e.winners)} {e.winners.length > 1 ? 'se partagent la victoire' : 'gagne la partie'}
      </h1>
      {e.tieBroken && <p>Égalité à {points(e.best)}, départagée par la dernière manche.</p>}
      <div className="row">
        <button className="go" onClick={rematch}>
          Revanche
        </button>
        {game.fini || game.gagnant != null ? (
          <button className="line" onClick={reopen}>
            Reprendre la partie
          </button>
        ) : (
          def.extendable &&
          !!game.cible && (
            <button className="line" onClick={extend}>
              Prolonger de 5 points
            </button>
          )
        )}
      </div>
    </section>
  )
}

/** The round being noted or corrected. */
function RoundEntry({ game }: { game: Game }) {
  const { entry: saved } = useSession(),
    submitButton = useRef<HTMLButtonElement>(null),
    def = GAMES[game.jeu],
    entry = entryFor(game, saved),
    editing = entry.m !== null,
    index = entry.m ?? game.manches.length,
    Fields = def.Fields ?? ScoreFields

  // Another tab or device may have changed the round since the button was pressed
  function stale() {
    const latest = savedEntry()
    if (!latest || latest.id !== game.id || !isStale(game, latest)) return false
    setEntry(null)
    toast('Cette manche a été modifiée ailleurs entre-temps.')
    return true
  }

  function submit() {
    if (!canWrite() || !isComplete(game, entry) || stale()) return
    const winner = def.winnerOf?.(entry) ?? null
    const next = updateGame(game.id, (g) => {
      if (winner !== null) g.gagnant = winner
      else if (editing) g.manches[index] = toRound(g, entry)
      else g.manches.push(toRound(g, entry))
    })
    setEntry(null)
    if (next && status(next).over) toTop()
  }

  function remove() {
    if (!canWrite() || stale()) return
    const round = game.manches[index],
      { fini } = game
    updateGame(game.id, (g) => {
      g.manches.splice(index, 1)
      if (!g.manches.length) g.fini = false
    })
    setEntry(null)
    toast('Manche supprimée.', () =>
      updateGame(game.id, (g) => {
        if (!g.manches.length) g.fini = fini
        g.manches.splice(index, 0, round)
      }),
    )
  }

  // Enter goes to the next field, then submits
  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== 'Enter' || !(e.target as HTMLElement).matches('input[type=text]')) return
    const fields = [...e.currentTarget.querySelectorAll<HTMLInputElement>('input[type=text]')]
    const next = fields[fields.indexOf(e.target as HTMLInputElement) + 1]
    if (next) next.focus()
    else submitButton.current!.click()
  }

  return (
    <section className="panel" onKeyDown={onKeyDown}>
      <h2>
        {editing ? 'Corriger la manche' : 'Manche'} {index + 1}
      </h2>
      {def.turnOrder && (
        <div className="row">
          <span>{starterOf(game, index).n} commence.</span>
          {!game.manches.length && (
            <button onClick={() => change(game, (g) => (g.premier = (g.premier + 1) % g.joueurs.length))}>
              Changer
            </button>
          )}
        </div>
      )}
      {def.question && (
        <p style={{ marginTop: 10 }}>
          <b>{def.question}</b>
        </p>
      )}
      <Fields game={game} entry={entry} onChange={(patch) => setEntry({ ...entry, ...patch })} />
      <div className="row">
        <button className="go" id="ok" ref={submitButton} onClick={submit} disabled={!isComplete(game, entry)}>
          {editing ? 'Enregistrer' : def.winnerOf?.(entry) != null ? 'Terminer la partie' : 'Valider la manche'}
        </button>
        {editing && (
          <>
            <button onClick={() => setEntry(null)}>Annuler</button>
            <button onClick={remove}>Supprimer la manche</button>
          </>
        )}
      </div>
    </section>
  )
}

function RoundTable({ game, onEdit }: { game: Game; onEdit: (round: number) => void }) {
  if (!game.manches.length) return <p style={{ marginTop: 8 }}>La première manche validée s’inscrira ici.</p>
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>N°</th>
              {game.joueurs.map((j, i) => (
                <th key={i} title={j.n}>
                  {j.n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.manches.map((m, r) => {
              const best = game.sens === 'bas' ? Math.min(...m.s) : Math.max(...m.s)
              return (
                <tr key={r}>
                  <td>
                    <button onClick={() => onEdit(r)} aria-label={`Corriger la manche ${r + 1}`}>
                      {r + 1}
                    </button>
                  </td>
                  {m.s.map((x, i) => (
                    <td key={i} className={x === best ? 'z' : ''}>
                      <span>{x}</span>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td />
              {totals(game).map((x, i) => (
                <td key={i}>{x}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="soft" style={{ marginTop: 10 }}>
        Touchez un numéro pour corriger une manche.
      </p>
    </>
  )
}

function NameField({ game, index }: { game: Game; index: number }) {
  const { n, c } = game.joueurs[index],
    [draft, setDraft] = useState<string | null>(null)
  function save() {
    const name = draft?.trim()
    setDraft(null)
    if (name && name !== n) change(game, (g) => (g.joueurs[index].n = name))
  }
  return (
    <div className="pl">
      <Dot c={c} />
      <input
        type="text"
        id={'r' + index}
        maxLength={20}
        aria-label={`Nom du joueur ${index + 1}`}
        value={draft ?? n}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && save()}
      />
    </div>
  )
}

function Details({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary>{title}</summary>
      {children}
    </details>
  )
}

export function PlayPage({ id }: { id: string }) {
  const game = useStore().games[id],
    { entry } = useSession(),
    columns = useRef<HTMLDivElement>(null)
  if (!game)
    return (
      <>
        <Header title="Partie introuvable" />
        <div className="wrap">
          <p>Cette partie n’est pas sur la feuille. Elle a peut-être été supprimée, ou se charge encore.</p>
        </div>
      </>
    )
  const def = GAMES[game.jeu],
    { t, n, best, over } = status(game),
    editing = entryFor(game, entry).m !== null
  function edit(round: number) {
    setEntry(correctionOf(game, round))
    columns.current!.scrollIntoView({ block: 'start' })
  }
  function finish() {
    if (!change(game, (g) => (g.fini = true))) return
    setEntry(null)
    toTop()
  }
  return (
    <>
      <Header title={gameName(game)}>
        <span className="soft">{game.cible === 0 ? 'Une manche' : game.cible ? 'Seuil ' + game.cible : ''}</span>
      </Header>
      <Scene def={def} players={game.joueurs} totals={t} target={game.cible} best={n ? best : null} />
      {over && <Result game={game} />}
      <div className="wrap cols" ref={columns}>
        {(editing || !over) && <RoundEntry game={game} />}
        <section className="panel">
          <h2>Manches</h2>
          <RoundTable game={game} onEdit={edit} />
          {!over && n > 0 && (
            <div className="row" style={{ marginTop: 12 }}>
              <button className="line" onClick={finish}>
                Terminer la partie maintenant
              </button>
            </div>
          )}
          {def.rules && (
            <Details title="Rappel des règles">
              <RuleList rules={def.rules} />
              {def.options
                ?.filter((o) => game.options?.includes(o.id))
                .map((o) => (
                  <div key={o.id}>
                    <p className="ask">{o.nom}</p>
                    <RuleList rules={o.rules} />
                  </div>
                ))}
            </Details>
          )}
          <Details title="Modifier les noms">
            {game.joueurs.map((_, i) => (
              <NameField key={i} game={game} index={i} />
            ))}
          </Details>
        </section>
      </div>
    </>
  )
}
