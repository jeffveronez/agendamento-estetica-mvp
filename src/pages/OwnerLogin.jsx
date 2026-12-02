import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../hooks/useAuth'

const currentYear = new Date().getFullYear()

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none'

function AuthAside() {
  return (
    <aside className="relative hidden overflow-hidden bg-emerald-deep p-10 text-ivory lg:flex lg:flex-col lg:justify-between">
      <div
        className="absolute -top-24 -right-20 size-72 rounded-full border border-white/10"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-28 -left-20 size-72 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <span className="inline-flex items-center gap-2 text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Lumière
        </span>
      </div>

      <div className="relative my-12">
        <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
          Acesso da clínica
        </p>
        <blockquote className="mt-4 font-display text-4xl leading-[1.08] text-balance">
          “Sua agenda, no seu tempo.”
        </blockquote>
        <p className="mt-5 max-w-xs text-sm leading-relaxed text-emerald-soft/80">
          Confirme atendimentos, acompanhe o dia e cuide da sua clínica com a
          mesma atenção que dedica às suas clientes.
        </p>
      </div>

      <ul className="relative space-y-3 border-t border-white/15 pt-6 text-xs text-emerald-soft/80">
        <li className="flex items-center gap-2.5">
          <ShieldCheck className="size-4 text-gold" aria-hidden="true" />
          Acesso protegido por RLS
        </li>
        <li className="flex items-center gap-2.5">
          <CalendarDays className="size-4 text-gold" aria-hidden="true" />
          Agenda, status e receita em um só lugar
        </li>
      </ul>
    </aside>
  )
}

export default function OwnerLogin() {
  const {
    isAuthenticated,
    isStaff,
    isDemoMode,
    signIn,
    signInDemo,
    signOut,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isAccessDenied = isAuthenticated && !isStaff

  async function goToDashboard() {
    window.location.hash = '#/painel'
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    if (isDemoMode) {
      setError({
        message:
          'Este ambiente está em demonstração. Use o acesso de um clique acima para entrar.',
      })
      return
    }

    const trimmedEmail = email.trim()

    if (!trimmedEmail || !password) {
      setError({ message: 'Informe seu e-mail e sua senha.' })
      return
    }

    if (!trimmedEmail.includes('@')) {
      setError({ message: 'Informe um e-mail válido.' })
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const { error: authError } = await signIn(trimmedEmail, password)

      if (authError) {
        setError(authError)
        return
      }

      await goToDashboard()
    } catch {
      setError({
        message: 'Não foi possível entrar agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDemoLogin() {
    if (isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const { error: authError } = await signInDemo()

      if (authError) {
        setError(authError)
        return
      }

      await goToDashboard()
    } catch {
      setError({
        message:
          'Não foi possível iniciar a demonstração. Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeniedSignOut() {
    if (isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const { error: authError } = await signOut()

      if (authError) {
        setError(authError)
      }
    } catch {
      setError({ message: 'Não foi possível sair desta conta agora.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="border-b border-sand/70 bg-cream/90 backdrop-blur-md">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Logo compact />
          <a
            href="#inicio"
            aria-label="Voltar ao site"
            className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream sm:size-auto sm:px-3.5 sm:py-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Voltar ao site</span>
          </a>
        </div>
      </header>

      <main className="container-page flex flex-1 items-center justify-center py-10 sm:py-16">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-sand/80 bg-ivory shadow-[0_30px_80px_-60px_rgba(15,76,66,0.55)] lg:grid-cols-[0.95fr_1.05fr]">
          <AuthAside />

          <div className="p-6 sm:p-10">
            {isAccessDenied ? (
              <div>
                <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-700">
                  <AlertCircle className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-6 text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                  Acesso restrito
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
                  Esta conta não acessa o painel.
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  O acesso à agenda é exclusivo para contas com perfil{' '}
                  <span className="font-medium text-ink">owner</span> ou{' '}
                  <span className="font-medium text-ink">staff</span>. Saia e
                  entre com uma conta autorizada.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
                  >
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{error.message}</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleDeniedSignOut}
                  disabled={isSubmitting}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut className="size-4" aria-hidden="true" />
                  )}
                  Sair desta conta
                </button>

                <a
                  href="#inicio"
                  className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-sand bg-white px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream"
                >
                  Voltar ao site
                </a>
              </div>
            ) : (
              <>
                <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                  Área da clínica
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
                  Entre no seu painel.
                </h1>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                  Acesso exclusivo da equipe Lumière para acompanhar a agenda e
                  os atendimentos do dia.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
                  >
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{error.message}</p>
                  </div>
                )}

                {isDemoMode && (
                  <div className="mt-8 rounded-2xl border border-gold/40 bg-gold-soft/30 p-5">
                    <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      Modo demonstração
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-emerald-deep/90">
                      O Supabase não está configurado neste ambiente. Entre com
                      um clique para testar a agenda, os indicadores e a gestão
                      de status sem depender do banco.
                    </p>
                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      disabled={isSubmitting}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LogIn className="size-4" aria-hidden="true" />
                      )}
                      Entrar no modo demonstração
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className={`${isDemoMode ? 'mt-6' : 'mt-8'} space-y-5`}
                >
                  <div>
                    <label
                      htmlFor="owner-email"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      E-mail
                    </label>
                    <div className="relative mt-2">
                      <Mail
                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="owner-email"
                        type="email"
                        inputMode="email"
                        autoComplete="username"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          if (error) setError(null)
                        }}
                        placeholder="voce@lumiere.com"
                        disabled={isSubmitting}
                        className={`${inputClasses} pl-11`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="owner-password"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      Senha
                    </label>
                    <div className="relative mt-2">
                      <Lock
                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="owner-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          if (error) setError(null)
                        }}
                        placeholder="Sua senha"
                        disabled={isSubmitting}
                        className={`${inputClasses} pr-12 pl-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={
                          showPassword ? 'Ocultar senha' : 'Mostrar senha'
                        }
                        disabled={isSubmitting}
                        className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink disabled:opacity-50"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogIn className="size-4" aria-hidden="true" />
                    )}
                    {isSubmitting ? 'Entrando...' : 'Entrar no painel'}
                  </button>
                </form>

                {isDemoMode && (
                  <p className="mt-4 text-[0.7rem] leading-relaxed text-muted">
                    O login por e-mail e senha fica disponível quando o Supabase
                    está configurado.
                  </p>
                )}

                <p className="mt-6 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted">
                  <ShieldCheck
                    className="mt-0.5 size-3.5 shrink-0 text-emerald-deep"
                    aria-hidden="true"
                  />
                  Acesso exclusivo da equipe autorizada. Suas credenciais não
                  são armazenadas por este app.
                </p>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-sand/80 bg-ivory">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} Lumière Estética · Área da clínica</p>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" aria-hidden="true" />
            Sessão protegida
          </span>
        </div>
      </footer>
    </div>
  )
}
