import { totals } from '../../core/scoring'
import type { Game, Round } from '../../core/types'
import { ScoreCells, ScoreTable } from '../../shared/ScoreTable'

interface RoundRowProps {
  round: Round
  index: number
  sens: Game['sens']
  onEdit: () => void
}
const RoundRow = ({ round, index, sens, onEdit }: RoundRowProps) => (
  <tr>
    <td>
      <button onClick={onEdit} aria-label={`Corriger la manche ${index + 1}`}>
        {index + 1}
      </button>
    </td>
    <ScoreCells scores={round.s} sens={sens} />
  </tr>
)

export function RoundTable({ game, onEdit }: { game: Game; onEdit: (round: number) => void }) {
  if (!game.manches.length) return <p style={{ marginTop: 8 }}>La première manche validée s’inscrira ici.</p>
  return (
    <>
      <ScoreTable corner="N°" players={game.joueurs} totals={totals(game)}>
        {game.manches.map((m, r) => (
          <RoundRow key={r} round={m} index={r} sens={game.sens} onEdit={() => onEdit(r)} />
        ))}
      </ScoreTable>
      <p className="soft" style={{ marginTop: 10 }}>
        Touchez un numéro pour corriger une manche.
      </p>
    </>
  )
}
