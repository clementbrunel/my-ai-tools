import './styles/base.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { enableInstall } from './core/install'
import { startSession } from './core/session'
import { loadGames, startSync } from './core/store'

loadGames()
enableInstall()
startSession(() => {
  createRoot(document.getElementById('app')!).render(<App />)
  startSync()
})
