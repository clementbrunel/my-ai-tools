import type { Lang } from '../../apps'
import type { Key } from './browser'
import { txt } from './data'
import './Remote.css'

const ARROWS = { up: 'M5 15l7-7 7 7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7' }

/** Remote control: arrows, OK and Back, the only keys the app needs. */
export default function Remote({ lang, onKey }: { lang: Lang; onKey: (key: Key) => void }) {
  const t = txt[lang]
  return (
    <div className="mdroid-remote" role="group" aria-label={t.remote}>
      {(Object.keys(ARROWS) as (keyof typeof ARROWS)[]).map((k) => (
        <button key={k} className={k} aria-label={t[k]} onClick={() => onKey(k)}><svg viewBox="0 0 24 24"><path d={ARROWS[k]} /></svg></button>
      ))}
      <button className="ok" onClick={() => onKey('ok')}>OK</button>
      <button className="back" onClick={() => onKey('back')}>{t.back}</button>
    </div>
  )
}
