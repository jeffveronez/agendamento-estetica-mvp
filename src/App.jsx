import { useEffect, useRef, useState } from 'react'
import AuthLoadingScreen from './components/AuthLoadingScreen'
import StaffRoute from './components/StaffRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import OwnerDashboard from './pages/OwnerDashboard'
import { useAuth } from './hooks/useAuth'

function getRoute() {
  const hash = window.location.hash

  if (hash.startsWith('#/login')) return 'login'
  if (hash.startsWith('#/painel')) return 'dashboard'
  return 'home'
}

export default function App() {
  const { isAuthenticated, isOwnerOrStaff, isLoading } = useAuth()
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
    if (
      route === 'login' &&
      !isLoading &&
      isAuthenticated &&
      isOwnerOrStaff
    ) {
      window.location.replace('#/painel')
    }
  }, [route, isLoading, isAuthenticated, isOwnerOrStaff])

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
