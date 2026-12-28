import type { ReactNode } from 'react'
import type { Direction, Player } from '../core/types'

/** One cell per player, the best score highlighted. */
export function ScoreCells({ scores, sens }: { scores: number[]; sens?: Direction }) {
  const best = sens === 'bas' ? Math.min(...scores) : Math.max(...scores)
  return scores.map((x, i) => (
    <td key={i} className={x === best ? 'z' : ''}>
      <span>{x}</span>
    </td>
  ))
}

interface ScoreTableProps {
  corner?: string
  players: Player[]
  totals: number[]
  children: ReactNode // the rows, each with a first cell before those of the players
}

/** One column per player, with their totals at the bottom. */
export const ScoreTable = ({ corner, players, totals, children }: ScoreTableProps) => (
  <div className="scroll">
    <table>
      <thead>
        <tr>
          {corner ? <th>{corner}</th> : <td />}
          {players.map((j, i) => (
            <th key={i} title={j.n}>
              {j.n}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
      <tfoot>
        <tr>
          <td />
          {totals.map((x, i) => (
            <td key={i}>{x}</td>
          ))}
        </tr>
      </tfoot>
    </table>
  </div>
)
