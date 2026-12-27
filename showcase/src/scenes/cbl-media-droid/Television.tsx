import { useReducer, type KeyboardEvent } from 'react'
import type { Lang } from '../../apps'
import { initialTv, tvReducer, type Key } from './browser'
import { txt } from './data'
import Remote from './Remote'
import Screen from './Screen'
import './Television.css'

const KEYS: Record<string, Key> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back' }

/** CBL Media Droid demo: a TV driven by its remote (or by the keyboard once the TV has the focus). */
export default function Television({ lang }: { lang: Lang }) {
  const [state, dispatch] = useReducer(tvReducer, initialTv)
  const onKeyDown = (e: KeyboardEvent) => {
    const key = KEYS[e.key]
    if (!key) return
    e.preventDefault() // the arrows would also move to the next scene
    dispatch({ key })
  }
  return (
    <div className="stage mdroid">
      <div className="mdroid-tv" tabIndex={0} role="group" aria-label={txt[lang].tv} onKeyDown={onKeyDown}>
        <div className="mdroid-screen"><Screen state={state} lang={lang} onOpen={(open) => dispatch({ open })} /></div>
      </div>
      <Remote lang={lang} onKey={(key) => dispatch({ key })} />
    </div>
  )
}
