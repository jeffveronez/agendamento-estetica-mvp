import { useEffect, useRef, useState } from 'react'
import {
  ACCESS_DENIED_MESSAGE,
  AuthContext,
  DEMO_EMAIL,
  isAuthenticated,
  isOwnerOrStaff,
} from './authContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const DEMO_SESSION_KEY = 'lumiere:demo-owner-session'
const DEMO_USER = {
  id: 'demo-owner',
  email: DEMO_EMAIL,
  app_metadata: { role: 'owner' },
  user_metadata: { full_name: 'Dona da clínica' },
}

function getDemoUser() {
  if (isSupabaseConfigured || typeof window === 'undefined') return null

  try {
    return window.sessionStorage.getItem(DEMO_SESSION_KEY) === 'true'
      ? DEMO_USER
      : null
  } catch {
    return null
  }
}

function persistDemoUser(isActive) {
  if (typeof window === 'undefined') return

  try {
    if (isActive) {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, 'true')
    } else {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY)
    }
  } catch {
    // sessionStorage indisponível: a sessão de demonstração segue em memória.
  }
}

async function discardLocalSupabaseSession() {
  if (!supabase) return

  try {
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    // A sessão em memória já é descartada pelo provider; não há o que fazer
    // se o storage também estiver indisponível.
  }
}

function mapPasswordResetError(error) {
  const message = (error?.message ?? '').toLowerCase()
  const status = error?.status

  if (
    status === 429 ||
    message.includes('too many') ||
    message.includes('rate limit') ||
    message.includes('security purposes')
  ) {
    return {
      code: 'TOO_MANY_REQUESTS',
      message:
        'Muitas solicitações de recuperação. Aguarde alguns minutos e tente novamente.',
    }
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message:
        'Não foi possível conectar. Verifique sua internet e tente novamente.',
    }
  }

  if (message.includes('invalid email') || message.includes('email address')) {
    return {
      code: 'INVALID_EMAIL',
      message: 'Informe um e-mail válido para receber o link.',
    }
  }

  return {
    code: 'RESET_ERROR',
    message:
      'Não foi possível solicitar a recuperação agora. Tente novamente em instantes.',
  }
}

function getPasswordResetRedirectUrl() {
  if (typeof window === 'undefined') return undefined

  return `${window.location.origin}${window.location.pathname}`
}

function mapAuthError(error, fallbackMessage) {
  const message = (error?.message ?? '').toLowerCase()
  const status = error?.status

  if (
    error?.code === 'invalid_credentials' ||
    message.includes('invalid login credentials')
  ) {
    return {
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha incorretos. Verifique e tente novamente.',
    }
  }

  if (message.includes('email not confirmed')) {
    return {
      code: 'EMAIL_NOT_CONFIRMED',
      message:
        'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
    }
  }

  if (status === 429 || message.includes('too many')) {
    return {
      code: 'TOO_MANY_REQUESTS',
      message: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
    }
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message:
        'Não foi possível conectar. Verifique sua internet e tente novamente.',
    }
  }

  return {
    code: 'AUTH_ERROR',
    message: fallbackMessage,
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [demoUser, setDemoUser] = useState(getDemoUser)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [accessNotice, setAccessNotice] = useState(null)
  const signOutQueuedRef = useRef(false)

  useEffect(() => {
    if (!supabase) return undefined

    let cancelled = false

    function requestSignOut() {
      if (cancelled || signOutQueuedRef.current) return

      signOutQueuedRef.current = true
      window.setTimeout(async () => {
        await discardLocalSupabaseSession()
        signOutQueuedRef.current = false
      }, 0)
    }

    function applySession(nextSession) {
      if (cancelled) return

      const nextUser = nextSession?.user ?? null

      if (nextUser && !isOwnerOrStaff(nextUser)) {
        setSession(null)
        setAccessNotice(ACCESS_DENIED_MESSAGE)
        requestSignOut()
        return
      }

      setSession(nextSession)
      if (nextUser) setAccessNotice(null)
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return
        applySession(data.session ?? null)
        setIsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setSession(null)
        setIsLoading(false)
      })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession ?? null)
      setIsLoading(false)
    })

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  const user = demoUser ?? session?.user ?? null
  const role = user?.app_metadata?.role ?? null
  const authenticated = Boolean(demoUser) || isAuthenticated(session)
  const ownerOrStaff = isOwnerOrStaff(user)

  async function signIn(email, password) {
    setAccessNotice(null)

    if (!supabase) {
      return {
        error: {
          code: 'DEMO_MODE',
          message:
            'O login por e-mail está disponível apenas com o Supabase configurado. Use as credenciais de teste ou o modo demonstração local.',
        },
      }
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        return {
          error: mapAuthError(error, 'Não foi possível entrar no painel.'),
        }
      }

      if (!isOwnerOrStaff(data.user)) {
        setSession(null)
        setAccessNotice(ACCESS_DENIED_MESSAGE)

        await discardLocalSupabaseSession()

        return {
          error: {
            code: 'NOT_STAFF',
            message: ACCESS_DENIED_MESSAGE,
          },
        }
      }

      setSession(data.session ?? null)
      setAccessNotice(null)
      return { error: null }
    } catch {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível conectar. Verifique sua internet e tente novamente.',
        },
      }
    }
  }

  async function requestPasswordReset(email) {
    if (!supabase) {
      return {
        error: {
          code: 'DEMO_MODE',
          message:
            'A recuperação de senha está disponível apenas com o Supabase configurado. No modo demonstração, use as credenciais de teste.',
        },
      }
    }

    const trimmedEmail = typeof email === 'string' ? email.trim() : ''

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return {
        error: {
          code: 'INVALID_EMAIL',
          message: 'Informe um e-mail válido para receber o link.',
        },
      }
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        { redirectTo: getPasswordResetRedirectUrl() },
      )

      if (error) {
        return { error: mapPasswordResetError(error) }
      }

      return { error: null }
    } catch {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível conectar. Verifique sua internet e tente novamente.',
        },
      }
    }
  }

  async function signInDemo() {
    if (isSupabaseConfigured) {
      return {
        error: {
          code: 'DEMO_NOT_AVAILABLE',
          message:
            'O acesso de demonstração está disponível apenas sem o Supabase configurado.',
        },
      }
    }

    persistDemoUser(true)
    setDemoUser(DEMO_USER)
    setAccessNotice(null)
    return { error: null }
  }

  async function signOut() {
    if (supabase) {
      try {
        await supabase.auth.signOut()
      } catch {
        // A limpeza local abaixo garante o logout do app mesmo sem rede.
      }

      await discardLocalSupabaseSession()
    }

    setSession(null)
    setDemoUser(null)
    setAccessNotice(null)
    persistDemoUser(false)
    return { error: null }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        role,
        isLoading,
        isAuthenticated: authenticated,
        isOwnerOrStaff: ownerOrStaff,
        isStaff: ownerOrStaff,
        isDemoMode: !isSupabaseConfigured,
        accessNotice,
        clearAccessNotice: () => setAccessNotice(null),
        signIn,
        requestPasswordReset,
        signInDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
