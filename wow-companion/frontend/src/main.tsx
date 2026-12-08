import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import './styles.css'
import App from './App'
import { loadPreviewIcons } from './lib/icons'

// Aperçu publié en artefact claude.ai : routage par hash (pas de réécriture d'URL côté hébergeur).
const Router = import.meta.env.VITE_PREVIEW ? HashRouter : BrowserRouter

loadPreviewIcons().then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
))
