import { useEffect, useRef, useState } from 'react'
import AuthLoadingScreen from './components/AuthLoadingScreen'
import StaffRoute from './components/StaffRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import OwnerDashboard from './pages/OwnerDashboard'
import { useAuth } from './hooks/useAuth'

function getHashPath() {
  const hash = window.location.hash.replace(/^#/, '')
  const [path] = hash.split('?')

  return path.replace(/^\/+|\/+$/g, '').toLowerCase()
}

/**
 * Aceita variações como #login, #/login/ e /#login, gravando sempre o hash
 * canônico com replaceState (sem recarregar a página).
 */
function normalizeHashRoute() {
  const path = getHashPath()
  const canonicalHash =
    path === 'login'
      ? '#/login'
      : path === 'painel'
        ? '#/painel'
        : null

  if (!canonicalHash || window.location.hash === canonicalHash) {
    return
  }

  const canonicalUrl = `${window.location.pathname}${window.location.search}${canonicalHash}`

  try {
    window.history.replaceState(null, '', canonicalUrl)
  } catch {
    window.location.replace(canonicalHash)
  }
}

function getRoute() {
  normalizeHashRoute()

  const path = getHashPath()
  if (path === 'login') return 'login'
  if (path === 'painel') return 'dashboard'

  // Rotas desconhecidas caem na landing, sem reload e sem tela em branco.
  return 'home'
}

export default function App() {
  const {
    isAuthenticated,
    isOwnerOrStaff,
    isLoading,
    isPasswordRecovery,
  } = useAuth()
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
    if (isPasswordRecovery && route !== 'login') {
      window.location.replace('#/login')
    }
  }, [route, isPasswordRecovery])

  useEffect(() => {
    if (
      route === 'login' &&
      !isLoading &&
      !isPasswordRecovery &&
      isAuthenticated &&
      isOwnerOrStaff
    ) {
      window.location.replace('#/painel')
    }
  }, [route, isLoading, isAuthenticated, isOwnerOrStaff, isPasswordRecovery])

  if (isPasswordRecovery) {
    if (isLoading) {
      return (
        <AuthLoadingScreen label="Preparando a redefinição de senha..." />
      )
    }

    return <Login />
  }

  if (route === 'dashboard') {
    return (
      <StaffRoute>
        <OwnerDashboard />
      </StaffRoute>
    )
  }

  if (route === 'login') {
    if (isLoading) return <AuthLoadingScreen />
    if (isAuthenticated && isOwnerOrStaff) {
      return <AuthLoadingScreen label="Abrindo o painel..." />
    }

    return <Login />
  }

  return <Home />
}
