import { useEffect, useRef, useState } from 'react'
import Home from './pages/Home'
import OwnerDashboard from './pages/OwnerDashboard'

function getRoute() {
  return window.location.hash.startsWith('#/painel') ? 'dashboard' : 'home'
}

export default function App() {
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

  return route === 'dashboard' ? <OwnerDashboard /> : <Home />
}
