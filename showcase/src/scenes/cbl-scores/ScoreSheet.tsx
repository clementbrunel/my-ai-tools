import { useState, type CSSProperties } from 'react'
import type { Lang } from '../../apps'
import { games, players, txt, type GameId } from './data'
import { standings } from './scoring'
import './ScoreSheet.css'

/** Playable extract of CBL Scores: pick a game, note rounds, watch the pieces move until someone wins. */
export default function ScoreSheet({ lang }: { lang: Lang }) {
  const t = txt[lang]
  const [id, setId] = useState<GameId>('odin')
  const game = games[id]
  const [rounds, setRounds] = useState(game.start)
  const [entry, setEntry] = useState(game.suggestions[0])
  const { totals, best, winners } = standings(game, rounds)
  const over = winners.length > 0

  const restart = (next: GameId) => {
    setId(next)
    setRounds(games[next].start)
    setEntry(games[next].suggestions[0])
  }
  const save = () => {
    setRounds([...rounds, entry])
    setEntry(game.suggestions[rounds.length % game.suggestions.length])
  }
  const change = (player: number, by: number) => setEntry(entry.map((v, i) => (i === player ? v + by : v)))
  const { Backdrop, Piece, Foreground } = game

  return (
    <div className={`stage scores scores-${id}`}>
      <div className="scores-tabs" role="group" aria-label={t.games}>
        {(Object.keys(games) as GameId[]).map((g) => (
          <button key={g} aria-pressed={g === id} onClick={() => g !== id && restart(g)}>{games[g].name}</button>
        ))}
      </div>
      <div className="scores-scene" key={id}>
        <Backdrop />
        <div className="scores-cols">
          {players.map((p, i) => (
            <div key={p.name} className="scores-piece" style={{ '--p': Math.min(1, totals[i] / game.target) } as CSSProperties}>
              <Piece color={p.color} index={p.index} />
            </div>
          ))}
        </div>
        {Foreground && <Foreground />}
      </div>
      <div className="scores-panel">
        <div className="scores-cols">
          {players.map((p, i) => (
            <p key={p.name} className={`scores-total${totals[i] === best ? ' lead' : ''}`}><b>{totals[i]}</b>{p.name}</p>
          ))}
        </div>
        <p className="scores-line" aria-live="polite">
          {over ? <strong>{t.wins(winners.map((i) => players[i].name))}</strong> : <><strong>{t.round(rounds.length + 1)}</strong> · {game.question[lang]}</>}
        </p>
        <div className={`scores-cols${over ? ' scores-off' : ''}`}>
          {players.map((p, i) => (
            <div key={p.name} className="scores-step">
              <button aria-label={t.less(p.name)} disabled={over || entry[i] <= 0} onClick={() => change(i, -1)}>−</button>
              <output>{entry[i]}</output>
              <button aria-label={t.more(p.name)} disabled={over || entry[i] >= game.max} onClick={() => change(i, 1)}>+</button>
            </div>
          ))}
        </div>
        <button className="scores-save" onClick={over ? () => restart(id) : save}>{over ? t.again : t.save}</button>
        <p className="scores-goal">{game.goal[lang]}</p>
      </div>
    </div>
  )
}
