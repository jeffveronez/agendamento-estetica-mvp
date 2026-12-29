import { useEffect, useRef, useState } from 'react'
import {
  createAppointment,
  getOccupiedSlots,
  listActiveServices,
} from '../../lib/appointments'
import { getBookingDateRange, getDefaultBookingDate } from '../../lib/booking'
import { getPhoneError } from '../../lib/phone'
import { useAuth } from '../../hooks/useAuth'
import BookingConfirmation from './BookingConfirmation'
import DetailsStep from './DetailsStep'
import ScheduleStep from './ScheduleStep'
import ServiceStep from './ServiceStep'
import StepIndicator from './StepIndicator'

const EMPTY_FORM = {
  customerName: '',
  customerPhone: '',
  notes: '',
  // Honeypot: humanos não veem/preenchem este campo.
  website: '',
}

const BOOKING_GUARD_KEY = 'lumiere:public-booking-submissions'
const BOOKING_GUARD_WINDOW_MS = 10 * 60 * 1000
const BOOKING_GUARD_MAX_SUBMISSIONS = 3
const BOOKING_GUARD_COOLDOWN_MS = 15 * 1000

function readRecentBookingSubmissions() {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(BOOKING_GUARD_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    const now = Date.now()

    if (!Array.isArray(parsed)) return []

    return parsed.filter(
      (timestamp) =>
        Number.isFinite(timestamp) &&
        timestamp <= now &&
        now - timestamp < BOOKING_GUARD_WINDOW_MS,
    )
  } catch {
    return []
  }
}

function getBookingGuardError() {
  const submissions = readRecentBookingSubmissions()
  const now = Date.now()

  if (submissions.length >= BOOKING_GUARD_MAX_SUBMISSIONS) {
    return {
      code: 'RATE_LIMITED',
      message:
        'Muitas reservas em pouco tempo. Aguarde 10 minutos ou fale com a clínica antes de tentar novamente.',
    }
  }

  const lastSubmission = submissions.length
    ? Math.max(...submissions)
    : 0
  const remainingMs = BOOKING_GUARD_COOLDOWN_MS - (now - lastSubmission)
  const remainingSeconds = Math.ceil(remainingMs / 1000)

  if (lastSubmission > 0 && remainingSeconds > 0) {
    return {
      code: 'COOLDOWN',
      message: `Aguarde ${remainingSeconds} ${
        remainingSeconds === 1 ? 'segundo' : 'segundos'
      } antes de fazer outra reserva.`,
    }
  }

  return null
}

function recordBookingSubmission() {
  if (typeof window === 'undefined') return

  try {
    const now = Date.now()
    const submissions = readRecentBookingSubmissions()
    const next = [...submissions, now].slice(-BOOKING_GUARD_MAX_SUBMISSIONS)

    window.localStorage.setItem(BOOKING_GUARD_KEY, JSON.stringify(next))
  } catch {
    // Sem storage, o fluxo segue normalmente; a proteção é best-effort.
  }
}

function validateForm(values) {
  const errors = {}
  const name = values.customerName.trim()
  const phone = values.customerPhone.trim()
  const notes = values.notes.trim()

  if (name.length < 2) {
    errors.customerName = 'Informe seu nome completo.'
  } else if (name.length > 120) {
    errors.customerName = 'O nome deve ter no máximo 120 caracteres.'
  }

  const phoneError = getPhoneError(phone)

  if (phoneError) {
    errors.customerPhone = phoneError
  }

  if (notes.length > 1000) {
    errors.notes = 'As observações devem ter no máximo 1000 caracteres.'
  }

  return errors
}

const FIELD_IDS = {
  customerName: 'customer-name',
  customerPhone: 'customer-phone',
  notes: 'customer-notes',
}

export default function BookingSection({ preselectedServiceId = '' }) {
  const { isAuthenticated, isDemoMode, signOut } = useAuth()
  const requiresVisitor = isAuthenticated && !isDemoMode
  const [step, setStep] = useState(1)
  const [services, setServices] = useState([])
  const [servicesStatus, setServicesStatus] = useState('loading')
  const [servicesError, setServicesError] = useState(null)
  const [servicesReloadKey, setServicesReloadKey] = useState(0)
  const [selectedServiceId, setSelectedServiceId] = useState(
    preselectedServiceId,
  )

  const [date, setDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [occupiedSlots, setOccupiedSlots] = useState([])
  const [slotsStatus, setSlotsStatus] = useState('idle')
  const [slotsError, setSlotsError] = useState(null)
  const [slotsReloadKey, setSlotsReloadKey] = useState(0)

  const [formValues, setFormValues] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [appointment, setAppointment] = useState(null)

  const cardRef = useRef(null)
  const submitLockRef = useRef(false)

  const selectedService =
    services.find((service) => service.id === selectedServiceId) ?? null
  const dateRange = getBookingDateRange()

  useEffect(() => {
    let cancelled = false

    listActiveServices().then(({ data, error }) => {
      if (cancelled) return

      if (error) {
        setServices([])
        setServicesStatus('error')
        setServicesError(error)
        return
      }

      setServices(data)
      setServicesStatus('ready')
    }).catch(() => {
      if (cancelled) return

      setServices([])
      setServicesStatus('error')
      setServicesError({
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível carregar os serviços. Verifique sua conexão e tente novamente.',
      })
    })

    return () => {
      cancelled = true
    }
  }, [servicesReloadKey])

  useEffect(() => {
    if (step !== 2 || !date) return undefined

    let cancelled = false

    getOccupiedSlots(date).then(({ data, error }) => {
      if (cancelled) return

      if (error) {
        setOccupiedSlots([])
        setSlotsStatus('error')
        setSlotsError(error)
        return
      }

      setOccupiedSlots(data)
      setSlotsStatus('ready')
    }).catch(() => {
      if (cancelled) return

      setOccupiedSlots([])
      setSlotsStatus('error')
      setSlotsError({
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível consultar a agenda. Verifique sua conexão e tente novamente.',
      })
    })

    return () => {
      cancelled = true
    }
  }, [step, date, slotsReloadKey])


  function scrollToCard() {
    requestAnimationFrame(() => {
      cardRef.current?.querySelector('[data-step-heading]')?.focus({
        preventScroll: true,
      })
      cardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  function handleSelectService(serviceId) {
    setSelectedServiceId(serviceId)
    setSelectedTime('')
    setSubmitError(null)
    setFieldErrors({})
  }

  function handleDateChange(nextDate) {
    setDate(nextDate)
    setSelectedTime('')
    setOccupiedSlots([])
    setSlotsError(null)
    setSlotsStatus(nextDate ? 'loading' : 'idle')
    setSubmitError(null)
  }

  function goToSchedule() {
    if (!selectedService) return

    if (!date) {
      setDate(getDefaultBookingDate())
    }

    setSlotsError(null)
    setSlotsStatus('loading')
    setStep(2)
    setSubmitError(null)
    scrollToCard()
  }

  function goToDetails() {
    if (!selectedTime || !selectedService) return

    setStep(3)
    setSubmitError(null)
    scrollToCard()
  }

  function goBack() {
    if (step === 3) {
      setStep(2)
      setSlotsError(null)
      setSlotsStatus('loading')
      setSubmitError(null)
      scrollToCard()
      return
    }

    setStep(1)
    setSubmitError(null)
    scrollToCard()
  }

  function chooseAnotherTime() {
    setSubmitError(null)
    setSelectedTime('')
    setSlotsReloadKey((key) => key + 1)
    setSlotsError(null)
    setSlotsStatus('loading')
    setStep(2)
    scrollToCard()
  }

  function retryServices() {
    setServicesStatus('loading')
    setServicesError(null)
    setSelectedServiceId('')
    setSelectedTime('')
    setServicesReloadKey((key) => key + 1)
  }

  function retrySlots() {
    setSlotsStatus('loading')
    setSlotsError(null)
    setSlotsReloadKey((key) => key + 1)
  }

  function chooseAnotherService() {
    setSubmitError(null)
    setSelectedServiceId('')
    setSelectedTime('')
    setServicesReloadKey((key) => key + 1)
    setStep(1)
    scrollToCard()
  }

  function handleChange(field, value) {
    setFormValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => {
      if (!current[field]) return current

      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitError(null)
  }

  function mapThrownSubmitError(error) {
    const message = String(error?.message ?? '').toLowerCase()
    const isNetworkError =
      error?.name === 'TypeError' ||
      message.includes('failed to fetch') ||
      message.includes('network') ||
      message.includes('load failed') ||
      message.includes('fetch')

    if (isNetworkError) {
      return {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.',
      }
    }

    return {
      code: 'SERVER_ERROR',
      message:
        'O servidor não conseguiu concluir o agendamento. Tente novamente em instantes.',
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting || submitLockRef.current) return

    if (requiresVisitor) {
      setSubmitError({
        code: 'AUTHENTICATED_VISITOR',
        message:
          'Você está logada. Saia da conta para enviar uma solicitação como cliente ou abra este link em uma janela anônima.',
      })
      return
    }

    if (!selectedService || !date || !selectedTime) {
      setSubmitError({
        code: 'VALIDATION_ERROR',
        message:
          'Volte ao passo anterior e confirme o serviço, a data e o horário.',
      })
      return
    }

    if (formValues.website?.trim()) {
      setSubmitError({
        code: 'BOT_DETECTED',
        message:
          'Não foi possível concluir o agendamento. Tente novamente em instantes.',
      })
      return
    }

    const nextErrors = validateForm(formValues)

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      const firstField = Object.keys(nextErrors)[0]
      requestAnimationFrame(() => {
        document.getElementById(FIELD_IDS[firstField])?.focus()
      })
      return
    }

    const guardError = getBookingGuardError()

    if (guardError) {
      setSubmitError(guardError)
      return
    }

    setFieldErrors({})
    setSubmitError(null)
    submitLockRef.current = true
    setIsSubmitting(true)

    try {
      const { data, error } = await createAppointment({
        serviceId: selectedService.id,
        appointmentDate: date,
        startTime: selectedTime,
        customerName: formValues.customerName,
        customerPhone: formValues.customerPhone,
        notes: formValues.notes,
      })

      if (error) {
        setSubmitError(error)
        return
      }

      recordBookingSubmission()
      setAppointment(data)
      setStep(4)
      scrollToCard()
    } catch (error) {
      setSubmitError(mapThrownSubmitError(error))
    } finally {
      submitLockRef.current = false
      setIsSubmitting(false)
    }
  }

  function resetFlow() {
    setStep(1)
    setSelectedServiceId('')
    setDate('')
    setSelectedTime('')
    setOccupiedSlots([])
    setSlotsStatus('idle')
    setSlotsError(null)
    setFormValues(EMPTY_FORM)
    setFieldErrors({})
    setSubmitError(null)
    setAppointment(null)
    scrollToCard()
  }

  return (
    <section
      id="agendar"
      className="border-t border-sand/60 bg-cream py-20 sm:py-24"
    >
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-3 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            Agendamento online
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance text-ink sm:text-5xl">
            Escolha seu ritual.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted">
            Serviço, data e horário em um fluxo simples. A clínica confirma seu
            atendimento pelo telefone ou WhatsApp.
          </p>
        </div>

        {requiresVisitor && (
          <div
            role="status"
            className="mx-auto mt-8 flex max-w-5xl flex-col gap-3 rounded-2xl border border-gold/40 bg-gold-soft/40 p-4 text-sm text-emerald-deep sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="leading-relaxed">
              Você está logada. Para fazer uma solicitação como cliente, saia
              da conta ou abra este link em uma janela anônima.
            </p>
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-emerald-deep bg-white px-4 text-xs font-medium text-emerald-deep transition-colors hover:bg-cream"
            >
              Sair da conta
            </button>
          </div>
        )}

        <div
          ref={cardRef}
          className="mx-auto mt-10 max-w-5xl scroll-mt-24 rounded-[2rem] border border-sand/80 bg-ivory p-4 shadow-[0_30px_80px_-60px_rgba(15,76,66,0.5)] sm:p-7 lg:p-9"
        >
          <p className="sr-only" aria-live="polite">
            {step === 4
              ? 'Solicitação de agendamento enviada.'
              : `Etapa ${step} de 3`}
          </p>

          {step === 4 && appointment && selectedService ? (
            <BookingConfirmation
              appointment={appointment}
              service={selectedService}
              onReset={resetFlow}
            />
          ) : (
            <>
              <StepIndicator currentStep={step} />

              <div className="mt-7 border-t border-sand/70 pt-7">
                {step === 1 && (
                  <ServiceStep
                    services={services}
                    status={servicesStatus}
                    error={servicesError}
                    selectedServiceId={selectedServiceId}
                    onSelect={handleSelectService}
                    onRetry={retryServices}
                    onContinue={goToSchedule}
                  />
                )}

                {step === 2 && selectedService && (
                  <ScheduleStep
                    service={selectedService}
                    date={date}
                    minDate={dateRange.min}
                    maxDate={dateRange.max}
                    occupiedSlots={occupiedSlots}
                    slotsStatus={slotsStatus}
                    slotsError={slotsError}
                    selectedTime={selectedTime}
                    onDateChange={handleDateChange}
                    onSelectTime={setSelectedTime}
                    onRetry={retrySlots}
                    onBack={goBack}
                    onContinue={goToDetails}
                  />
                )}

                {step === 3 && selectedService && (
                  <DetailsStep
                    service={selectedService}
                    date={date}
                    startTime={selectedTime}
                    values={formValues}
                    errors={fieldErrors}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                    onBack={goBack}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                    onChooseAnotherTime={chooseAnotherTime}
                    onChooseAnotherService={chooseAnotherService}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
