import { useState } from 'react'
import {
  AlertCircle,
  CalendarX2,
  LoaderCircle,
  Lock,
  X,
} from 'lucide-react'

const REASON_OPTIONS = ['Intervalo / Almoço', 'Manutenção']

const inputClasses =
  'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink [color-scheme:light] placeholder:text-muted/50 transition-colors focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none'

export default function ScheduleBlockForm({
  defaultDate,
  onCreate,
  onClose,
}) {
  const [blockDate, setBlockDate] = useState(defaultDate || '')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    if (!blockDate) {
      setError({ message: 'Escolha a data do bloqueio.' })
      return
    }

    if (!startTime || !endTime) {
      setError({ message: 'Informe os horários de início e fim.' })
      return
    }

    if (startTime >= endTime) {
      setError({ message: 'O horário final deve ser posterior ao inicial.' })
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const result = await onCreate({
        blockDate,
        startTime,
        endTime,
        reason,
      })

      if (result?.error) {
        setError(result.error)
      }
    } catch {
      setError({
        message: 'Não foi possível criar o bloqueio. Tente novamente.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 rounded-2xl border border-gold/40 bg-gold-soft/20 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
            <CalendarX2 className="size-3.5" aria-hidden="true" />
            Indisponibilidade
          </p>
          <h3 className="mt-2 font-display text-2xl text-ink">
            Bloquear horário
          </h3>
          <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted">
            O intervalo ficará ocupado no painel e indisponível para novas
            reservas no site.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Fechar formulário de bloqueio"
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

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="block-date"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Data
          </label>
          <input
            id="block-date"
            type="date"
            value={blockDate}
            onChange={(event) => setBlockDate(event.target.value)}
            disabled={isSubmitting}
            required
            className={`mt-2 min-h-11 ${inputClasses}`}
          />
        </div>

        <div>
          <label
            htmlFor="block-start"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Início
          </label>
          <input
            id="block-start"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            disabled={isSubmitting}
            required
            className={`mt-2 min-h-11 ${inputClasses}`}
          />
        </div>

        <div>
          <label
            htmlFor="block-end"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Fim
          </label>
          <input
            id="block-end"
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            disabled={isSubmitting}
            required
            className={`mt-2 min-h-11 ${inputClasses}`}
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="block-reason"
            className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase"
          >
            Motivo <span className="text-muted/70">(opcional)</span>
          </label>
          <span className="text-[0.65rem] text-muted/70">
            {reason.length}/200
          </span>
        </div>
        <input
          id="block-reason"
          type="text"
          maxLength={200}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          disabled={isSubmitting}
          placeholder="Ex.: Intervalo / Almoço"
          className={`mt-2 ${inputClasses}`}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {REASON_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setReason(option)}
              disabled={isSubmitting}
              className={`rounded-full border px-3 py-1.5 text-[0.65rem] transition-colors ${
                reason === option
                  ? 'border-emerald-deep bg-emerald-deep text-ivory'
                  : 'border-sand bg-white text-muted hover:border-emerald-mid/30 hover:text-ink'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gold/30 pt-4 sm:flex-row sm:items-center sm:justify-end">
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
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {isSubmitting ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Lock className="size-3.5" aria-hidden="true" />
          )}
          {isSubmitting ? 'Bloqueando...' : 'Bloquear horário'}
        </button>
      </div>
    </form>
  )
}
