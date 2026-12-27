import { totals } from '../../core/scoring'
import type { Game, Round } from '../../core/types'

interface RoundRowProps {
  round: Round
  index: number
  sens: Game['sens']
  onEdit: () => void
}
function RoundRow({ round, index, sens, onEdit }: RoundRowProps) {
  const best = sens === 'bas' ? Math.min(...round.s) : Math.max(...round.s)
  return (
    <tr>
      <td>
        <button onClick={onEdit} aria-label={`Corriger la manche ${index + 1}`}>
          {index + 1}
        </button>
      </td>
      {round.s.map((x, i) => (
        <td key={i} className={x === best ? 'z' : ''}>
          <span>{x}</span>
        </td>
      ))}
    </tr>
  )
}

export function RoundTable({ game, onEdit }: { game: Game; onEdit: (round: number) => void }) {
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
            {game.manches.map((m, r) => (
              <RoundRow key={r} round={m} index={r} sens={game.sens} onEdit={() => onEdit(r)} />
            ))}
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
