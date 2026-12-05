import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  LoaderCircle,
  RefreshCw,
  UserRound,
  X,
} from 'lucide-react'
import {
  createManualAppointment,
  listActiveServices,
} from '../../lib/appointments'
import { getClinicNow } from '../../lib/booking'
import { formatDuration, formatPrice } from '../../lib/format'

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink [color-scheme:light] placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none disabled:opacity-60'

export default function ManualAppointmentForm({
  defaultDate,
  onCreated,
  onClose,
}) {
  const today = getClinicNow().date
  const [services, setServices] = useState([])
  const [servicesStatus, setServicesStatus] = useState('loading')
  const [servicesError, setServicesError] = useState(null)
  const [servicesReloadKey, setServicesReloadKey] = useState(0)

  const [form, setForm] = useState({
    date: defaultDate || today,
    serviceId: '',
    startTime: '',
    customerName: '',
    customerPhone: '',
    notes: '',
  })
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false

    listActiveServices()
      .then(({ data, error: loadError }) => {
        if (cancelled) return

        if (loadError) {
          setServices([])
          setServicesStatus('error')
          setServicesError(loadError)
          return
        }

        setServices(data)
        setServicesStatus('ready')
        setServicesError(null)
      })
      .catch(() => {
        if (cancelled) return

        setServices([])
        setServicesStatus('error')
        setServicesError({
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível carregar os serviços. Verifique sua conexão.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [servicesReloadKey])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    if (error) setError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const { data, error: createError } = await createManualAppointment({
        serviceId: form.serviceId,
        appointmentDate: form.date,
        startTime: form.startTime,
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        notes: form.notes,
      })

      if (createError) {
        setError(createError)
        return
      }

      onCreated(data)
    } catch {
      setError({
        message:
          'Não foi possível criar o agendamento agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-2xl border border-emerald-soft/80 bg-emerald-soft/30 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
            <CalendarPlus className="size-3.5" aria-hidden="true" />
            Agenda manual
          </p>
          <h3 className="mt-2 font-display text-2xl text-ink">
            Novo agendamento
          </h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            O horário é validado contra atendimentos ativos e bloqueios da
            clínica. O registro entra como confirmado.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Fechar formulário de novo agendamento"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-sand bg-white text-muted transition-colors hover:bg-cream hover:text-ink disabled:opacity-50"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2.5 text-xs leading-relaxed text-red-700"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {error.message}
        </div>
      )}

      {servicesStatus === 'error' && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/70 px-3 py-3 text-xs text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{servicesError?.message}</span>
          <button
            type="button"
            onClick={() => {
              setServicesStatus('loading')
              setServicesError(null)
              setServicesReloadKey((key) => key + 1)
            }}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Tentar novamente
          </button>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="manual-appointment-date"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Data
          </label>
          <input
            id="manual-appointment-date"
            type="date"
            min={today}
            value={form.date}
            onChange={(event) => updateField('date', event.target.value)}
            disabled={isSubmitting}
            className={`mt-2 min-h-11 ${inputClasses}`}
          />
        </div>

        <div>
          <label
            htmlFor="manual-appointment-time"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Horário
          </label>
          <div className="relative mt-2">
            <Clock
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="manual-appointment-time"
              type="time"
              value={form.startTime}
              onChange={(event) =>
                updateField('startTime', event.target.value)
              }
              disabled={isSubmitting}
              className={`${inputClasses} pl-11`}
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="manual-appointment-service"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Serviço
          </label>
          <select
            id="manual-appointment-service"
            value={form.serviceId}
            onChange={(event) =>
              updateField('serviceId', event.target.value)
            }
            disabled={isSubmitting || servicesStatus !== 'ready'}
            className={`mt-2 min-h-11 ${inputClasses}`}
          >
            <option value="">
              {servicesStatus === 'loading'
                ? 'Carregando serviços...'
                : 'Selecione um serviço'}
            </option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} — {formatDuration(service.duration_minutes)} ·{' '}
                {formatPrice(service.price)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="manual-customer-name"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Nome da cliente
          </label>
          <div className="relative mt-2">
            <UserRound
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="manual-customer-name"
              type="text"
              maxLength={120}
              value={form.customerName}
              onChange={(event) =>
                updateField('customerName', event.target.value)
              }
              disabled={isSubmitting}
              placeholder="Nome completo"
              className={`${inputClasses} pl-11`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="manual-customer-phone"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Telefone
          </label>
          <input
            id="manual-customer-phone"
            type="tel"
            inputMode="tel"
            maxLength={30}
            value={form.customerPhone}
            onChange={(event) =>
              updateField('customerPhone', event.target.value)
            }
            disabled={isSubmitting}
            placeholder="(11) 99999-9999"
            className={`mt-2 ${inputClasses}`}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="manual-appointment-notes"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Observações{' '}
            <span className="text-muted/70">(opcional)</span>
          </label>
          <textarea
            id="manual-appointment-notes"
            rows={2}
            maxLength={1000}
            value={form.notes}
            onChange={(event) => updateField('notes', event.target.value)}
            disabled={isSubmitting}
            placeholder="Preferências ou informações do atendimento"
            className={`mt-2 resize-none ${inputClasses}`}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col-reverse gap-3 border-t border-emerald-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-[0.65rem] text-muted">
          <CheckCircle2 className="size-3.5 text-emerald-deep" aria-hidden="true" />
          Entra como confirmado, sem alterar bloqueios existentes.
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center rounded-full border border-sand bg-white px-5 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-cream disabled:opacity-50 sm:w-auto"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting || servicesStatus !== 'ready'}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting ? (
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <CalendarPlus className="size-3.5" aria-hidden="true" />
            )}
            {isSubmitting ? 'Criando...' : 'Criar agendamento'}
          </button>
        </div>
      </div>
    </form>
  )
}
