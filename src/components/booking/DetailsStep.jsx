import { AlertCircle, ArrowLeft, LoaderCircle, Lock } from 'lucide-react'
import BookingSummary from './BookingSummary'
import { formatPhone } from '../../lib/phone'

const SCHEDULE_ERROR_CODES = new Set([
  'SLOT_CONFLICT',
  'MIN_ADVANCE',
  'OUTSIDE_BUSINESS_HOURS',
  'CLOSED_DAY',
  'DATE_OUT_OF_RANGE',
  'INVALID_DATE',
  'INVALID_TIME',
])

function fieldClasses(hasError) {
  return `w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none ${
    hasError ? 'border-red-300' : 'border-sand'
  }`
}

export default function DetailsStep({
  service,
  date,
  startTime,
  values,
  errors,
  onChange,
  onSubmit,
  onBack,
  isSubmitting,
  submitError,
  onChooseAnotherTime,
  onChooseAnotherService,
}) {
  const isScheduleError = submitError
    ? SCHEDULE_ERROR_CODES.has(submitError.code)
    : false
  const isServiceError = submitError?.code === 'SERVICE_NOT_FOUND'
  const isThrottleError = ['COOLDOWN', 'RATE_LIMITED'].includes(
    submitError?.code,
  )
  const isNetworkError = submitError?.code === 'NETWORK_ERROR'
  const isServerError = ['SERVER_ERROR', 'DATABASE_ERROR'].includes(
    submitError?.code,
  )
  const isAuthenticatedVisitor = submitError?.code === 'AUTHENTICATED_VISITOR'

  return (
    <div>
      <div>
        <p className="text-[0.65rem] font-medium tracking-[0.2em] text-gold uppercase">
          Etapa 3 de 3
        </p>
        <h3
          className="mt-2 font-display text-3xl text-ink sm:text-4xl"
          data-step-heading
          tabIndex={-1}
        >
          Seus dados e confirmação
        </h3>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Só precisamos do essencial para a clínica confirmar seu horário e
          preparar o seu atendimento.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]"
      >
        <div className="min-w-0">
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="customer-website">Não preencha este campo</label>
            <input
              id="customer-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.website ?? ''}
              onChange={(event) =>
                onChange('website', event.target.value)
              }
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-medium">
                    {submitError.code === 'SLOT_CONFLICT'
                      ? 'Esse horário acabou de ser reservado'
                      : isAuthenticatedVisitor
                        ? 'Conta logada'
                        : isThrottleError
                        ? 'Aguarde um momento'
                        : isNetworkError
                          ? 'Falha de conexão'
                          : isServerError
                            ? 'Falha no servidor'
                            : 'Não foi possível concluir o agendamento'}
                  </p>
                  <p className="mt-1 leading-relaxed text-red-700/90">
                    {submitError.message}
                  </p>
                </div>
              </div>
              {isScheduleError && (
                <button
                  type="button"
                  onClick={onChooseAnotherTime}
                  className="mt-3 inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
                >
                  Escolher outro horário
                </button>
              )}
              {isServiceError && (
                <button
                  type="button"
                  onClick={onChooseAnotherService}
                  className="mt-3 inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
                >
                  Escolher outro serviço
                </button>
              )}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label
                htmlFor="customer-name"
                className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
              >
                Nome completo <span className="text-gold">*</span>
              </label>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                value={values.customerName}
                onChange={(event) => onChange('customerName', event.target.value)}
                autoComplete="name"
                placeholder="Como podemos chamar você?"
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.customerName)}
                aria-describedby={
                  errors.customerName ? 'customer-name-error' : undefined
                }
                className={`mt-2 ${fieldClasses(Boolean(errors.customerName))}`}
              />
              {errors.customerName && (
                <p
                  id="customer-name-error"
                  className="mt-1.5 text-xs text-red-700"
                >
                  {errors.customerName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
              >
                Telefone / WhatsApp <span className="text-gold">*</span>
              </label>
              <input
                id="customer-phone"
                name="customerPhone"
                type="tel"
                inputMode="tel"
                value={values.customerPhone}
                onChange={(event) =>
                  onChange('customerPhone', formatPhone(event.target.value))
                }
                autoComplete="tel"
                placeholder="(11) 99999-0000"
                maxLength={15}
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.customerPhone)}
                aria-describedby={
                  errors.customerPhone
                    ? 'customer-phone-error'
                    : 'customer-phone-help'
                }
                className={`mt-2 ${fieldClasses(Boolean(errors.customerPhone))}`}
              />
              {errors.customerPhone ? (
                <p
                  id="customer-phone-error"
                  className="mt-1.5 text-xs text-red-700"
                >
                  {errors.customerPhone}
                </p>
              ) : (
                <p
                  id="customer-phone-help"
                  className="mt-1.5 text-[0.7rem] text-muted"
                >
                  Usamos apenas para confirmar o seu horário.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="customer-notes"
                  className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                >
                  Observações <span className="text-muted/70">(opcional)</span>
                </label>
                <span className="text-[0.65rem] text-muted/70">
                  {values.notes.length}/1000
                </span>
              </div>
              <textarea
                id="customer-notes"
                name="notes"
                rows={3}
                maxLength={1000}
                value={values.notes}
                onChange={(event) => onChange('notes', event.target.value)}
                placeholder="Alguma preferência, alergia ou informação que ajude no seu atendimento?"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.notes)}
                aria-describedby={errors.notes ? 'customer-notes-error' : undefined}
                className={`mt-2 resize-none ${fieldClasses(Boolean(errors.notes))}`}
              />
              {errors.notes && (
                <p
                  id="customer-notes-error"
                  className="mt-1.5 text-xs text-red-700"
                >
                  {errors.notes}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <p>
              Seus dados são usados somente para este agendamento. Nada é
              compartilhado com terceiros.
            </p>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-sand/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onBack}
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-white px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream disabled:opacity-50 sm:w-auto"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Confirmando...
                </>
              ) : (
                'Confirmar agendamento'
              )}
            </button>
          </div>
        </div>

        <BookingSummary
          service={service}
          date={date}
          startTime={startTime}
          className="order-first h-fit min-w-0 lg:order-2 lg:sticky lg:top-28"
        />
      </form>
    </div>
  )
}
