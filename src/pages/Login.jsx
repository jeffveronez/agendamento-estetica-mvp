import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import Logo from '../components/Logo'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../context/authContext'
import { useAuth } from '../hooks/useAuth'
import {
  clinicContent,
  getClinicExampleEmail,
  getClinicWordmark,
} from '../lib/clinicContent'

const currentYear = new Date().getFullYear()
const clinicWordmark = getClinicWordmark()
const clinicExampleEmail = getClinicExampleEmail()
const loginAccessText = `Acesso exclusivo da equipe ${clinicWordmark} para acompanhar a agenda e os atendimentos do dia.`

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none'

export function AuthAside() {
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
          {clinicWordmark}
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

function NewPasswordPanel({ onComplete, onCancel }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    if (password.length < 8) {
      setError({
        message: 'A nova senha deve ter pelo menos 8 caracteres.',
      })
      return
    }

    if (password !== confirmation) {
      setError({ message: 'As senhas informadas não coincidem.' })
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const result = await onComplete(password)
      if (result?.error) setError(result.error)
    } catch {
      setError({
        message:
          'Não foi possível atualizar a senha agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCancel() {
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)

    try {
      await onCancel()
    } catch {
      setError({
        message: 'Não foi possível sair da recuperação agora.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
        Recuperação de acesso
      </p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
        Defina uma nova senha.
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        Escolha uma senha nova para voltar a acessar o painel da clínica.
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
            htmlFor="new-password"
            className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
          >
            Nova senha
          </label>
          <div className="relative mt-2">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (error) setError(null)
              }}
              disabled={isSubmitting}
              placeholder="Mínimo de 8 caracteres"
              className={`${inputClasses} pr-12 pl-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Ocultar nova senha' : 'Mostrar nova senha'}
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
            htmlFor="confirm-password"
            className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
          >
            Confirme a nova senha
          </label>
          <div className="relative mt-2">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="confirm-password"
              type={showConfirmation ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => {
                setConfirmation(event.target.value)
                if (error) setError(null)
              }}
              disabled={isSubmitting}
              placeholder="Repita a nova senha"
              className={`${inputClasses} pr-12 pl-11`}
            />
            <button
              type="button"
              onClick={() =>
                setShowConfirmation((visible) => !visible)
              }
              aria-label={
                showConfirmation
                  ? 'Ocultar confirmação de senha'
                  : 'Mostrar confirmação de senha'
              }
              disabled={isSubmitting}
              className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink disabled:opacity-50"
            >
              {showConfirmation ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p className="text-[0.7rem] leading-relaxed text-muted">
          Use pelo menos 8 caracteres. A senha é enviada diretamente ao
          Supabase Auth.
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <Lock className="size-4" aria-hidden="true" />
          )}
          {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>

      <button
        type="button"
        onClick={handleCancel}
        disabled={isSubmitting}
        className="mt-5 inline-flex w-full items-center justify-center rounded-full border border-sand bg-white px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream disabled:opacity-50"
      >
        Sair da recuperação
      </button>
    </div>
  )
}

function PasswordResetSuccess({ onBack }) {
  return (
    <div role="status">
      <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
        Senha atualizada
      </p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
        Tudo certo.
      </h1>
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-soft bg-emerald-soft/40 p-4 text-sm text-emerald-deep">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          Sua nova senha foi salva. Entre novamente no painel usando a senha
          atualizada.
        </p>
      </div>
      <button
        type="button"
        onClick={onBack}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
      >
        <LogIn className="size-4" aria-hidden="true" />
        Ir para o login
      </button>
    </div>
  )
}

function PasswordResetPanel({
  isDemoMode,
  email,
  sent,
  error,
  isSubmitting,
  onEmailChange,
  onSubmit,
  onBack,
}) {
  return (
    <div>
      <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
        Recuperação de acesso
      </p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
        Vamos recuperar seu acesso.
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        Informe o e-mail cadastrado para receber um link de redefinição de
        senha.
      </p>

      {isDemoMode ? (
        <div className="mt-6 rounded-2xl border border-gold/40 bg-gold-soft/30 p-4 text-sm leading-relaxed text-emerald-deep">
          A recuperação por e-mail está disponível quando o Supabase está
          configurado. No modo demonstração, volte e use as credenciais de teste
          para acessar o painel.
        </div>
      ) : sent ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-soft bg-emerald-soft/40 p-4 text-sm text-emerald-deep"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">Solicitação registrada.</p>
            <p className="mt-1 leading-relaxed">
              Se existir uma conta com esse e-mail, enviaremos um link para
              redefinir a senha. Verifique a caixa de entrada e o spam.
            </p>
          </div>
        </div>
      ) : (
        <>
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

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="reset-email"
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
                  id="reset-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => onEmailChange(event.target.value)}
                  disabled={isSubmitting}
                  placeholder={clinicExampleEmail}
                  className={`${inputClasses} pl-11`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Mail className="size-4" aria-hidden="true" />
              )}
              {isSubmitting ? 'Enviando...' : 'Enviar link de recuperação'}
            </button>
          </form>
        </>
      )}

      <button
        type="button"
        onClick={onBack}
        disabled={isSubmitting}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-white px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream disabled:opacity-50"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar para o login
      </button>
    </div>
  )
}

export default function Login() {
  const {
    isDemoMode,
    signIn,
    requestPasswordReset,
    completePasswordReset,
    cancelPasswordRecovery,
    isPasswordRecovery,
    recoveryError,
    signInDemo,
    accessNotice,
    clearAccessNotice,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [testFilled, setTestFilled] = useState(false)
  const [isResetMode, setIsResetMode] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [resetError, setResetError] = useState(null)
  const [isResetSubmitting, setIsResetSubmitting] = useState(false)
  const [passwordResetDone, setPasswordResetDone] = useState(false)

  const configuredTestEmail = (
    import.meta.env.VITE_TEST_OWNER_EMAIL ?? ''
  ).trim()
  const configuredTestPassword = import.meta.env.VITE_TEST_OWNER_PASSWORD ?? ''
  const testEmail = isDemoMode ? DEMO_EMAIL : configuredTestEmail
  const testPassword = isDemoMode ? DEMO_PASSWORD : configuredTestPassword
  const hasTestCredentials = Boolean(testEmail && testPassword)
  const alertMessage = error?.message || recoveryError?.message || accessNotice

  function clearAlerts() {
    setError(null)
    if (accessNotice) clearAccessNotice()
  }

  function fillTestCredentials() {
    if (!hasTestCredentials) return

    setEmail(testEmail)
    setPassword(testPassword)
    setShowPassword(false)
    setTestFilled(true)
    clearAlerts()
  }

  function openReset() {
    setResetEmail(email)
    setResetError(null)
    setResetSent(false)
    setIsResetMode(true)
    setError(null)
    if (accessNotice) clearAccessNotice()
  }

  function closeReset() {
    if (isResetSubmitting) return

    setIsResetMode(false)
    setResetError(null)
    setResetSent(false)
  }

  async function handleResetSubmit(event) {
    event.preventDefault()

    if (isResetSubmitting) return

    const trimmedEmail = resetEmail.trim()

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setResetError({ message: 'Informe um e-mail válido.' })
      return
    }

    setIsResetSubmitting(true)
    setResetError(null)

    try {
      const { error: resetAuthError } = await requestPasswordReset(
        trimmedEmail,
      )

      if (resetAuthError) {
        setResetError(resetAuthError)
        return
      }

      setResetSent(true)
    } catch {
      setResetError({
        message:
          'Não foi possível solicitar a recuperação agora. Tente novamente em instantes.',
      })
    } finally {
      setIsResetSubmitting(false)
    }
  }

  async function handleCompletePasswordReset(newPassword) {
    const { error: resetAuthError } = await completePasswordReset(newPassword)

    if (resetAuthError) return { error: resetAuthError }

    setPasswordResetDone(true)
    return { error: null }
  }

  async function handleCancelPasswordRecovery() {
    await cancelPasswordRecovery()
    setPasswordResetDone(false)
    setIsResetMode(false)
    return { error: null }
  }

  async function goToDashboard() {
    window.location.hash = '#/painel'
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    const trimmedEmail = email.trim()

    if (!trimmedEmail || !password) {
      setError({ message: 'Informe seu e-mail e sua senha.' })
      return
    }

    if (!trimmedEmail.includes('@')) {
      setError({ message: 'Informe um e-mail válido.' })
      return
    }

    if (isDemoMode) {
      if (trimmedEmail !== testEmail || password !== testPassword) {
        setError({
          message:
            'Use as credenciais de teste exibidas acima ou o botão “Entrar em modo demonstração local”.',
        })
        return
      }
    }

    setIsSubmitting(true)
    setError(null)
    setTestFilled(false)

    try {
      const { error: authError } = isDemoMode
        ? await signInDemo()
        : await signIn(trimmedEmail, password)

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
    setTestFilled(false)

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
            {passwordResetDone ? (
              <PasswordResetSuccess
                onBack={() => setPasswordResetDone(false)}
              />
            ) : isPasswordRecovery ? (
              <NewPasswordPanel
                onComplete={handleCompletePasswordReset}
                onCancel={handleCancelPasswordRecovery}
              />
            ) : isResetMode ? (
              <PasswordResetPanel
                isDemoMode={isDemoMode}
                email={resetEmail}
                sent={resetSent}
                error={resetError}
                isSubmitting={isResetSubmitting}
                onEmailChange={(value) => {
                  setResetEmail(value)
                  if (resetError) setResetError(null)
                }}
                onSubmit={handleResetSubmit}
                onBack={closeReset}
              />
            ) : (
              <>
            <p className="text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
              Área da clínica
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-ink">
              Entre no seu painel.
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              {loginAccessText}
            </p>

            {alertMessage && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">{alertMessage}</p>
              </div>
            )}

            {hasTestCredentials ? (
              <section
                aria-labelledby="test-credentials-title"
                className="mt-8 rounded-2xl border border-gold/40 bg-gold-soft/30 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
                    <KeyRound className="size-3.5" aria-hidden="true" />
                    Acesso de teste
                  </span>
                  {isDemoMode && (
                    <span className="rounded-full border border-gold/40 bg-white/60 px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.08em] text-emerald-deep uppercase">
                      Demonstração local
                    </span>
                  )}
                </div>

                <h2
                  id="test-credentials-title"
                  className="mt-3 font-display text-2xl text-ink"
                >
                  Credenciais de teste
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-emerald-deep/80">
                  {isDemoMode
                    ? 'Use a conta de teste local para percorrer o mesmo fluxo de acesso do painel.'
                    : 'Use a conta de teste ativa neste ambiente para validar o login real.'}
                </p>

                <div className="mt-3 rounded-xl border border-sand bg-white/70 px-3.5 py-3">
                  <p className="text-[0.6rem] font-medium tracking-[0.14em] text-muted uppercase">
                    E-mail
                  </p>
                  <p className="mt-1 font-mono text-xs break-words text-ink sm:text-sm">
                    {testEmail}
                  </p>
                  <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
                    A senha de teste é preenchida automaticamente pelo botão
                    abaixo.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={fillTestCredentials}
                  disabled={isSubmitting}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <KeyRound className="size-3.5" aria-hidden="true" />
                  Preencher credenciais de teste
                </button>

                {testFilled && (
                  <p
                    role="status"
                    className="mt-3 rounded-xl border border-emerald-soft bg-emerald-soft/40 px-3 py-2 text-[0.7rem] leading-relaxed text-emerald-deep"
                  >
                    Credenciais preenchidas. Clique em “Entrar no painel”.
                  </p>
                )}

                {isDemoMode && (
                  <div className="mt-4 border-t border-gold/30 pt-4">
                    <p className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase">
                      Apresentação rápida
                    </p>
                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      disabled={isSubmitting}
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-white px-5 py-2.5 text-xs font-medium text-emerald-deep transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <LoaderCircle
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LogIn className="size-3.5" aria-hidden="true" />
                      )}
                      Entrar em modo demonstração local
                    </button>
                  </div>
                )}
              </section>
            ) : (
              !isDemoMode && (
                <div className="mt-8 rounded-2xl border border-gold/40 bg-gold-soft/30 p-4 text-xs leading-relaxed text-emerald-deep">
                  As credenciais de teste não estão configuradas neste
                  ambiente. Use uma conta owner/staff autorizada.
                </div>
              )
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 space-y-5"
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
                      setTestFilled(false)
                      clearAlerts()
                    }}
                    placeholder={clinicExampleEmail}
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
                      setTestFilled(false)
                      clearAlerts()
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

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={openReset}
                  disabled={isSubmitting}
                  className="text-xs font-medium text-emerald-deep underline-offset-4 transition-colors hover:text-emerald-mid hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Esqueci minha senha
                </button>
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

            <p className="mt-6 text-center text-xs leading-relaxed text-muted">
              Ainda não tem conta?{' '}
              <a
                href="#/cadastro"
                className="font-medium text-emerald-deep underline-offset-4 transition-colors hover:text-emerald-mid hover:underline"
              >
                Cadastre seu salão
              </a>
            </p>

            {isDemoMode && (
              <p className="mt-4 text-[0.7rem] leading-relaxed text-muted">
                Neste ambiente, as credenciais de teste acima entram no modo
                local; nenhum dado é enviado ao Supabase.
              </p>
            )}

            <p className="mt-6 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted">
              <ShieldCheck
                className="mt-0.5 size-3.5 shrink-0 text-emerald-deep"
                aria-hidden="true"
              />
              Acesso exclusivo da equipe autorizada. Suas credenciais não são
              armazenadas por este app.
            </p>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-sand/80 bg-ivory">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear}{` ${clinicContent.name} · Área da clínica`}</p>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" aria-hidden="true" />
            Sessão protegida
          </span>
        </div>
      </footer>
    </div>
  )
}
