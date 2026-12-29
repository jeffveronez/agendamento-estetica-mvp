import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  ExternalLink,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Scissors,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react'
import ClinicLogoUpload from '../components/ClinicLogoUpload'
import Logo from '../components/Logo'
import { useAuth } from '../hooks/useAuth'
import {
  checkClinicSlugAvailable,
  completeOnboarding,
  removeClinicLogoFile,
  setClinicLogo,
  uploadClinicLogo,
} from '../lib/appointments'
import {
  getClinicWordmark,
} from '../lib/clinicContent'
import {
  getClinicLogoStoragePath,
  getClinicLogoStoragePathFromUrl,
  optimizeLogoFile,
} from '../lib/clinicLogo'
import {
  clearOnboardingDraft,
  getClinicSlugError,
  loadOnboardingDraft,
  saveOnboardingDraft,
  slugifyClinicName,
} from '../lib/onboarding'
import { formatPhone, getPhoneError } from '../lib/phone'

const STEPS = [
  { number: 1, label: 'Seu salão' },
  { number: 2, label: 'Contato e logo' },
  { number: 3, label: 'Catálogo' },
]

const inputClasses =
  'mt-2 w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none disabled:cursor-not-allowed disabled:bg-cream disabled:text-muted'

function getPublicPath(slug) {
  return `#/s/${slug}`
}

function getAbsolutePublicUrl(slug) {
  if (typeof window === 'undefined') return getPublicPath(slug)
  return `${window.location.origin}${window.location.pathname}${getPublicPath(slug)}`
}

function getServicesError(services) {
  const selected = services.filter((service) => service.selected)

  for (const service of selected) {
    const label = service.name.trim() || 'serviço sem nome'
    const name = service.name.trim()

    if (name.length < 2 || name.length > 120) {
      return `Revise “${label}”: informe um nome entre 2 e 120 caracteres.`
    }

    const duration = Number(service.durationMinutes)
    if (
      !Number.isInteger(duration) ||
      duration < 15 ||
      duration > 480 ||
      duration % 5 !== 0
    ) {
      return `Revise “${label}”: a duração deve ser um múltiplo de 5 entre 15 e 480 minutos.`
    }

    const price = Number(String(service.price).replace(',', '.'))
    if (!Number.isFinite(price) || price <= 0) {
      return `Revise “${label}”: informe um preço maior que zero.`
    }
  }

  return ''
}

function StepProgress({ step }) {
  return (
    <ol className="mt-8 grid gap-2 sm:grid-cols-3" aria-label="Etapas do cadastro">
      {STEPS.map((item) => {
        const isCurrent = item.number === step
        const isDone = item.number < step

        return (
          <li
            key={item.number}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
              isCurrent
                ? 'border-emerald-mid/30 bg-emerald-soft/40 text-emerald-deep'
                : isDone
                  ? 'border-sand/80 bg-white/60 text-ink'
                  : 'border-sand/60 bg-white/40 text-muted'
            }`}
          >
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-[0.65rem] font-medium ${
                isCurrent
                  ? 'border-emerald-deep bg-emerald-deep text-ivory'
                  : isDone
                    ? 'border-emerald-soft bg-emerald-soft text-emerald-deep'
                    : 'border-sand bg-cream text-muted'
              }`}
            >
              {isDone ? <Check className="size-3.5" aria-hidden="true" /> : item.number}
            </span>
            <span className="text-xs font-medium">{item.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function Onboarding() {
  const { user, refreshClinic, signOut } = useAuth()
  const [form, setForm] = useState(() => loadOnboardingDraft(user?.id))
  const [error, setError] = useState(null)
  const [slugError, setSlugError] = useState('')
  const [slugStatus, setSlugStatus] = useState('idle')
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('')
  const [logoError, setLogoError] = useState('')
  const [logoWarning, setLogoWarning] = useState('')
  const [isLogoProcessing, setIsLogoProcessing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [completedClinic, setCompletedClinic] = useState(null)
  const [copyStatus, setCopyStatus] = useState('')
  const [entryError, setEntryError] = useState(null)
  const [isEntering, setIsEntering] = useState(false)
  const slugCheckSequence = useRef(0)
  const headingRef = useRef(null)

  const ownerName =
    String(user?.user_metadata?.full_name ?? '').trim() ||
    String(user?.email ?? '').split('@')[0] ||
    'Dona do salão'

  useEffect(() => {
    if (!completedClinic) {
      saveOnboardingDraft(user?.id, form)
    }
  }, [completedClinic, form, user?.id])

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [form.step, completedClinic])

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl)
    }
  }, [logoPreviewUrl])

  function clearFeedback() {
    if (error) setError(null)
  }

  function updateForm(patch) {
    setForm((current) => ({ ...current, ...patch }))
  }

  function handleSalonName(value) {
    clearFeedback()
    setSlugError('')
    setSlugStatus('idle')
    slugCheckSequence.current += 1
    setForm((current) => ({
      ...current,
      salonName: value,
      slug: current.slugTouched ? current.slug : slugifyClinicName(value),
    }))
  }

  function handleSlugChange(value) {
    clearFeedback()
    setSlugError('')
    setSlugStatus('idle')
    slugCheckSequence.current += 1
    updateForm({ slug: value.toLowerCase(), slugTouched: true })
  }

  async function verifySlug() {
    const localError = getClinicSlugError(form.slug)

    if (localError) {
      setSlugStatus('invalid')
      setSlugError(localError)
      return false
    }

    const sequence = ++slugCheckSequence.current
    setSlugStatus('checking')
    setSlugError('')

    const { data, error: availabilityError } = await checkClinicSlugAvailable(
      form.slug,
    )

    if (sequence !== slugCheckSequence.current) return false

    if (availabilityError) {
      setSlugStatus('error')
      setSlugError(availabilityError.message)
      return false
    }

    if (!data) {
      setSlugStatus('unavailable')
      setSlugError(
        'Este endereço já está em uso. Escolha outro slug para sua página.',
      )
      return false
    }

    setSlugStatus('available')
    return true
  }

  function handleSlugBlur() {
    if (form.slug.trim()) {
      verifySlug()
    }
  }

  async function handleLogoFile(file) {
    clearFeedback()
    setLogoError('')
    setLogoWarning('')
    setIsLogoProcessing(true)

    try {
      const { error: optimizeError, logo } = await optimizeLogoFile(file)

      if (optimizeError) {
        setLogoError(optimizeError)
        return
      }

      setLogoFile(logo)
      setLogoPreviewUrl(URL.createObjectURL(logo.blob))

      if (logo.isTiny) {
        setLogoWarning(
          'A imagem tem menos de 64 px em um dos lados. Você pode continuar, mas o logo pode ficar pouco nítido no cabeçalho.',
        )
      }
    } catch {
      setLogoError('Não foi possível preparar a imagem. Tente novamente.')
    } finally {
      setIsLogoProcessing(false)
    }
  }

  function handleRemoveLogo() {
    clearFeedback()
    setLogoFile(null)
    setLogoPreviewUrl('')
    setLogoError('')
    setLogoWarning('')
  }

  function updateService(key, patch) {
    clearFeedback()
    setForm((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.key === key ? { ...service, ...patch } : service,
      ),
    }))
  }

  function toggleService(key) {
    setForm((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.key === key
          ? { ...service, selected: !service.selected }
          : service,
      ),
    }))
  }

  function addCustomService() {
    if (form.services.length >= 50) {
      setError({ message: 'O catálogo inicial aceita até 50 serviços.' })
      return
    }

    const key =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `custom-${crypto.randomUUID()}`
        : `custom-${Date.now()}`

    clearFeedback()
    setForm((current) => ({
      ...current,
      services: [
        ...current.services,
        {
          key,
          name: '',
          durationMinutes: '60',
          price: '',
          selected: true,
          isCustom: true,
        },
      ],
    }))
  }

  function removeService(key) {
    setForm((current) => ({
      ...current,
      services: current.services.filter(
        (service) => service.key !== key || !service.isCustom,
      ),
    }))
  }

  async function goToStep(nextStep) {
    setError(null)
    updateForm({ step: nextStep })
  }

  async function handleNext(event) {
    event.preventDefault()

    if (isSubmitting || isLogoProcessing) return

    if (form.step === 1) {
      const salonName = form.salonName.trim()
      if (salonName.length < 2 || salonName.length > 120) {
        setError({
          message:
            'Informe o nome do salão/clínica (entre 2 e 120 caracteres).',
        })
        return
      }

      if (!(await verifySlug())) return
      await goToStep(2)
      return
    }

    if (form.step === 2) {
      const phoneError = getPhoneError(form.whatsapp)
      if (phoneError) {
        setError({ message: phoneError })
        return
      }

      await goToStep(3)
    }
  }

  async function finishOnboarding() {
    const servicesError = getServicesError(form.services)
    if (servicesError) {
      setError({ message: servicesError })
      return
    }

    if (isSubmitting || isLogoProcessing) return

    setError(null)
    setEntryError(null)
    setIsSubmitting(true)

    try {
      const { data, error: onboardingError } = await completeOnboarding({
        ownerName,
        salonName: form.salonName,
        slug: form.slug,
        whatsapp: form.whatsapp,
        instagram: form.instagram,
        location: form.location,
        address: form.address,
        logoUrl: '',
        services: form.services
          .filter((service) => service.selected)
          .map((service) => ({
            name: service.name.trim(),
            durationMinutes: Number(service.durationMinutes),
            price: Number(String(service.price).replace(',', '.')),
          })),
      })

      if (onboardingError) {
        if (
          onboardingError.code === 'SLUG_TAKEN' ||
          onboardingError.code === 'INVALID_SLUG'
        ) {
          setSlugStatus('unavailable')
          setSlugError(onboardingError.message)
          setError(onboardingError)
          updateForm({ step: 1 })
          return
        }

        if (
          onboardingError.code === 'INVALID_WHATSAPP' ||
          onboardingError.code === 'INVALID_LOGO_URL'
        ) {
          setError(onboardingError)
          updateForm({ step: 2 })
          return
        }

        if (onboardingError.code === 'INVALID_SERVICES') {
          setError(onboardingError)
          updateForm({ step: 3 })
          return
        }

        setError(onboardingError)
        return
      }

      if (!data) {
        setError({
          message:
            'O cadastro foi processado, mas a clínica não foi retornada. Tente novamente.',
        })
        return
      }

      let finalClinic = data

      if (logoFile) {
        const path = getClinicLogoStoragePath(
          data.id,
          logoFile.extension,
          false,
        )
        const { data: uploadData, error: uploadError } = await uploadClinicLogo({
          path,
          blob: logoFile.blob,
          upsert: true,
        })

        if (uploadError) {
          setError({
            message:
              'A clínica foi criada, mas não foi possível enviar a logo. Tente concluir novamente.',
          })
          return
        }

        const { data: logoUpdated, error: logoErrorSave } = await setClinicLogo(
          data.id,
          uploadData.publicUrl,
        )

        if (logoErrorSave) {
          await removeClinicLogoFile(uploadData.path)
          setError({
            message:
              'A clínica foi criada, mas não foi possível salvar a logo. Tente concluir novamente.',
          })
          return
        }

        finalClinic = logoUpdated ?? {
          ...data,
          logo_url: uploadData.publicUrl,
        }

        const previousLogoPath = getClinicLogoStoragePathFromUrl(
          data.logo_url,
        )
        if (previousLogoPath && previousLogoPath !== uploadData.path) {
          await removeClinicLogoFile(previousLogoPath)
        }
      }

      clearOnboardingDraft(user?.id)
      setCompletedClinic(finalClinic)
      setCopyStatus('')
    } catch {
      setError({
        message:
          'Não foi possível concluir o cadastro agora. Verifique sua conexão e tente novamente.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(event) {
    if (form.step < 3) {
      await handleNext(event)
      return
    }

    event.preventDefault()
    await finishOnboarding()
  }

  function handleBack() {
    if (form.step <= 1 || isSubmitting) return
    setError(null)
    updateForm({ step: form.step - 1 })
  }

  async function copyPublicLink() {
    if (!completedClinic) return
    const url = getAbsolutePublicUrl(completedClinic.slug)

    try {
      await navigator.clipboard.writeText(url)
      setCopyStatus('Link copiado para a área de transferência.')
    } catch {
      setCopyStatus('Não foi possível copiar. Selecione o link acima para copiar.')
    }
  }

  async function enterPanel() {
    if (isEntering) return

    setIsEntering(true)
    setEntryError(null)

    const { data, error: refreshError } = await refreshClinic()

    if (refreshError || !data) {
      setEntryError(
        'Sua página foi criada, mas não foi possível abrir o painel agora. Tente novamente.',
      )
      setIsEntering(false)
      return
    }

    window.location.hash = '#/painel'
  }

  if (completedClinic) {
    const publicUrl = getAbsolutePublicUrl(completedClinic.slug)
    const shareText = `Conheça ${completedClinic.name} e agende seu horário: ${publicUrl}`

    return (
      <div className="min-h-screen bg-cream">
        <header className="border-b border-sand/70 bg-cream/90 backdrop-blur-md">
          <div className="container-page flex h-20 items-center justify-between gap-4">
            <Logo compact />
          </div>
        </header>

        <main className="container-page py-10 sm:py-16">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-sand/80 bg-ivory p-6 shadow-[0_30px_80px_-60px_rgba(15,76,66,0.5)] sm:p-10">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-emerald-soft bg-emerald-soft/60 text-emerald-deep">
              <CheckCircle2
                className="size-8"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
            <p className="mt-6 text-center text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
              Página publicada
            </p>
            <h1 className="mt-3 text-center font-display text-4xl leading-tight text-ink">
              Seu salão está no ar.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-center text-sm leading-relaxed text-muted">
              Sua página pública está pronta com o catálogo escolhido. Compartilhe
              o link no WhatsApp e comece a receber solicitações.
            </p>

            {entryError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">{entryError}</p>
              </div>
            )}

            <div className="mt-8 rounded-2xl border border-sand/80 bg-cream/70 p-4">
              <p className="text-[0.65rem] font-medium tracking-[0.16em] text-muted uppercase">
                Link público
              </p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={getPublicPath(completedClinic.slug)}
                  className="min-w-0 flex-1 text-sm break-all font-medium text-emerald-deep underline-offset-4 hover:underline"
                >
                  {publicUrl}
                </a>
                <button
                  type="button"
                  onClick={copyPublicLink}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-emerald-deep bg-white px-4 text-xs font-medium text-emerald-deep transition-colors hover:bg-cream"
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  Copiar link
                </button>
              </div>
              {copyStatus && (
                <p role="status" className="mt-2 text-xs leading-relaxed text-muted">
                  {copyStatus}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-semibold text-[#073b2b] transition-colors hover:bg-[#20c25e]"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Compartilhar no WhatsApp
              </a>
              <a
                href={getPublicPath(completedClinic.slug)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-sand bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-cream"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Abrir minha página
              </a>
            </div>

            <button
              type="button"
              onClick={enterPanel}
              disabled={isEntering}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isEntering ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Store className="size-4" aria-hidden="true" />
              )}
              {isEntering ? 'Abrindo painel...' : 'Entrar no painel'}
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-sand/70 bg-cream/90 backdrop-blur-md">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Logo compact />
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream sm:size-auto sm:px-3.5 sm:py-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      <main className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Configuração do seu salão
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-ink sm:text-5xl">
            Vamos colocar seu salão no ar.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            São três passos curtos. Você pode voltar e ajustar tudo antes de
            publicar sua página.
          </p>

          <StepProgress step={form.step} />

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{error.message}</p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 rounded-[2rem] border border-sand/80 bg-ivory p-5 shadow-[0_30px_80px_-60px_rgba(15,76,66,0.45)] sm:p-8"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
                {form.step === 1 ? (
                  <Store className="size-4" aria-hidden="true" />
                ) : form.step === 2 ? (
                  <Phone className="size-4" aria-hidden="true" />
                ) : (
                  <Scissors className="size-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className="text-[0.65rem] font-medium tracking-[0.18em] text-gold uppercase">
                  Etapa {form.step} de 3
                </p>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="mt-1 font-display text-3xl leading-tight text-ink"
                >
                  {form.step === 1
                    ? 'Nome e endereço do salão'
                    : form.step === 2
                      ? 'Como as clientes encontram você'
                      : 'Seu catálogo inicial'}
                </h2>
              </div>
            </div>

            {form.step === 1 && (
              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="onboarding-salon-name"
                    className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                  >
                    Nome do salão/clínica <span className="text-gold">*</span>
                  </label>
                  <input
                    id="onboarding-salon-name"
                    type="text"
                    autoComplete="organization"
                    value={form.salonName}
                    onChange={(event) => handleSalonName(event.target.value)}
                    placeholder="Ex.: Studio Aurora"
                    maxLength={120}
                    disabled={isSubmitting}
                    className={inputClasses}
                  />
                  <p className="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
                    Responsável: <span className="text-ink">{ownerName}</span>
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="onboarding-slug"
                    className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                  >
                    Endereço da página <span className="text-gold">*</span>
                  </label>
                  <div className="mt-2 flex items-stretch overflow-hidden rounded-xl border border-sand bg-white focus-within:border-emerald-mid focus-within:ring-2 focus-within:ring-emerald-soft">
                    <span className="flex shrink-0 items-center border-r border-sand bg-cream px-3 text-xs text-muted">
                      #/s/
                    </span>
                    <input
                      id="onboarding-slug"
                      type="text"
                      value={form.slug}
                      onChange={(event) => handleSlugChange(event.target.value)}
                      onBlur={handleSlugBlur}
                      placeholder="studio-aurora"
                      maxLength={40}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(slugError)}
                      aria-describedby="onboarding-slug-help onboarding-slug-status"
                      className="min-w-0 flex-1 bg-white px-3 py-3 text-sm text-ink placeholder:text-muted/50 focus:outline-none disabled:bg-cream"
                    />
                  </div>
                  <p
                    id="onboarding-slug-help"
                    className="mt-2 text-xs leading-relaxed text-muted"
                  >
                    3 a 40 caracteres: letras minúsculas, números e hífens, sem
                    começar ou terminar com hífen. Depois de publicar, o endereço
                    fica fixo nesta etapa.
                  </p>
                  <p
                    id="onboarding-slug-status"
                    role={slugError ? 'alert' : 'status'}
                    className={`mt-1.5 text-xs ${
                      slugError ? 'text-red-700' : 'text-emerald-deep'
                    }`}
                  >
                    {slugError ||
                      (slugStatus === 'checking'
                        ? 'Verificando disponibilidade...'
                        : slugStatus === 'available'
                          ? 'Endereço disponível.'
                          : form.slug
                            ? `Prévia: ${getPublicPath(form.slug)}`
                            : 'O endereço será gerado a partir do nome do salão.')}
                  </p>
                </div>
              </div>
            )}

            {form.step === 2 && (
              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="onboarding-whatsapp"
                    className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                  >
                    WhatsApp do salão <span className="text-gold">*</span>
                  </label>
                  <div className="relative">
                    <MessageCircle
                      className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="onboarding-whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={form.whatsapp}
                      onChange={(event) =>
                        updateForm({
                          whatsapp: formatPhone(event.target.value),
                        })
                      }
                      placeholder="(11) 99999-0000"
                      maxLength={15}
                      disabled={isSubmitting}
                      className={`${inputClasses} pl-11`}
                    />
                  </div>
                  <p className="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
                    Usamos o mesmo formato com DDD do agendamento. Este número
                    aparecerá na sua página pública.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="onboarding-instagram"
                    className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                  >
                    Instagram <span className="text-muted/70">(opcional)</span>
                  </label>
                  <div className="relative">
                    <AtSign
                      className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="onboarding-instagram"
                      type="text"
                      value={form.instagram}
                      onChange={(event) =>
                        updateForm({ instagram: event.target.value })
                      }
                      placeholder="@seusalao"
                      disabled={isSubmitting}
                      className={`${inputClasses} pl-11`}
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="onboarding-location"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      Localização{' '}
                      <span className="text-muted/70">(opcional)</span>
                    </label>
                    <div className="relative">
                      <MapPin
                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="onboarding-location"
                        type="text"
                        value={form.location}
                        onChange={(event) =>
                          updateForm({ location: event.target.value })
                        }
                        placeholder="Ex.: no centro de São Paulo"
                        disabled={isSubmitting}
                        className={`${inputClasses} pl-11`}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="onboarding-address"
                      className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                    >
                      Endereço{' '}
                      <span className="text-muted/70">(opcional)</span>
                    </label>
                    <input
                      id="onboarding-address"
                      type="text"
                      value={form.address}
                      onChange={(event) =>
                        updateForm({ address: event.target.value })
                      }
                      placeholder="Rua, número, bairro"
                      disabled={isSubmitting}
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div>
                  <ClinicLogoUpload
                    currentLogoUrl=""
                    selectedLogo={logoFile}
                    previewUrl={logoPreviewUrl}
                    onFileSelect={handleLogoFile}
                    onRemove={handleRemoveLogo}
                    isProcessing={isLogoProcessing}
                    error={logoError}
                    warning={logoWarning}
                    fallbackName={
                      getClinicWordmark({
                        name: form.salonName,
                        shortName: '',
                        tagline: '',
                      }) || 'Seu salão'
                    }
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            )}

            {form.step === 3 && (
              <div className="mt-6">
                <p className="text-sm leading-relaxed text-muted">
                  Estes serviços já vêm sugeridos. Ajuste nome, duração ou preço,
                  desmarque o que não quiser e adicione os seus. Nada será
                  publicado com preço zero.
                </p>

                <div className="mt-5 space-y-3">
                  {form.services.map((service) => (
                    <div
                      key={service.key}
                      className={`rounded-2xl border p-4 transition-colors ${
                        service.selected
                          ? 'border-emerald-soft bg-emerald-soft/20'
                          : 'border-sand/70 bg-cream/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={service.selected}
                            onChange={() => toggleService(service.key)}
                            disabled={isSubmitting}
                            className="size-4 accent-emerald-deep"
                          />
                          {service.isCustom
                            ? 'Serviço personalizado'
                            : 'Sugestão do catálogo'}
                        </label>
                        {service.isCustom && (
                          <button
                            type="button"
                            onClick={() => removeService(service.key)}
                            disabled={isSubmitting}
                            aria-label={`Remover ${service.name.trim() || 'serviço personalizado'}`}
                            className="inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            Remover
                          </button>
                        )}
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-[1.5fr_0.7fr_0.8fr]">
                        <div>
                          <label
                            htmlFor={`service-name-${service.key}`}
                            className="text-[0.65rem] font-medium tracking-[0.08em] text-muted uppercase"
                          >
                            Nome
                          </label>
                          <input
                            id={`service-name-${service.key}`}
                            type="text"
                            value={service.name}
                            onChange={(event) =>
                              updateService(service.key, {
                                name: event.target.value,
                              })
                            }
                            disabled={!service.selected || isSubmitting}
                            maxLength={120}
                            placeholder="Nome do serviço"
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`service-duration-${service.key}`}
                            className="text-[0.65rem] font-medium tracking-[0.08em] text-muted uppercase"
                          >
                            Duração (min)
                          </label>
                          <input
                            id={`service-duration-${service.key}`}
                            type="number"
                            min="15"
                            max="480"
                            step="5"
                            value={service.durationMinutes}
                            onChange={(event) =>
                              updateService(service.key, {
                                durationMinutes: event.target.value,
                              })
                            }
                            disabled={!service.selected || isSubmitting}
                            placeholder="60"
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`service-price-${service.key}`}
                            className="text-[0.65rem] font-medium tracking-[0.08em] text-muted uppercase"
                          >
                            Preço (R$)
                          </label>
                          <input
                            id={`service-price-${service.key}`}
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={service.price}
                            onChange={(event) =>
                              updateService(service.key, {
                                price: event.target.value,
                              })
                            }
                            disabled={!service.selected || isSubmitting}
                            placeholder="0,00"
                            className={inputClasses}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addCustomService}
                  disabled={isSubmitting}
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-dashed border-emerald-mid/40 bg-white px-5 text-xs font-medium text-emerald-deep transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Adicionar serviço próprio
                </button>

                {form.services.filter((service) => service.selected).length === 0 && (
                  <p className="mt-4 rounded-2xl border border-gold/40 bg-gold-soft/30 p-4 text-xs leading-relaxed text-emerald-deep">
                    Nenhum serviço está marcado. Você pode publicar assim e
                    adicionar serviços depois pelo painel.
                  </p>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-sand/70 pt-6 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={handleBack}
                disabled={form.step === 1 || isSubmitting || isLogoProcessing}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-sand bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Voltar
              </button>

              <button
                type="submit"
                disabled={isSubmitting || isLogoProcessing}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : form.step === 3 ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="size-4" aria-hidden="true" />
                )}
                {isSubmitting
                  ? 'Publicando...'
                  : form.step === 3
                    ? 'Concluir cadastro'
                    : 'Continuar'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
