import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Scissors,
  Sparkles,
  Tag,
  Wallet,
  X,
} from 'lucide-react'
import {
  createService,
  listAllServices,
  updateService,
} from '../../lib/appointments'
import { formatDuration, formatPrice } from '../../lib/format'
import { normalizeServiceImageKey } from '../../lib/serviceImages'
import ServiceImagePicker from './ServiceImagePicker'

const EMPTY_FORM = {
  name: '',
  duration_minutes: '60',
  price: '',
  active: true,
  image_key: '',
}

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink [color-scheme:light] placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none disabled:opacity-60'

function sortServices(services) {
  return [...services].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR'),
  )
}

export default function ServiceCatalog() {
  const [services, setServices] = useState([])
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [togglingId, setTogglingId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    let cancelled = false

    listAllServices()
      .then(({ data, error }) => {
        if (cancelled) return

        if (error) {
          setServices([])
          setStatus('error')
          setLoadError(error)
          return
        }

        setServices(data)
        setStatus('ready')
        setLoadError(null)
      })
      .catch(() => {
        if (cancelled) return

        setServices([])
        setStatus('error')
        setLoadError({
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível carregar o catálogo. Verifique sua conexão e tente novamente.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const activeCount = services.filter((service) => service.active).length

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setFeedback(null)
    setIsFormOpen(true)
  }

  function openEdit(service) {
    setEditingId(service.id)
    setForm({
      name: service.name,
      duration_minutes: String(service.duration_minutes),
      price: String(service.price).replace('.', ','),
      active: service.active,
      image_key: normalizeServiceImageKey(service.image_key),
    })
    setFormError(null)
    setFeedback(null)
    setIsFormOpen(true)
  }

  function closeForm() {
    if (isSaving) return

    setIsFormOpen(false)
    setEditingId(null)
    setFormError(null)
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    if (formError) setFormError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSaving) return

    setIsSaving(true)
    setFormError(null)

    const payload = {
      name: form.name,
      duration_minutes: form.duration_minutes,
      price: form.price,
      active: form.active,
      image_key: form.image_key || null,
    }

    try {
      const { data, error } = editingId
        ? await updateService(editingId, payload)
        : await createService(payload)

      if (error) {
        setFormError(error)
        return
      }

      setServices((current) =>
        sortServices(
          editingId
            ? current.map((service) =>
                service.id === data.id ? data : service,
              )
            : [...current, data],
        ),
      )
      setFeedback({
        type: 'success',
        message: editingId
          ? 'Serviço atualizado.'
          : 'Serviço cadastrado no catálogo.',
      })
      setIsFormOpen(false)
      setEditingId(null)
      setStatus('ready')
    } catch {
      setFormError({
        message:
          'Não foi possível salvar o serviço agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleToggle(service) {
    if (togglingId) return

    setTogglingId(service.id)
    setFeedback(null)

    try {
      const { data, error } = await updateService(service.id, {
        active: !service.active,
      })

      if (error) {
        setFeedback({ type: 'error', message: error.message })
        return
      }

      setServices((current) =>
        sortServices(
          current.map((item) => (item.id === data.id ? data : item)),
        ),
      )
      setFeedback({
        type: 'success',
        message: data.active
          ? 'Serviço reativado e visível no agendamento público.'
          : 'Serviço desativado e oculto no agendamento público.',
      })
    } catch {
      setFeedback({
        type: 'error',
        message:
          'Não foi possível alterar o status do serviço. Tente novamente.',
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <section
      id="catalogo-servicos"
      className="mt-8 rounded-2xl border border-sand/80 bg-ivory p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[0.65rem] font-medium tracking-[0.18em] text-gold uppercase">
            <Tag className="size-3.5" aria-hidden="true" />
            Catálogo
          </p>
          <h2 className="mt-2 font-display text-2xl text-ink">
            Serviços da clínica
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            Cadastre e edite nome, imagem, duração, preço e disponibilidade.
            Serviços com histórico não são apagados; desative-os para ocultar
            do agendamento público.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={status === 'loading'}
            aria-label="Atualizar catálogo"
            className="inline-flex size-10 items-center justify-center rounded-full border border-sand bg-white text-muted transition-colors hover:bg-cream hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${status === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={openCreate}
            disabled={isFormOpen || isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-deep px-4 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Novo serviço
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50/70 text-red-700'
              : 'border-emerald-soft bg-emerald-soft/40 text-emerald-deep'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
          )}
          {feedback.message}
        </p>
      )}

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 rounded-2xl border border-gold/40 bg-gold-soft/20 p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {editingId ? 'Editando serviço' : 'Novo serviço'}
              </p>
              <h3 className="mt-2 font-display text-2xl text-ink">
                {editingId ? 'Atualize os dados' : 'Adicione ao catálogo'}
              </h3>
            </div>
            <button
              type="button"
              onClick={closeForm}
              disabled={isSaving}
              aria-label="Fechar formulário de serviço"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-sand bg-white text-muted transition-colors hover:bg-cream hover:text-ink disabled:opacity-50"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2.5 text-xs leading-relaxed text-red-700"
            >
              <AlertCircle
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              {formError.message}
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="service-name"
                className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
              >
                Nome do serviço
              </label>
              <input
                id="service-name"
                type="text"
                maxLength={120}
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                disabled={isSaving}
                placeholder="Ex.: Limpeza de pele profunda"
                className={`mt-2 ${inputClasses}`}
              />
            </div>

            <div>
              <label
                htmlFor="service-duration"
                className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
              >
                Duração (min)
              </label>
              <input
                id="service-duration"
                type="number"
                min="15"
                max="480"
                step="5"
                value={form.duration_minutes}
                onChange={(event) =>
                  updateField('duration_minutes', event.target.value)
                }
                disabled={isSaving}
                className={`mt-2 ${inputClasses}`}
              />
            </div>

            <div>
              <label
                htmlFor="service-price"
                className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
              >
                Preço
              </label>
              <div className="relative mt-2">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xs text-muted">
                  R$
                </span>
                <input
                  id="service-price"
                  type="text"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(event) => updateField('price', event.target.value)}
                  disabled={isSaving}
                  placeholder="180,00"
                  className={`${inputClasses} pl-10`}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <ServiceImagePicker
                value={form.image_key}
                onChange={(key) => updateField('image_key', key)}
                disabled={isSaving}
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-sand bg-white/70 p-3 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => updateField('active', event.target.checked)}
                disabled={isSaving}
                className="mt-0.5 size-4 accent-emerald-deep"
              />
              <span>
                <span className="block text-xs font-medium text-ink">
                  Serviço ativo
                </span>
                <span className="mt-0.5 block text-[0.7rem] leading-relaxed text-muted">
                  Inativo fica oculto no agendamento público, mas preserva o
                  histórico.
                </span>
              </span>
            </label>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gold/30 pt-4 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              disabled={isSaving}
              className="inline-flex w-full items-center justify-center rounded-full border border-sand bg-white px-5 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-cream disabled:opacity-50 sm:w-auto"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSaving ? (
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
              )}
              {isSaving
                ? 'Salvando...'
                : editingId
                  ? 'Salvar alterações'
                  : 'Cadastrar serviço'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-5" aria-busy={status === 'loading'}>
        {status === 'loading' && (
          <div className="grid gap-3 lg:grid-cols-2" aria-hidden="true">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl border border-sand/60 bg-cream"
              />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div
            role="alert"
            className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Não foi possível carregar o catálogo.</p>
                <p className="mt-1 text-red-700/90">
                  {loadError?.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        )}

        {status === 'ready' && services.length === 0 && (
          <div className="rounded-2xl border border-sand bg-cream/70 px-5 py-10 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-soft text-emerald-deep">
              <Scissors className="size-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-2xl text-ink">
              Catálogo vazio.
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Cadastre o primeiro serviço para começar a receber reservas.
            </p>
          </div>
        )}

        {status === 'ready' && services.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase">
                {activeCount} ativo{activeCount === 1 ? '' : 's'} ·{' '}
                {services.length} no catálogo
              </p>
              <p className="text-[0.65rem] text-muted">
                Ordenado por nome
              </p>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {services.map((service) => (
                <article
                  key={service.id}
                  data-catalog-service={service.id}
                  className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5 ${
                    service.active
                      ? 'border-sand/80 bg-white/70'
                      : 'border-dashed border-sand bg-cream/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-medium break-words ${
                          service.active ? 'text-ink' : 'text-muted'
                        }`}
                      >
                        {service.name}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.12em] uppercase ${
                          service.active
                            ? 'border-emerald-soft bg-emerald-soft/50 text-emerald-deep'
                            : 'border-sand bg-cream text-muted'
                        }`}
                      >
                        {service.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" aria-hidden="true" />
                        {formatDuration(service.duration_minutes)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-deep">
                        <Wallet className="size-3.5" aria-hidden="true" />
                        {formatPrice(service.price)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(service)}
                      disabled={isSaving || isFormOpen}
                      aria-label={`Editar ${service.name}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(service)}
                      disabled={Boolean(togglingId) || isSaving || isFormOpen}
                      aria-label={
                        service.active
                          ? `Desativar ${service.name}`
                          : `Ativar ${service.name}`
                      }
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        service.active
                          ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
                          : 'border-emerald-soft bg-emerald-soft/40 text-emerald-deep hover:bg-emerald-soft'
                      }`}
                    >
                      {togglingId === service.id ? (
                        <LoaderCircle
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : service.active ? (
                        <PowerOff className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Power className="size-3.5" aria-hidden="true" />
                      )}
                      {service.active ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <p className="mt-4 border-t border-sand/70 pt-4 text-[0.7rem] leading-relaxed text-muted">
        Alterações valem para novas reservas. Atendimentos já existentes
        preservam seus horários; desativar um serviço não apaga o histórico.
      </p>
    </section>
  )
}
