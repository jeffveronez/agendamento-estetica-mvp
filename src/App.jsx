import { useEffect, useRef, useState } from 'react'
import AuthLoadingScreen from './components/AuthLoadingScreen'
import StaffRoute from './components/StaffRoute'
import PublicClinicPage from './pages/PublicClinicPage'
import Login from './pages/Login'
import OwnerDashboard from './pages/OwnerDashboard'
import { DEFAULT_CLINIC, setCurrentClinic } from './lib/currentClinic'
import { useAuth } from './hooks/useAuth'

function getHashPathRaw() {
  const hash = window.location.hash.replace(/^#/, '')
  const [path] = hash.split('?')

  return path.replace(/^\/+|\/+$/g, '')
}

function getHashPath() {
  return getHashPathRaw().toLowerCase()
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

  const rawPath = getHashPathRaw()
  const path = rawPath.toLowerCase()

  if (path === 'login') return { type: 'login', slug: null, key: 'login' }
  if (path === 'painel') {
    return { type: 'dashboard', slug: null, key: 'dashboard' }
  }

  if (path.startsWith('s/')) {
    let slug = rawPath.slice(2)

    try {
      slug = decodeURIComponent(slug)
    } catch {
      // Mantém o valor recebido; a consulta apenas não encontrará a clínica.
    }

    return { type: 'public', slug, key: `public-slug:${slug}` }
  }

  // A raiz e rotas desconhecidas caem na clínica padrão, sem reload.
  return { type: 'public', slug: null, key: 'public-default' }
}

function isSameRoute(current, next) {
  if (current.type !== next.type) return false
  if (current.type !== 'public') return true
  return current.slug === next.slug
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
      if (isSameRoute(routeRef.current, nextRoute)) return

      if (nextRoute.type !== 'public' || nextRoute.slug === null) {
        setCurrentClinic(DEFAULT_CLINIC)
      }

      routeRef.current = nextRoute
      setRoute(nextRoute)
      window.scrollTo({ top: 0, left: 0 })
    }

    window.addEventListener('hashchange', handleHashChange)

    return () => {
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  useEffect(() => {
    if (isPasswordRecovery && route.type !== 'login') {
      window.location.replace('#/login')
    }
  }, [route, isPasswordRecovery])

  useEffect(() => {
    if (
      route.type === 'login' &&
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

  if (route.type === 'dashboard') {
    return (
      <StaffRoute>
        <OwnerDashboard />
      </StaffRoute>
    )
  }

  if (route.type === 'login') {
    if (isLoading) return <AuthLoadingScreen />
    if (isAuthenticated && isOwnerOrStaff) {
      return <AuthLoadingScreen label="Abrindo o painel..." />
    }

    return <Login />
  }

  return <PublicClinicPage key={route.key} slug={route.slug} />
}
