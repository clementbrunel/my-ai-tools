import type { BreakdownProps } from '../../core/types'
import { ScoreCells, ScoreTable } from '../ScoreTable'
import { type Category, categoryPoints, linesOf } from './lines'

/** The finished count: the points of each player in each category. */
export function Breakdown({ players, round, categories }: BreakdownProps & { categories: Category[] }) {
  const lines = linesOf(round)
  return (
    <ScoreTable players={players} totals={round.s}>
      {lines &&
        categories.map((c) => (
          <tr key={c.nom}>
            <th scope="row" style={{ '--k': c.color }}>
              {c.nom}
            </th>
            <ScoreCells scores={players.map((_, i) => categoryPoints(c, (f) => lines[f]?.[i] ?? 0))} />
          </tr>
        ))}
    </ScoreTable>
  )
}
