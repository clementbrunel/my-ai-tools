// Preview build only: vite redirects `react-router-dom` imports here so BrowserRouter becomes a
// HashRouter (an artifact is served from a fixed path, client-side paths must live in the hash).
export * from 'react-router-dom'
export { HashRouter as BrowserRouter } from 'react-router-dom'
