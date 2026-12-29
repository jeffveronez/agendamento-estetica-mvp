import { useEffect } from 'react'
import AuthLoadingScreen from './AuthLoadingScreen'
import { useAuth } from '../hooks/useAuth'

/**
 * Guarda da rota #/painel. Exige sessão e uma clínica própria vinculada por
 * owner_id; quem ainda não tem clínica vai para o onboarding.
 */
export default function StaffRoute({ children }) {
  const {
    isLoading,
    isAuthenticated,
    isClinicLoading,
    ownerClinic,
    clinicError,
    refreshClinic,
  } = useAuth()
  const canAccess = isAuthenticated && Boolean(ownerClinic)
  const showLoading =
    isLoading || (isClinicLoading && !ownerClinic) || !canAccess

  useEffect(() => {
    if (isLoading || isClinicLoading || clinicError) return

    if (!isAuthenticated) {
      window.location.replace('#/login')
      return
    }

    if (!ownerClinic) {
      window.location.replace('#/onboarding')
    }
  }, [clinicError, isAuthenticated, isClinicLoading, isLoading, ownerClinic])

  if (clinicError) {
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

  if (showLoading) {
    return (
      <AuthLoadingScreen
        label={
          isLoading || isClinicLoading
            ? 'Verificando sua clínica...'
            : isAuthenticated
              ? 'Abrindo seu onboarding...'
              : 'Redirecionando para o login...'
        }
      />
    )
  }

  return children
}
