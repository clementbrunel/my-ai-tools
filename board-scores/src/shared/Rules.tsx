import type { GameDef } from '../core/types'
import { Details } from './Details'

const RuleList = ({ rules }: { rules: string[] }) => (
  <ul>
    {rules.map((r) => (
      <li key={r}>{r}</li>
    ))}
  </ul>
)

/** The rules of a game, with those of the expansions in play. */
export function Rules({ def, options }: { def: GameDef; options?: string[] }) {
  if (!def.rules) return null
  return (
    <Details title="Rappel des règles">
      <RuleList rules={def.rules} />
      {def.options
        ?.filter((o) => options?.includes(o.id))
        .map((o) => (
          <div key={o.id}>
            <p className="ask">{o.nom}</p>
            <RuleList rules={o.rules} />
          </div>
        ))}
    </Details>
  )
}
