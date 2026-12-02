import { useEffect, useRef, useState } from 'react'
import {
  createAppointment,
  getOccupiedSlots,
  listActiveServices,
} from '../../lib/appointments'
import { getBookingDateRange, getDefaultBookingDate } from '../../lib/booking'
import BookingConfirmation from './BookingConfirmation'
import DetailsStep from './DetailsStep'
import ScheduleStep from './ScheduleStep'
import ServiceStep from './ServiceStep'
import StepIndicator from './StepIndicator'

const EMPTY_FORM = {
  customerName: '',
  customerPhone: '',
  notes: '',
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

  if (phone.length < 8 || phone.length > 30) {
    errors.customerPhone = 'Informe um telefone válido com DDD.'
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

export default function BookingSection() {
  const [step, setStep] = useState(1)
  const [services, setServices] = useState([])
  const [servicesStatus, setServicesStatus] = useState('loading')
  const [servicesError, setServicesError] = useState(null)
  const [servicesReloadKey, setServicesReloadKey] = useState(0)
  const [selectedServiceId, setSelectedServiceId] = useState('')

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

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    if (!selectedService || !date || !selectedTime) {
      setSubmitError({
        code: 'VALIDATION_ERROR',
        message:
          'Volte ao passo anterior e confirme o serviço, a data e o horário.',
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

    setFieldErrors({})
    setSubmitError(null)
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

      setAppointment(data)
      setStep(4)
      scrollToCard()
    } catch {
      setSubmitError({
        code: 'DATABASE_ERROR',
        message:
          'Não foi possível concluir o agendamento agora. Tente novamente em instantes.',
      })
    } finally {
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
