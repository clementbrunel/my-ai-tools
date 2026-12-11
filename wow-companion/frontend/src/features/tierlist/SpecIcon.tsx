import { CLASSES } from '../../lib/classes'
import { iconFallback, iconUrl } from '../../lib/icons'
import type { TierSpec } from './data'

export default function SpecIcon({ spec }: { spec: TierSpec }) {
  const cls = CLASSES[spec.c]
  return (
    <span className="ico" style={{ '--cc': cls.color } as React.CSSProperties}>
      <img alt="" src={iconUrl(spec.ic)} onError={iconFallback} loading="lazy" />
      <img className="cls" alt="" src={iconUrl(cls.icon, 36)} onError={iconFallback} loading="lazy" />
    </span>
  )
}
