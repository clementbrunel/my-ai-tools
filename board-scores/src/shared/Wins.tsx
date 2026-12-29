import { status } from '../core/scoring'
import type { Game } from '../core/types'

/** How often each player won. */
export function Wins({ games }: { games: Game[] }) {
  const players = new Map<string, { won: number; played: number }>()
  for (const g of games) {
    const { winners } = status(g)
    for (const n of new Set(g.joueurs.map((j) => j.n))) {
      const p = players.get(n) ?? { won: 0, played: 0 }
      players.set(n, { won: p.won + +winners.includes(n), played: p.played + 1 })
    }
  }
  const ranking = [...players].sort(([, a], [, b]) => b.won - a.won || a.played - b.played).slice(0, 8)
  return (
    <div className="wins">
      {ranking.map(([n, p]) => (
        <div key={n}>
          <span>{n}</span>
          <div className="bar">
            <i style={{ width: `${(p.won / p.played) * 100}%` }} />
          </div>
          <b>
            {p.won} sur {p.played}
          </b>
        </div>
      ))}
    </div>
  )
}
