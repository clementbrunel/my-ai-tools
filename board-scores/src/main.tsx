import './styles/index.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { enableInstall } from './core/install'
import { startSession } from './core/session'
import { loadGames } from './core/store'
import { startSync } from './core/sync'

loadGames()
enableInstall()
startSession(() => {
  createRoot(document.getElementById('app')!).render(<App />)
  startSync()
})
