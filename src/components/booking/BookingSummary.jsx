import { CalendarDays } from 'lucide-react'
import { formatDateLong, formatDuration, formatPrice } from '../../lib/format'
import { formatTimeRange } from '../../lib/booking'

export default function BookingSummary({
  service,
  date,
  startTime,
  customerName,
  customerPhone,
  notes,
  className = '',
}) {
  if (!service) return null

  return (
    <aside
      className={`rounded-2xl border border-sand/80 bg-cream/70 p-5 ${className}`}
      aria-label="Resumo do agendamento"
    >
      <div className="flex items-center gap-2 text-emerald-deep">
        <CalendarDays className="size-4" aria-hidden="true" />
        <h4 className="text-[0.65rem] font-medium tracking-[0.18em] uppercase">
          Resumo
        </h4>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted">Serviço</dt>
          <dd className="text-right font-medium break-words text-ink">
            {service.name}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted">Data</dt>
          <dd className="text-right text-ink">{formatDateLong(date)}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted">Horário</dt>
          <dd className="text-right text-ink">
            {formatTimeRange(startTime, service.duration_minutes)}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted">Duração</dt>
          <dd className="text-right text-ink">
            {formatDuration(service.duration_minutes)}
          </dd>
        </div>
        <div className="flex items-end justify-between gap-4 border-t border-sand/80 pt-3">
          <dt className="text-muted">Total</dt>
          <dd className="font-display text-xl text-emerald-deep">
            {formatPrice(service.price)}
          </dd>
        </div>
      </dl>

      {customerName && (
        <div className="mt-4 space-y-2 border-t border-sand/80 pt-4 text-xs leading-relaxed text-muted">
          <p>
            <span className="font-medium text-ink">{customerName}</span>
            {customerPhone ? ` · ${customerPhone}` : ''}
          </p>
          {notes && (
            <p>
              <span className="font-medium text-ink">Observações:</span>{' '}
              <span className="break-words">{notes}</span>
            </p>
          )}
        </div>
      )}
    </aside>
  )
}
