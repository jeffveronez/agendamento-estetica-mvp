import { useEffect, useState } from 'react'
import { AuthContext } from './authContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const DEMO_SESSION_KEY = 'lumiere:demo-owner-session'
const STAFF_ROLES = ['owner', 'staff']
const DEMO_USER = {
  id: 'demo-owner',
  email: 'demo@lumiere.local',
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

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [demoUser, setDemoUser] = useState(getDemoUser)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) return undefined

    let cancelled = false

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return
        setSession(data.session ?? null)
        setIsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setSession(null)
        setIsLoading(false)
      })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return
      setSession(nextSession ?? null)
      setIsLoading(false)
    })

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  const user = demoUser ?? session?.user ?? null
  const role = user?.app_metadata?.role
  const isAuthenticated = Boolean(user)
  const isStaff = isSupabaseConfigured
    ? STAFF_ROLES.includes(role)
    : Boolean(demoUser)

  async function signIn(email, password) {
    if (!supabase) {
      return {
        error: {
          code: 'DEMO_MODE',
          message:
            'O login por e-mail está disponível apenas com o Supabase configurado. Use o acesso de demonstração.',
        },
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return { error: mapAuthError(error, 'Não foi possível entrar no painel.') }
    }

    if (!STAFF_ROLES.includes(data.user?.app_metadata?.role)) {
      await supabase.auth.signOut()
      return {
        error: {
          code: 'NOT_STAFF',
          message:
            'Esta conta não tem permissão de owner/staff para acessar o painel.',
        },
      }
    }

    setSession(data.session ?? null)
    return { error: null }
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
    return { error: null }
  }

  async function signOut() {
    if (supabase && session) {
      const { error } = await supabase.auth.signOut()

      if (error) {
        return {
          error: mapAuthError(error, 'Não foi possível sair do painel agora.'),
        }
      }
    }

    setSession(null)
    setDemoUser(null)
    persistDemoUser(false)
    return { error: null }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isAuthenticated,
        isStaff,
        isDemoMode: !isSupabaseConfigured,
        signIn,
        signInDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
