import { useRef } from 'react'
import { correctionOf, entryFor, status } from '../../core/scoring'
import { setEntry, useSession } from '../../core/session'
import { useGames } from '../../core/store'
import type { Game } from '../../core/types'
import { GAMES, gameName } from '../../games'
import { Header } from '../../shared/Header'
import { Scene } from '../../shared/Scene'
import { Result } from './Result'
import { RoundEntry } from './RoundEntry'
import { RoundsPanel } from './RoundsPanel'

export function PlayPage({ id }: { id: string }) {
  const game = useGames()[id]
  return game ? <Play game={game} /> : <NotFound />
}

const NotFound = () => (
  <>
    <Header title="Partie introuvable" />
    <div className="wrap">
      <p>Cette partie n’est pas sur la feuille. Elle a peut-être été supprimée, ou se charge encore.</p>
    </div>
  </>
)

function Play({ game }: { game: Game }) {
  const entry = entryFor(game, useSession().entry),
    columns = useRef<HTMLDivElement>(null),
    { t, n, best, over } = status(game),
    def = GAMES[game.jeu]
  function edit(round: number) {
    setEntry(correctionOf(game, round))
    columns.current!.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <Header title={gameName(game)}>
        <span className="soft">{def.Breakdown ? '' : game.cible === 0 ? 'Une manche' : game.cible ? 'Seuil ' + game.cible : ''}</span>
      </Header>
      <Scene def={def} players={game.joueurs} totals={t} target={game.cible} best={n ? best : null} />
      {over && <Result game={game} />}
      <div className="wrap cols" ref={columns}>
        {(entry.m !== null || !over) && <RoundEntry game={game} entry={entry} />}
        <RoundsPanel game={game} over={over} onEdit={edit} />
      </div>
    </>
  )
}
