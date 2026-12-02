import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import Logo from './components/Logo'
import Home from './pages/Home'
import OwnerDashboard from './pages/OwnerDashboard'
import OwnerLogin from './pages/OwnerLogin'
import { useAuth } from './hooks/useAuth'

function getRoute() {
  const hash = window.location.hash

  if (hash.startsWith('#/login')) return 'login'
  if (hash.startsWith('#/painel')) return 'dashboard'
  return 'home'
}

function AuthLoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-6 text-center">
      <div>
        <div className="flex justify-center">
          <Logo />
        </div>
        <LoaderCircle
          className="mx-auto mt-8 size-5 animate-spin text-emerald-deep"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">Verificando acesso...</p>
      </div>
    </div>
  )
}

export default function App() {
  const { isAuthenticated, isStaff, isLoading } = useAuth()
  const [route, setRoute] = useState(getRoute)
  const routeRef = useRef(route)

  useEffect(() => {
    function handleHashChange() {
      const nextRoute = getRoute()
      const changed = nextRoute !== routeRef.current

      routeRef.current = nextRoute
      setRoute(nextRoute)

      if (changed) {
        window.scrollTo({ top: 0, left: 0 })
      }
    }

    window.addEventListener('hashchange', handleHashChange)

    return () => {
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  useEffect(() => {
    if (route === 'login' && !isLoading && isAuthenticated && isStaff) {
      window.location.replace('#/painel')
    }

    if (route === 'dashboard' && !isLoading && (!isAuthenticated || !isStaff)) {
      window.location.replace('#/login')
    }
  }, [route, isLoading, isAuthenticated, isStaff])

  if (route === 'login' || route === 'dashboard') {
    if (isLoading) return <AuthLoadingScreen />
    if (!isAuthenticated || !isStaff) return <OwnerLogin />
    return <OwnerDashboard />
  }

  return <Home />
}
