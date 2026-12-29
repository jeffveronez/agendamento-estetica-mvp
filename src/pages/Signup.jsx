import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import Logo from '../components/Logo'
import { AuthAside } from './Login'
import { useAuth } from '../hooks/useAuth'
import { clinicContent } from '../lib/clinicContent'

const currentYear = new Date().getFullYear()
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none'

export default function Signup() {
  const { signUp, isDemoMode } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requiresConfirmation, setRequiresConfirmation] = useState(false)

  function clearError() {
    if (error) setError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setError({ message: 'Informe seu nome completo (entre 2 e 120 caracteres).' })
      return
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError({ message: 'Informe um e-mail válido.' })
      return
    }

    if (password.length < 8) {
      setError({ message: 'A senha deve ter pelo menos 8 caracteres.' })
      return
    }

    if (password !== confirmation) {
      setError({ message: 'As senhas informadas não coincidem.' })
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const result = await signUp(trimmedName, trimmedEmail, password)

      if (result.error) {
        setError(result.error)
        return
      }

      if (result.requiresEmailConfirmation) {
        setRequiresConfirmation(true)
        return
      }

      window.location.hash = '#/onboarding'
    } catch {
      setError({
        message:
          'Não foi possível criar sua conta agora. Tente novamente em instantes.',
      })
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
            {isDemoMode ? (
              <div>
                <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                  Cadastro de salão
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
                  Crie sua página própria.
                </h1>
                <div className="mt-6 rounded-2xl border border-gold/40 bg-gold-soft/30 p-4 text-sm leading-relaxed text-emerald-deep">
                  O cadastro de novos salões está disponível com o Supabase
                  configurado. Neste ambiente de demonstração, entre com uma das
                  contas de teste.
                </div>
                <a
                  href="#/login"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
                >
                  Ir para o login
                </a>
              </div>
            ) : requiresConfirmation ? (
              <div>
                <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-emerald-soft bg-emerald-soft/60 text-emerald-deep">
                  <CheckCircle2
                    className="size-8"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <p className="mt-6 text-center text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                  Confirme seu e-mail
                </p>
                <h1 className="mt-3 text-center font-display text-4xl leading-tight text-ink">
                  Falta só um passo.
                </h1>
                <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-relaxed text-muted">
                  Enviamos um link de confirmação para{' '}
                  <span className="font-medium break-words text-ink">
                    {email.trim()}
                  </span>
                  . Depois de confirmar, entre na sua conta para abrir o
                  onboarding e criar sua página.
                </p>
                <div className="mt-6 rounded-2xl border border-sand bg-cream/60 p-4 text-xs leading-relaxed text-muted">
                  Não encontrou? Verifique spam ou lixo eletrônico. O link
                  também pode ser reenviado ao tentar entrar com sua senha.
                </div>
                <a
                  href="#/login"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
                >
                  Voltar para o login
                </a>
              </div>
            ) : (
              <div>
                <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                  Comece agora
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
                  Crie sua página própria.
                </h1>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                  Crie sua conta e, nos próximos passos, monte o catálogo e o
                  link público do seu salão. O período de teste é de 14 dias,
                  sem cartão.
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

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      Seu nome
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(event) => {
                        setFullName(event.target.value)
                        clearError()
                      }}
                      placeholder="Como devemos chamar você?"
                      disabled={isSubmitting}
                      required
                      className={`mt-2 ${inputClasses}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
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
                        id="signup-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          clearError()
                        }}
                        placeholder="voce@seusalao.com"
                        disabled={isSubmitting}
                        required
                        className={`${inputClasses} pl-11`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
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
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          clearError()
                        }}
                        placeholder="Mínimo de 8 caracteres"
                        disabled={isSubmitting}
                        required
                        className={`${inputClasses} pr-12 pl-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={
                          showPassword ? 'Ocultar senhas' : 'Mostrar senhas'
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

                  <div>
                    <label
                      htmlFor="signup-confirmation"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      Confirme sua senha
                    </label>
                    <input
                      id="signup-confirmation"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmation}
                      onChange={(event) => {
                        setConfirmation(event.target.value)
                        clearError()
                      }}
                      placeholder="Repita a senha"
                      disabled={isSubmitting}
                      required
                      className={`mt-2 ${inputClasses}`}
                    />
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
                      <UserPlus className="size-4" aria-hidden="true" />
                    )}
                    {isSubmitting ? 'Criando conta...' : 'Criar minha conta'}
                  </button>
                </form>

                <p className="mt-6 text-center text-xs leading-relaxed text-muted">
                  Já tem uma conta?{' '}
                  <a
                    href="#/login"
                    className="font-medium text-emerald-deep underline-offset-4 hover:text-emerald-mid hover:underline"
                  >
                    Entrar no painel
                  </a>
                </p>

                <p className="mt-6 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted">
                  <ShieldCheck
                    className="mt-0.5 size-3.5 shrink-0 text-emerald-deep"
                    aria-hidden="true"
                  />
                  Sua senha é enviada diretamente ao Supabase Auth e não é
                  armazenada por este app.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-sand/80 bg-ivory">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear}{` ${clinicContent.name} · Cadastro de salão`}</p>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" aria-hidden="true" />
            Sessão protegida
          </span>
        </div>
      </footer>
    </div>
  )
}
