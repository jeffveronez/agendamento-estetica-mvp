import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  LoaderCircle,
  Save,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import ClinicLogoUpload from '../components/ClinicLogoUpload'
import Logo from '../components/Logo'
import { useAuth } from '../hooks/useAuth'
import {
  removeClinicLogoFile,
  updateOwnerClinic,
  uploadClinicLogo,
} from '../lib/appointments'
import {
  formatInstagramHandle,
  getClinicWordmark,
} from '../lib/clinicContent'
import {
  getClinicLogoStoragePath,
  getClinicLogoStoragePathFromUrl,
  optimizeLogoFile,
} from '../lib/clinicLogo'
import {
  formatPhone,
  getLocalPhone,
  getPhoneError,
  toStoredWhatsApp,
} from '../lib/phone'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SAVE_CONFIRMATION_MESSAGE =
  'Você tem alterações não salvas. Deseja sair desta tela?'

const STATUS_LABELS = {
  trial: 'Período de teste',
  active: 'Ativa',
  paused: 'Pausada',
  cancelled: 'Cancelada',
}

const trialDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

const inputClasses =
  'mt-2 w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none disabled:cursor-not-allowed disabled:bg-cream disabled:text-muted'

const FIELD_GROUPS = [
  {
    title: 'Identidade',
    description: 'Como sua clínica aparece no painel e na página pública.',
    fields: [
      {
        key: 'name',
        label: 'Nome da clínica',
        required: true,
        maxLength: 120,
        autoComplete: 'organization',
        placeholder: 'Ex.: Studio Aurora',
      },
      {
        key: 'shortName',
        label: 'Nome curto',
        maxLength: 120,
        placeholder: 'Ex.: Aurora',
        helper:
          'Usado no espaço do logo quando a marca é exibida por extenso.',
      },
      {
        key: 'tagline',
        label: 'Slogan / tagline',
        maxLength: 200,
        placeholder: 'Ex.: Estética com escuta e cuidado',
      },
      {
        key: 'professionalName',
        label: 'Nome da profissional',
        maxLength: 120,
        autoComplete: 'name',
        placeholder: 'Nome de quem atende',
      },
      {
        key: 'professionalRole',
        label: 'Função da profissional',
        maxLength: 120,
        placeholder: 'Ex.: Esteticista responsável',
      },
    ],
  },
  {
    title: 'Contato e localização',
    description:
      'Campos opcionais podem ficar em branco. Contatos vazios não aparecem na página pública.',
    fields: [
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        type: 'tel',
        inputMode: 'tel',
        autoComplete: 'tel',
        maxLength: 15,
        placeholder: '(11) 99999-0000',
        helper: 'Com DDD. Aparece no rodapé e nos botões de contato.',
      },
      {
        key: 'phone',
        label: 'Telefone',
        type: 'tel',
        inputMode: 'tel',
        autoComplete: 'tel',
        maxLength: 15,
        placeholder: '(11) 9999-0000',
      },
      {
        key: 'instagram',
        label: 'Instagram',
        maxLength: 120,
        placeholder: '@seu salao',
        helper: 'Aceita @perfil ou URL do Instagram; o @ fica normalizado.',
      },
      {
        key: 'email',
        label: 'E-mail de contato',
        type: 'email',
        inputMode: 'email',
        autoComplete: 'email',
        maxLength: 254,
        placeholder: 'contato@seusalao.com',
      },
      {
        key: 'location',
        label: 'Localização / referência',
        maxLength: 180,
        placeholder: 'Ex.: no centro de São Paulo',
      },
      {
        key: 'address',
        label: 'Endereço',
        maxLength: 240,
        placeholder: 'Rua, número, bairro',
      },
    ],
  },
]

const FIELD_ORDER = [
  'name',
  'shortName',
  'tagline',
  'professionalName',
  'professionalRole',
  'whatsapp',
  'phone',
  'instagram',
  'email',
  'location',
  'address',
]

function buildFormFromClinic(clinic) {
  return {
    name: String(clinic?.name ?? '').trim(),
    shortName: String(clinic?.short_name ?? '').trim(),
    tagline: String(clinic?.tagline ?? '').trim(),
    professionalName: String(clinic?.professional_name ?? '').trim(),
    professionalRole: String(clinic?.professional_role ?? '').trim(),
    whatsapp: getLocalPhone(clinic?.whatsapp),
    phone: getLocalPhone(clinic?.phone),
    instagram: formatInstagramHandle(clinic?.instagram),
    email: String(clinic?.email ?? '').trim(),
    location: String(clinic?.location ?? '').trim(),
    address: String(clinic?.address ?? '').trim(),
  }
}

function getTrialEnd(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : trialDateFormatter.format(date)
}

function getPublicUrl(slug) {
  if (typeof window === 'undefined') return `#/s/${slug}`
  return `${window.location.origin}${window.location.pathname}#/s/${slug}`
}

function validateForm(form) {
  const errors = {}
  const name = form.name.trim()

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Informe o nome da clínica (entre 2 e 120 caracteres).'
  }

  if (form.whatsapp.trim()) {
    const phoneError = getPhoneError(form.whatsapp)
    if (phoneError) errors.whatsapp = phoneError
  }

  if (form.phone.trim()) {
    const phoneError = getPhoneError(form.phone)
    if (phoneError) errors.phone = phoneError
  }

  if (form.email.trim() && !EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = 'Informe um e-mail válido ou deixe o campo em branco.'
  }

  return errors
}

export default function ClinicSettings() {
  const { ownerClinic, refreshClinic } = useAuth()
  const [initialForm, setInitialForm] = useState(() =>
    buildFormFromClinic(ownerClinic),
  )
  const [form, setForm] = useState(() => buildFormFromClinic(ownerClinic))
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('')
  const [logoRemoved, setLogoRemoved] = useState(false)
  const [logoError, setLogoError] = useState('')
  const [logoWarning, setLogoWarning] = useState('')
  const [isLogoProcessing, setIsLogoProcessing] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  const dirty =
    JSON.stringify(form) !== JSON.stringify(initialForm) ||
    Boolean(logoFile) ||
    logoRemoved

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl)
    }
  }, [logoPreviewUrl])

  useEffect(() => {
    if (!dirty) return undefined

    function handleBeforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (!dirty) return undefined

    function handleAnchorClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const anchor =
        event.target instanceof Element
          ? event.target.closest('a[href^="#"]')
          : null

      if (!anchor || anchor.target === '_blank') return

      if (!window.confirm(SAVE_CONFIRMATION_MESSAGE)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener('click', handleAnchorClick, true)
    return () => document.removeEventListener('click', handleAnchorClick, true)
  }, [dirty])

  if (!ownerClinic) return null

  const publicUrl = getPublicUrl(ownerClinic.slug)
  const statusLabel = STATUS_LABELS[ownerClinic.status] ?? ownerClinic.status
  const trialEnd = getTrialEnd(ownerClinic.trial_ends_at)

  function clearFeedback() {
    if (error) setError(null)
    if (success) setSuccess(null)
  }

  function handleChange(key, rawValue) {
    clearFeedback()
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })

    let value = rawValue

    if (key === 'whatsapp' || key === 'phone') {
      value = formatPhone(rawValue)
    }

    setForm((current) => ({ ...current, [key]: value }))
  }

  function handleInstagramBlur() {
    setForm((current) => ({
      ...current,
      instagram: formatInstagramHandle(current.instagram),
    }))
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
      setLogoRemoved(false)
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
    setLogoRemoved(Boolean(ownerClinic.logo_url))
  }

  function handleLeave() {
    if (isSaving || isLogoProcessing) return

    if (dirty && !window.confirm(SAVE_CONFIRMATION_MESSAGE)) return

    window.location.hash = '#/painel'
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSaving || isLogoProcessing || !dirty) return

    const errors = validateForm(form)

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setError(null)
      setSuccess(null)
      const firstField = FIELD_ORDER.find((key) => errors[key])
      requestAnimationFrame(() => {
        document.getElementById(`settings-${firstField}`)?.focus()
      })
      return
    }

    setFieldErrors({})
    setError(null)
    setSuccess(null)
    setIsSaving(true)

    const existingLogoUrl = ownerClinic.logo_url || ''
    let uploadedPath = null
    let nextLogoUrl = existingLogoUrl

    if (logoFile) {
      const path = getClinicLogoStoragePath(
        ownerClinic.id,
        logoFile.extension,
        true,
      )
      const { data: uploadData, error: uploadError } = await uploadClinicLogo({
        path,
        blob: logoFile.blob,
      })

      if (uploadError) {
        setError({ message: uploadError.message })
        setIsSaving(false)
        return
      }

      uploadedPath = uploadData.path
      nextLogoUrl = uploadData.publicUrl
    } else if (logoRemoved) {
      nextLogoUrl = ''
    }

    const payload = {
      name: form.name.trim(),
      short_name: form.shortName.trim(),
      tagline: form.tagline.trim(),
      professional_name: form.professionalName.trim(),
      professional_role: form.professionalRole.trim(),
      whatsapp: form.whatsapp.trim() ? toStoredWhatsApp(form.whatsapp) : '',
      phone: form.phone.trim() ? formatPhone(form.phone) : '',
      instagram: formatInstagramHandle(form.instagram),
      email: form.email.trim(),
      location: form.location.trim(),
      address: form.address.trim(),
      logo_url: nextLogoUrl,
    }

    try {
      const { data, error: saveError } = await updateOwnerClinic(payload)

      if (saveError) {
        if (uploadedPath) {
          await removeClinicLogoFile(uploadedPath)
        }
        setError({ message: saveError.message })
        return
      }

      const savedForm = buildFormFromClinic(data)
      setInitialForm(savedForm)
      setForm(savedForm)

      const savedLogoUrl = data.logo_url || nextLogoUrl
      const oldLogoPath = getClinicLogoStoragePathFromUrl(existingLogoUrl)
      const newLogoPath =
        uploadedPath || getClinicLogoStoragePathFromUrl(savedLogoUrl)

      if (oldLogoPath && oldLogoPath !== newLogoPath) {
        await removeClinicLogoFile(oldLogoPath)
      }

      setLogoFile(null)
      setLogoPreviewUrl('')
      setLogoRemoved(false)
      setLogoError('')
      setLogoWarning('')
      setSuccess('Configurações salvas. A página pública já está atualizada.')

      const { error: refreshError } = await refreshClinic()

      if (refreshError) {
        setSuccess(null)
        setError({
          message:
            'Os dados foram salvos, mas não foi possível atualizar o painel agora. Recarregue a página.',
        })
      }
    } catch {
      setError({
        message:
          'Não foi possível salvar as configurações agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function copyPublicLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopyStatus('Link copiado para a área de transferência.')
    } catch {
      setCopyStatus(
        'Não foi possível copiar. Selecione o link acima para copiar.',
      )
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-40 border-b border-sand/70 bg-cream/90 backdrop-blur-md">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Logo compact />

          <button
            type="button"
            onClick={handleLeave}
            disabled={isSaving}
            aria-label="Voltar ao painel"
            title="Voltar ao painel"
            className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 sm:size-auto sm:px-3.5 sm:py-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Voltar ao painel</span>
          </button>
        </div>
      </header>

      <main className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
            <Settings className="size-3.5" aria-hidden="true" />
            Configurações
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Sua clínica, do seu jeito.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Atualize os dados que aparecem no painel e na sua página pública.
            O endereço da página não muda por aqui.
          </p>

          <section className="mt-6 rounded-2xl border border-sand/80 bg-ivory p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.65rem] font-medium tracking-[0.16em] text-muted uppercase">
                  Link público
                </p>
                <p className="mt-1 text-sm break-all font-medium text-emerald-deep">
                  {publicUrl}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={copyPublicLink}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-emerald-deep bg-white px-3.5 text-xs font-medium text-emerald-deep transition-colors hover:bg-cream"
                  >
                    <Copy className="size-3.5" aria-hidden="true" />
                    Copiar link
                  </button>
                  <a
                    href={`#/s/${ownerClinic.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-white px-3.5 text-xs font-medium text-ink transition-colors hover:bg-cream"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Abrir página
                  </a>
                </div>
                {copyStatus && (
                  <p role="status" className="mt-2 text-xs leading-relaxed text-muted">
                    {copyStatus}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand/70 pt-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-3 py-1.5 text-[0.7rem] text-muted">
                    <Info className="size-3" aria-hidden="true" />
                    Status: {statusLabel}
                  </span>
                  {ownerClinic.status === 'trial' && trialEnd && (
                    <span className="rounded-full border border-gold/40 bg-gold-soft/40 px-3 py-1.5 text-[0.7rem] text-emerald-deep">
                      Período de teste até {trialEnd}
                    </span>
                  )}
                  <span className="text-[0.7rem] text-muted">
                    O endereço e o status são somente leitura.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{error.message}</p>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-soft bg-emerald-soft/40 p-4 text-sm text-emerald-deep"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {FIELD_GROUPS.map((group) => (
              <section
                key={group.title}
                className="rounded-[2rem] border border-sand/80 bg-ivory p-5 sm:p-7"
              >
                <h2 className="font-display text-2xl text-ink">{group.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {group.description}
                </p>

                <div className="mt-5 space-y-5">
                  {group.fields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`settings-${field.key}`}
                        className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                      >
                        {field.label}
                        {field.required && (
                          <span className="text-gold"> *</span>
                        )}
                      </label>
                      <input
                        id={`settings-${field.key}`}
                        name={field.key}
                        type={field.type ?? 'text'}
                        inputMode={field.inputMode}
                        autoComplete={field.autoComplete}
                        value={form[field.key]}
                        onChange={(event) =>
                          handleChange(field.key, event.target.value)
                        }
                        onBlur={
                          field.key === 'instagram'
                            ? handleInstagramBlur
                            : undefined
                        }
                        maxLength={field.maxLength}
                        placeholder={field.placeholder}
                        disabled={isSaving}
                        aria-invalid={Boolean(fieldErrors[field.key])}
                        aria-describedby={
                          fieldErrors[field.key]
                            ? `settings-${field.key}-error`
                            : field.helper
                              ? `settings-${field.key}-help`
                              : undefined
                        }
                        className={`${inputClasses} ${
                          fieldErrors[field.key] ? 'border-red-300' : 'border-sand'
                        }`}
                      />
                      {fieldErrors[field.key] ? (
                        <p
                          id={`settings-${field.key}-error`}
                          className="mt-1.5 text-xs text-red-700"
                        >
                          {fieldErrors[field.key]}
                        </p>
                      ) : field.helper ? (
                        <p
                          id={`settings-${field.key}-help`}
                          className="mt-1.5 text-[0.7rem] leading-relaxed text-muted"
                        >
                          {field.helper}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            <section className="rounded-[2rem] border border-sand/80 bg-ivory p-5 sm:p-7">
              <h2 className="font-display text-2xl text-ink">Logo</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Opcional. Envie uma imagem do seu aparelho; sem logo, a página
                usa o emblema e o nome da clínica como fallback.
              </p>

              <div className="mt-5">
                <ClinicLogoUpload
                  currentLogoUrl={
                    logoRemoved ? '' : ownerClinic.logo_url || ''
                  }
                  selectedLogo={logoFile}
                  previewUrl={logoPreviewUrl}
                  onFileSelect={handleLogoFile}
                  onRemove={handleRemoveLogo}
                  isProcessing={isLogoProcessing}
                  error={logoError}
                  warning={logoWarning}
                  fallbackName={
                    getClinicWordmark({
                      name: form.name,
                      shortName: form.shortName,
                      tagline: form.tagline,
                    }) || 'Sua clínica'
                  }
                  fallbackTagline={form.tagline}
                  disabled={isSaving}
                />
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-sand/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted">
                {dirty
                  ? 'Há alterações não salvas.'
                  : 'Os dados exibidos aqui já estão salvos.'}
              </p>
              <button
                type="submit"
                disabled={!dirty || isSaving || isLogoProcessing}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {isSaving ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
