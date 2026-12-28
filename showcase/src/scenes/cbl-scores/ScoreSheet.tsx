import { useState, type CSSProperties } from 'react'
import type { Lang } from '../../apps'
import { Fjord, Sea, Viking } from './art'
import { ROUNDS, TARGET, players, txt } from './data'
import './ScoreSheet.css'

/** Glimpse of CBL Scores: one sample game, one button. The longships sink as the points add up. */
export default function ScoreSheet({ lang }: { lang: Lang }) {
  const t = txt[lang]
  const [noted, setNoted] = useState(1)
  const totals = players.map((_, i) => ROUNDS.slice(0, noted).reduce((sum, round) => sum + round[i], 0))
  const best = Math.min(...totals)
  const over = noted === ROUNDS.length

  return (
    <div className="stage scores">
      <div className="scores-scene">
        <Fjord />
        <div className="scores-cols">
          {players.map((p, i) => (
            <div key={p.name} className="scores-piece" style={{ '--p': Math.min(1, totals[i] / TARGET) } as CSSProperties}>
              <Viking color={p.color} index={p.index} />
            </div>
          ))}
        </div>
        <Sea />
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
    </div>
  )
}
