import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppLayout from '@/layout/AppLayout'
import Dashboard from '@/pages/Dashboard'
import Overview from '@/pages/Overview'
import Transactions from '@/pages/Transactions'

/** The Enable Banking callback redirects to "/?connected=…": the consent notice lives on the accounts page. */
function Home() {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  if (params.has('connected') || params.has('connectError')) return <Navigate to={`/comptes${search}`} replace />
  return <Overview />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="comptes" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
