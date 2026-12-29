import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import AuthLoadingScreen from './components/AuthLoadingScreen'
import StaffRoute from './components/StaffRoute'
import PublicClinicPage from './pages/PublicClinicPage'
import Login from './pages/Login'
import OwnerDashboard from './pages/OwnerDashboard'
import Onboarding from './pages/Onboarding'
import ClinicSettings from './pages/ClinicSettings'
import Signup from './pages/Signup'
import {
  ClinicContentContext,
  DEFAULT_CLINIC,
  setCurrentClinic,
} from './lib/currentClinic'
import { buildClinicContent } from './lib/clinicContent'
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
        : path === 'cadastro'
          ? '#/cadastro'
          : path === 'onboarding'
            ? '#/onboarding'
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
  if (path === 'painel/configuracoes') {
    return { type: 'settings', slug: null, key: 'settings' }
  }
  if (path === 'cadastro') {
    return { type: 'signup', slug: null, key: 'signup' }
  }
  if (path === 'onboarding') {
    return { type: 'onboarding', slug: null, key: 'onboarding' }
  }

  // Callback de confirmação de e-mail do Supabase: depois de detectSessionInUrl
  // consumir os tokens, a usuária sem clínica precisa cair no onboarding.
  if (
    window.location.hash.includes('access_token=') ||
    window.location.hash.includes('refresh_token=') ||
    window.location.hash.includes('type=signup')
  ) {
    return { type: 'onboarding', slug: null, key: 'onboarding-callback' }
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
    isLoading,
    isClinicLoading,
    ownerClinic,
    clinicError,
    refreshClinic,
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
    if (isLoading || isPasswordRecovery || isClinicLoading || clinicError) return

    if (!isAuthenticated) {
      if (route.type === 'onboarding') {
        window.location.replace('#/login')
      }
      return
    }

    if (ownerClinic) {
      if (
        route.type === 'login' ||
        route.type === 'signup' ||
        route.type === 'onboarding'
      ) {
        window.location.replace('#/painel')
      }
      return
    }

    if (route.type === 'login' || route.type === 'signup') {
      window.location.replace('#/onboarding')
    }
  }, [
    route,
    isLoading,
    isPasswordRecovery,
    isClinicLoading,
    isAuthenticated,
    ownerClinic,
    clinicError,
  ])

  useLayoutEffect(() => {
    if (
      ownerClinic &&
      (route.type === 'dashboard' || route.type === 'settings')
    ) {
      setCurrentClinic(ownerClinic)
    }
  }, [ownerClinic, route.type])

  if (isPasswordRecovery) {
    if (isLoading) {
      return (
        <AuthLoadingScreen label="Preparando a redefinição de senha..." />
      )
    }

    return <Login />
  }

  if (
    isAuthenticated &&
    clinicError &&
    ['dashboard', 'settings', 'login', 'signup', 'onboarding'].includes(route.type)
  ) {
    return (
      <main className="grid min-h-screen place-items-center bg-cream px-6 text-center">
        <div className="w-full max-w-md rounded-3xl border border-sand/80 bg-ivory p-8">
          <h1 className="font-display text-3xl text-ink">
            Não foi possível verificar sua clínica.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {clinicError.message}
          </p>
          <button
            type="button"
            onClick={() => refreshClinic()}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-deep px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    )
  }

  if (route.type === 'dashboard') {
    return (
      <StaffRoute>
        <ClinicContentContext.Provider
          value={ownerClinic ? buildClinicContent(ownerClinic) : null}
        >
          <OwnerDashboard />
        </ClinicContentContext.Provider>
      </StaffRoute>
    )
  }

  if (route.type === 'settings') {
    return (
      <StaffRoute>
        <ClinicContentContext.Provider
          value={ownerClinic ? buildClinicContent(ownerClinic) : null}
        >
          <ClinicSettings />
        </ClinicContentContext.Provider>
      </StaffRoute>
    )
  }

  if (route.type === 'login') {
    if (isLoading || isClinicLoading) return <AuthLoadingScreen />
    if (isAuthenticated) {
      return (
        <AuthLoadingScreen
          label={
            ownerClinic ? 'Abrindo o painel...' : 'Abrindo seu onboarding...'
          }
        />
      )
    }

    return <Login />
  }

  if (route.type === 'signup') {
    if (isLoading || isClinicLoading) return <AuthLoadingScreen />
    if (isAuthenticated) {
      return (
        <AuthLoadingScreen
          label={
            ownerClinic ? 'Abrindo o painel...' : 'Abrindo seu onboarding...'
          }
        />
      )
    }

    return <Signup />
  }

  if (route.type === 'onboarding') {
    if (isLoading || isClinicLoading) return <AuthLoadingScreen />
    if (!isAuthenticated) {
      return <AuthLoadingScreen label="Redirecionando para o login..." />
    }
    if (ownerClinic) {
      return <AuthLoadingScreen label="Abrindo o painel..." />
    }

    return <Onboarding />
  }

  return <PublicClinicPage key={route.key} slug={route.slug} />
}
