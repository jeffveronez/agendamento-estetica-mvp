import { useEffect } from 'react'
import AuthLoadingScreen from './AuthLoadingScreen'
import { useAuth } from '../hooks/useAuth'

/**
 * Guarda da rota #/painel. Não renderiza o painel enquanto a sessão não for
 * válida e o usuário não tiver papel owner/staff; redireciona para o login.
 */
export default function StaffRoute({ children }) {
  const { isLoading, isAuthenticated, isOwnerOrStaff } = useAuth()
  const canAccess = isAuthenticated && isOwnerOrStaff

  useEffect(() => {
    if (isLoading || canAccess) return
    window.location.replace('#/login')
  }, [isLoading, canAccess])

  if (isLoading || !canAccess) {
    return (
      <AuthLoadingScreen
        label={
          isLoading
            ? 'Verificando acesso...'
            : 'Redirecionando para o login...'
        }
      />
    )
  }

  return children
}
