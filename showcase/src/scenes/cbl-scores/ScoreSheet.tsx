import { useState, type CSSProperties } from 'react'
import type { Lang } from '../../apps'
import { Dice, Meeple } from './art'
import { GAMES, ROUNDS, TOP, players, txt } from './data'
import './ScoreSheet.css'

/** Glimpse of CBL Scores: one sample game, one button, and a thumbnail per supported game. The stacks grow as the points add up. */
export default function ScoreSheet({ lang }: { lang: Lang }) {
  const t = txt[lang]
  const [noted, setNoted] = useState(1)
  const totals = players.map((_, i) => ROUNDS.slice(0, noted).reduce((sum, round) => sum + round[i], 0))
  const best = Math.max(...totals)
  const over = noted === ROUNDS.length

  return (
    <div className="stage scores">
      <div className="scores-scene">
        <Dice />
        <div className="scores-cols">
          {players.map((p, i) => (
            <div key={p.name} className="scores-piece" style={{ '--p': totals[i] / TOP, '--c': p.color } as CSSProperties}>
              <Meeple color={p.color} />
              <i />
            </div>
          ))}
        </div>
      </div>
      <div className="scores-panel">
        <div className="scores-cols">
          {players.map((p, i) => (
            <p key={p.name} className={`scores-total${totals[i] === best ? ' lead' : ''}`}><b>{totals[i]}</b>{p.name}</p>
          ))}
        </div>
        <p className="scores-line" aria-live="polite">{over ? t.wins(players[totals.indexOf(best)].name) : t.round(noted)}</p>
        <button className="scores-save" onClick={() => setNoted(over ? 1 : noted + 1)}>{over ? t.again : t.save}</button>
      </div>
      <ul className="scores-games" aria-label={t.games}>
        {GAMES.map((g) => <li key={g.id}><img src={`./scenes/cbl-scores/${g.id}.webp`} alt="" width={358} height={201} /><span>{g.name}</span></li>)}
      </ul>
    </div>
  )
}
