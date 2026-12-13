import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarX2,
  Clock,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { formatDateLong, formatDuration, formatPrice } from '../../lib/format'
import {
  buildTimeSlots,
  getBusinessHours,
  getClinicNow,
} from '../../lib/booking'

function SlotsSkeleton() {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <div
          key={index}
          className="h-14 animate-pulse rounded-xl border border-sand/60 bg-cream"
        />
      ))}
    </div>
  )
}

export default function ScheduleStep({
  service,
  date,
  minDate,
  maxDate,
  occupiedSlots,
  slotsStatus,
  slotsError,
  selectedTime,
  onDateChange,
  onSelectTime,
  onRetry,
  onBack,
  onContinue,
}) {
  if (!service) return null

  const slots = buildTimeSlots({
    date,
    durationMinutes: service.duration_minutes,
    occupiedSlots,
  })

  const isClosed = Boolean(date) && !getBusinessHours(date)
  const isToday = date === getClinicNow().date
  const hasValidSelection = slots.some(
    (slot) => slot.time === selectedTime && !slot.isBlocked,
  )
  const hasNoFreeSlots =
    slots.length > 0 && slots.every((slot) => slot.isBlocked)

  return (
    <div>
      <div>
        <p className="text-[0.65rem] font-medium tracking-[0.2em] text-gold uppercase">
          Etapa 2 de 3
        </p>
        <h3
          className="mt-2 font-display text-3xl text-ink sm:text-4xl"
          data-step-heading
          tabIndex={-1}
        >
          Escolha a data e o horário
        </h3>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          A agenda respeita a duração integral do serviço. Horários que
          colidem com outro atendimento aparecem indisponíveis.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-sand/70 bg-cream/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-ink">
          <Sparkles className="size-4 text-emerald-deep" aria-hidden="true" />
          {service.name}
        </span>
        <span className="text-xs text-muted">
          {formatDuration(service.duration_minutes)} ·{' '}
          <span className="font-medium text-emerald-deep">
            {formatPrice(service.price)}
          </span>
        </span>
      </div>

      <div className="mt-6 max-w-sm">
        <label
          htmlFor="booking-date"
          className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
        >
          Data desejada
        </label>
        <div className="relative mt-2">
          <input
            id="booking-date"
            type="date"
            value={date}
            min={minDate}
            max={maxDate}
            onChange={(event) => onDateChange(event.target.value)}
            aria-describedby="booking-date-help"
            required
            className="min-h-12 w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink [color-scheme:light] focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none"
          />
        </div>
        <p id="booking-date-help" className="mt-2 text-xs leading-relaxed text-muted">
          Atendemos de segunda a sexta, 09h–19h; sábado, 09h–14h. Agende com
          pelo menos 4h de antecedência.
        </p>
        {date && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-deep">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDateLong(date)}
          </p>
        )}
      </div>

      <div className="mt-8" aria-busy={slotsStatus === 'loading'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-xl text-ink">Horários</h4>
          <span className="flex items-center gap-1.5 text-[0.65rem] text-muted">
            <Clock className="size-3" aria-hidden="true" />
            intervalo de 30 min
          </span>
        </div>

        {slotsStatus === 'loading' && (
          <div>
            <SlotsSkeleton />
            <p className="mt-3 flex items-center gap-2 text-xs text-muted">
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              Consultando a agenda...
            </p>
          </div>
        )}

        {slotsStatus === 'error' && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Não foi possível consultar a agenda.</p>
                <p className="mt-1 text-red-700/90">
                  {slotsError?.message ?? 'Tente novamente em instantes.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        )}

        {slotsStatus !== 'loading' && slotsStatus !== 'error' && (
          <>
            {!date && (
              <p className="mt-4 rounded-xl border border-sand bg-cream/70 px-4 py-3 text-sm text-muted">
                Escolha uma data para ver os horários disponíveis.
              </p>
            )}

            {date && isClosed && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold-soft/40 p-4 text-sm text-emerald-deep">
                <CalendarX2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  A clínica não atende aos domingos. Escolha outra data para
                  continuar.
                </p>
              </div>
            )}

            {date && !isClosed && slots.length === 0 && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-sand bg-cream/70 p-4 text-sm text-muted">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  {isToday
                    ? 'Não há mais horários para hoje respeitando a antecedência mínima de 4h. Escolha outra data.'
                    : 'Não há horários disponíveis nesta data. Escolha outro dia.'}
                </p>
              </div>
            )}

            {date && !isClosed && slots.length > 0 && (
              <>
                {hasNoFreeSlots && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold-soft/40 p-4 text-sm text-emerald-deep"
                  >
                    <CalendarX2
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p>
                      Sem horários livres neste dia. Escolha outra data para
                      continuar.
                    </p>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {slots.map((slot) => {
                    const isSelected = selectedTime === slot.time

                    return (
                      <button
                        key={slot.time}
                        type="button"
                        data-slot-time={slot.time}
                        data-slot-blocked={slot.isBlocked}
                        disabled={slot.isBlocked}
                        aria-pressed={isSelected}
                        aria-label={`${slot.time} — ${
                          slot.isBlocked ? 'indisponível' : 'disponível'
                        }`}
                        title={
                          slot.isBlocked
                            ? 'Horário indisponível para a duração deste serviço'
                            : `Reservar às ${slot.time}`
                        }
                        onClick={() => onSelectTime(slot.time)}
                        className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 transition-colors ${
                          slot.isBlocked
                            ? 'cursor-not-allowed border-sand/60 bg-cream text-muted/50'
                            : isSelected
                              ? 'border-emerald-deep bg-emerald-deep text-ivory shadow-sm'
                              : 'border-sand bg-white text-ink hover:border-emerald-mid/40 hover:bg-emerald-soft/30'
                        }`}
                      >
                        <span
                          className={`text-sm font-medium ${
                            slot.isBlocked ? 'line-through' : ''
                          }`}
                        >
                          {slot.time}
                        </span>
                        <span
                          className={`mt-0.5 text-[0.55rem] tracking-[0.12em] uppercase ${
                            slot.isBlocked
                              ? 'text-muted/50'
                              : isSelected
                                ? 'text-ivory/70'
                                : 'text-muted/70'
                          }`}
                        >
                          {slot.isBlocked ? 'Ocupado' : 'Livre'}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-[0.65rem] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full border border-sand bg-white" aria-hidden="true" />
                    Disponível
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-cream ring-1 ring-sand" aria-hidden="true" />
                    Ocupado ou em conflito
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-sand/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-white px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream sm:w-auto"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={!hasValidSelection || isClosed}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          Continuar
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
