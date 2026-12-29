import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AuthContext,
  DEMO_EMAIL,
  isAuthenticated,
} from './authContext'
import { getOwnerClinic } from '../lib/appointments'
import { getDemoClinic } from '../lib/currentClinic'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const DEMO_SESSION_KEY = 'lumiere:demo-owner-session'
const RECOVERY_SESSION_KEY = 'lumiere:password-recovery'

function hasRecoverySession() {
  if (typeof window === 'undefined') return false

  try {
    return window.sessionStorage.getItem(RECOVERY_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

function persistRecoverySession(isActive) {
  if (typeof window === 'undefined') return

  try {
    if (isActive) {
      window.sessionStorage.setItem(RECOVERY_SESSION_KEY, 'true')
    } else {
      window.sessionStorage.removeItem(RECOVERY_SESSION_KEY)
    }
  } catch {
    // Sem storage, a recuperação ainda funciona durante a navegação atual.
  }
}

function readRecoveryParams() {
  if (typeof window === 'undefined') {
    return { tokenHash: null, isRecovery: false }
  }

  const searchParams = new URLSearchParams(window.location.search)
  const rawHash = window.location.hash.replace(/^#/, '')
  const [, hashQuery = ''] = rawHash.split('?')
  const hashParams = new URLSearchParams(hashQuery)

  return {
    tokenHash:
      searchParams.get('token_hash') ?? hashParams.get('token_hash'),
    isRecovery:
      (searchParams.get('type') ?? hashParams.get('type')) === 'recovery',
  }
}

function clearRecoveryParamsFromUrl() {
  if (typeof window === 'undefined') return

  const url = new URL(window.location.href)
  url.searchParams.delete('token_hash')
  url.searchParams.delete('type')

  const rawHash = url.hash.replace(/^#/, '')
  const [hashPath, hashQuery] = rawHash.split('?')

  if (hashQuery) {
    const params = new URLSearchParams(hashQuery)
    params.delete('token_hash')
    params.delete('type')
    const nextQuery = params.toString()
    url.hash = `#${hashPath}${nextQuery ? `?${nextQuery}` : ''}`
  }

  try {
    window.history.replaceState(null, '', url.toString())
  } catch {
    // A URL não precisa ser limpa para o fluxo continuar.
  }
}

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

function mapPasswordUpdateError(error) {
  const message = (error?.message ?? '').toLowerCase()
  const status = error?.status

  if (status === 429 || message.includes('too many')) {
    return {
      code: 'TOO_MANY_REQUESTS',
      message:
        'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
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

  if (message.includes('different from')) {
    return {
      code: 'SAME_PASSWORD',
      message: 'A nova senha deve ser diferente da senha atual.',
    }
  }

  if (message.includes('password')) {
    return {
      code: 'WEAK_PASSWORD',
      message:
        'A nova senha não atende aos requisitos. Use pelo menos 8 caracteres.',
    }
  }

  return {
    code: 'PASSWORD_UPDATE_ERROR',
    message:
      'Não foi possível atualizar a senha agora. Tente novamente em instantes.',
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

function getSignupRedirectUrl() {
  if (typeof window === 'undefined') return undefined

  return `${window.location.origin}${window.location.pathname}#/onboarding`
}

function mapSignupError(error) {
  const message = (error?.message ?? '').toLowerCase()
  const status = error?.status

  if (
    error?.code === 'user_already_exists' ||
    error?.code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('email address')
  ) {
    return {
      code: 'EMAIL_EXISTS',
      message:
        'Este e-mail já está cadastrado. Entre no painel para continuar.',
    }
  }

  if (message.includes('invalid email') || message.includes('email invalid')) {
    return {
      code: 'INVALID_EMAIL',
      message: 'Informe um e-mail válido para criar sua conta.',
    }
  }

  if (message.includes('password')) {
    return {
      code: 'WEAK_PASSWORD',
      message:
        'A senha não atende aos requisitos. Use pelo menos 8 caracteres.',
    }
  }

  if (
    status === 429 ||
    message.includes('too many') ||
    message.includes('rate limit')
  ) {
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
    code: 'SIGNUP_ERROR',
    message:
      'Não foi possível criar sua conta agora. Tente novamente em instantes.',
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

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [demoUser, setDemoUser] = useState(getDemoUser)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [accessNotice, setAccessNotice] = useState(null)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [recoveryError, setRecoveryError] = useState(null)
  const [ownerClinic, setOwnerClinic] = useState(() =>
    isSupabaseConfigured ? null : getDemoUser() ? getDemoClinic() : null,
  )
  const [isClinicLoading, setIsClinicLoading] = useState(false)
  const [clinicError, setClinicError] = useState(null)
  const clinicRequestRef = useRef(0)

  const resetOwnerClinic = useCallback(() => {
    clinicRequestRef.current += 1
    setOwnerClinic(null)
    setClinicError(null)
    setIsClinicLoading(false)
  }, [])

  const loadOwnerClinic = useCallback(async () => {
    if (!supabase) {
      const data = getDemoUser() ? getDemoClinic() : null
      setOwnerClinic(data)
      setIsClinicLoading(false)
      setClinicError(null)
      return { data, error: null }
    }

    const requestId = ++clinicRequestRef.current
    setIsClinicLoading(true)
    setClinicError(null)

    const { data, error } = await getOwnerClinic()

    if (requestId !== clinicRequestRef.current) {
      return { data: null, error: null }
    }

    if (error) {
      setOwnerClinic(null)
      setClinicError(error)
    } else {
      setOwnerClinic(data ?? null)
      setClinicError(null)
    }

    setIsClinicLoading(false)
    return { data: error ? null : (data ?? null), error: error ?? null }
  }, [])

  useEffect(() => {
    if (!supabase) return undefined

    let cancelled = false
    const recoveryParams = readRecoveryParams()

    if (recoveryParams.tokenHash || recoveryParams.isRecovery) {
      persistRecoverySession(true)
    }

    function acceptRecovery(nextSession) {
      if (cancelled) return

      if (!nextSession?.user) {
        persistRecoverySession(false)
        setSession(null)
        setIsPasswordRecovery(false)
        setRecoveryError({
          code: 'INVALID_RECOVERY_LINK',
          message:
            'Link de recuperação inválido ou expirado. Solicite um novo link.',
        })
        return
      }

      setSession(nextSession)
      setIsPasswordRecovery(true)
      setRecoveryError(null)
      persistRecoverySession(true)
      clearRecoveryParamsFromUrl()
    }

    function failRecovery() {
      persistRecoverySession(false)
      setSession(null)
      setIsPasswordRecovery(false)
      setRecoveryError({
        code: 'INVALID_RECOVERY_LINK',
        message:
          'Link de recuperação inválido ou expirado. Solicite um novo link.',
      })
      clearRecoveryParamsFromUrl()
    }

    function applySession(nextSession) {
      if (cancelled) return

      const nextUser = nextSession?.user ?? null
      setSession(nextSession)

      if (nextUser) {
        setAccessNotice(null)
        loadOwnerClinic()
      } else {
        resetOwnerClinic()
      }
    }

    const { data } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (cancelled) return

        if (event === 'PASSWORD_RECOVERY') {
          acceptRecovery(nextSession)
          setIsLoading(false)
          return
        }

        if (hasRecoverySession() && nextSession?.user) {
          acceptRecovery(nextSession)
          setIsLoading(false)
          return
        }

        applySession(nextSession ?? null)
        setIsLoading(false)
      },
    )

    if (recoveryParams.tokenHash) {
      supabase.auth
        .verifyOtp({
          type: 'recovery',
          token_hash: recoveryParams.tokenHash,
        })
        .then(({ data: verifyData, error }) => {
          if (cancelled) return

          if (error) {
            failRecovery()
            setIsLoading(false)
            return
          }

          acceptRecovery(verifyData?.session ?? null)
          setIsLoading(false)
        })
        .catch(() => {
          if (cancelled) return
          failRecovery()
          setIsLoading(false)
        })
    } else {
      supabase.auth
        .getSession()
        .then(({ data: sessionData }) => {
          if (cancelled) return

          const nextSession = sessionData.session ?? null

          if (nextSession && hasRecoverySession()) {
            acceptRecovery(nextSession)
          } else {
            applySession(nextSession)
          }

          setIsLoading(false)
        })
        .catch(() => {
          if (cancelled) return
          setSession(null)
          setIsLoading(false)
        })
    }

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [loadOwnerClinic, resetOwnerClinic])

  const user = demoUser ?? session?.user ?? null
  const role = user?.app_metadata?.role ?? null
  const authenticated = Boolean(demoUser) || isAuthenticated(session)
  const ownerOrStaff = Boolean(ownerClinic)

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

      persistRecoverySession(false)
      setIsPasswordRecovery(false)
      setRecoveryError(null)
      setSession(data.session ?? null)
      setAccessNotice(null)
      loadOwnerClinic()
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

  async function signUp(fullName, email, password) {
    setAccessNotice(null)

    if (!supabase) {
      return {
        error: {
          code: 'DEMO_MODE',
          message:
            'O cadastro de salões está disponível apenas com o Supabase configurado.',
        },
      }
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: getSignupRedirectUrl(),
        },
      })

      if (error) {
        return { error: mapSignupError(error) }
      }

      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          error: {
            code: 'EMAIL_EXISTS',
            message:
              'Este e-mail já está cadastrado. Entre no painel para continuar.',
          },
        }
      }

      if (!data?.session) {
        return {
          error: null,
          requiresEmailConfirmation: true,
          user: data?.user ?? null,
        }
      }

      persistRecoverySession(false)
      setIsPasswordRecovery(false)
      setRecoveryError(null)
      setSession(data.session)
      setAccessNotice(null)
      loadOwnerClinic()

      return {
        error: null,
        requiresEmailConfirmation: false,
        user: data.user ?? null,
      }
    } catch {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível criar sua conta. Verifique sua conexão e tente novamente.',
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

  async function completePasswordReset(password) {
    if (!supabase || !isPasswordRecovery) {
      return {
        error: {
          code: 'RECOVERY_NOT_READY',
          message:
            'Não há uma recuperação de senha ativa. Solicite um novo link.',
        },
      }
    }

    if (typeof password !== 'string' || password.length < 8) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'A nova senha deve ter pelo menos 8 caracteres.',
        },
      }
    }

    try {
      const { error } = await supabase.auth.updateUser({ password })

      if (error) {
        return { error: mapPasswordUpdateError(error) }
      }

      persistRecoverySession(false)
      setIsPasswordRecovery(false)
      setRecoveryError(null)
      setSession(null)
      setAccessNotice(null)
      resetOwnerClinic()
      await discardLocalSupabaseSession()

      return { error: null }
    } catch {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível atualizar a senha. Verifique sua conexão e tente novamente.',
        },
      }
    }
  }

  async function cancelPasswordRecovery() {
    persistRecoverySession(false)
    setIsPasswordRecovery(false)
    setRecoveryError(null)
    setSession(null)
    setAccessNotice(null)
    resetOwnerClinic()
    await discardLocalSupabaseSession()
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
    setAccessNotice(null)
    clinicRequestRef.current += 1
    setOwnerClinic(getDemoClinic())
    setClinicError(null)
    setIsClinicLoading(false)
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

    persistRecoverySession(false)
    setSession(null)
    setDemoUser(null)
    setAccessNotice(null)
    setIsPasswordRecovery(false)
    setRecoveryError(null)
    persistDemoUser(false)
    resetOwnerClinic()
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
        ownerClinic,
        isClinicLoading,
        clinicError,
        refreshClinic: loadOwnerClinic,
        signUp,
        isPasswordRecovery,
        recoveryError,
        accessNotice,
        clearAccessNotice: () => setAccessNotice(null),
        signIn,
        requestPasswordReset,
        completePasswordReset,
        cancelPasswordRecovery,
        signInDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
