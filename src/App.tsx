import { useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Home } from './pages/Home'
import { Transactions } from './pages/Transactions'
import { AddTransaction } from './pages/AddTransaction'
import { Insights } from './pages/Insights'
import { Reports } from './pages/Reports'
import { Goals } from './pages/Goals'
import { Savings } from './pages/Savings'
import { Settings } from './pages/Settings'
import { Onboarding } from './pages/Onboarding'
import { BurnoutForecast } from './pages/BurnoutForecast'
import { Debts } from './pages/Debts'
import { useStore, touchLastSeen } from './store/useStore'

// ---------------------------------------------------------------------------
// Router. The app shell owns hydration + onboarding gating; every other route
// is a page inside the shell's <Outlet/>.
// ---------------------------------------------------------------------------

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'transactions', element: <Transactions /> },
      { path: 'add', element: <AddTransaction /> },
      { path: 'burnout', element: <BurnoutForecast /> },
      { path: 'runway', element: <BurnoutForecast /> },
      { path: 'debts', element: <Debts /> },
      { path: 'splits', element: <Debts /> },
      { path: 'insights', element: <Insights /> },
      { path: 'reports', element: <Reports /> },
      { path: 'goals', element: <Goals /> },
      { path: 'savings', element: <Savings /> },
      { path: 'settings', element: <Settings /> },
      { path: 'onboarding', element: <Onboarding /> },
      { path: '*', element: <Home /> },
    ],
  },
])

export function App() {
  const hydrated = useStore((s) => s.hydrated)

  useEffect(() => {
    if (hydrated) touchLastSeen()
  }, [hydrated])

  return <RouterProvider router={router} />
}
