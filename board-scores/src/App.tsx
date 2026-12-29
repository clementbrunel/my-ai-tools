import { useLayoutEffect } from 'react'
import { useHash } from './core/session'
import { useGames } from './core/store'
import { GAMES } from './games'
import { GamePage } from './pages/game/GamePage'
import { HomePage } from './pages/home/HomePage'
import { PlayPage } from './pages/play/PlayPage'
import { Toast } from './shared/Toast'

export function App() {
  const hash = useHash(),
    games = useGames(),
    newGame = hash.startsWith('nouveau-') ? hash.slice(8) : '',
    playing = hash.startsWith('p-') ? hash.slice(2) : '',
    page = Object.hasOwn(GAMES, newGame) ? newGame : '',
    theme = page || games[playing]?.jeu || 'home'

  useLayoutEffect(() => {
    document.body.className = 't-' + theme
  }, [theme])
  // Braces needed: recent browsers return a promise from scrollTo, which React would take for a cleanup function
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [hash])

  return (
    <>
      <main>
        {page ? <GamePage key={page} id={page} /> : playing ? <PlayPage key={playing} id={playing} /> : <HomePage />}
      </main>
      <Toast />
    </>
  )
}
