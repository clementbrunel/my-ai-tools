import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import PreviewBadge from './preview/PreviewBadge.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    {import.meta.env.VITE_PREVIEW && <PreviewBadge />}
  </React.StrictMode>,
)
