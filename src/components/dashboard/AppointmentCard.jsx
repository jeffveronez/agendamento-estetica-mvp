import {
  AlertCircle,
  Check,
  CheckCircle2,
  LoaderCircle,
  UserX,
  X,
} from 'lucide-react'
import { formatDuration, formatPrice } from '../../lib/format'
import StatusBadge from './StatusBadge'

const ACTIONS_BY_STATUS = {
  pending: [
    {
      status: 'confirmed',
      label: 'Confirmar',
      loadingLabel: 'Confirmando...',
      icon: Check,
      tone: 'primary',
    },
    {
      status: 'cancelled',
      label: 'Cancelar',
      loadingLabel: 'Cancelando...',
      icon: X,
      tone: 'danger',
    },
  ],
  confirmed: [
    {
      status: 'completed',
      label: 'Concluir',
      loadingLabel: 'Concluindo...',
      icon: Check,
      tone: 'primary',
    },
    {
      status: 'no_show',
      label: 'Não compareceu',
      loadingLabel: 'Registrando...',
      icon: UserX,
      tone: 'warning',
    },
    {
      status: 'cancelled',
      label: 'Cancelar',
      loadingLabel: 'Cancelando...',
      icon: X,
      tone: 'danger',
    },
  ],
}

function formatTime(value) {
  return typeof value === 'string' ? value.slice(0, 5) : '—'
}

function actionClasses(tone) {
  if (tone === 'danger') {
    return 'border-red-200 bg-white text-red-700 hover:bg-red-50'
  }

  if (tone === 'warning') {
    return 'border-gold/40 bg-gold-soft/40 text-emerald-deep hover:bg-gold-soft/70'
  }

  return 'border-emerald-deep bg-emerald-deep text-ivory hover:bg-emerald-mid'
}

export default function AppointmentCard({
  appointment,
  updatingId,
  updatingStatus,
  feedback,
  onUpdate,
}) {
  const actions = ACTIONS_BY_STATUS[appointment.status] ?? []
  const isRowUpdating = updatingId === appointment.id
  const isBusy = Boolean(updatingId)
  const service = appointment.service

  return (
    <article className="rounded-2xl border border-sand/80 bg-ivory p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="w-14 shrink-0 border-r border-sand/70 pr-4 sm:w-16">
            <p className="font-display text-2xl leading-none text-ink">
              {formatTime(appointment.start_time)}
            </p>
            <p className="mt-1.5 text-[0.65rem] leading-tight text-muted">
              até {formatTime(appointment.end_time)}
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-medium break-words text-ink">
                {appointment.customer_name}
              </h3>
              <StatusBadge status={appointment.status} />
            </div>

            <p className="mt-1 text-xs text-muted">
              {appointment.customer_phone}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-ink">
              {service?.name ?? 'Serviço não encontrado'}
              {service && (
                <span className="text-muted">
                  {' '}
                  · {formatDuration(service.duration_minutes)} ·{' '}
                  {formatPrice(service.price)}
                </span>
              )}
            </p>

            {appointment.notes && (
              <p className="mt-1.5 text-xs leading-relaxed break-words text-muted">
                “{appointment.notes}”
              </p>
            )}
          </div>
        </div>

        {actions.length > 0 && (
          <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col lg:items-stretch">
            {actions.map((action) => {
              const Icon = action.icon
              const isThisAction =
                isRowUpdating && updatingStatus === action.status

              return (
                <button
                  key={action.status}
                  type="button"
                  onClick={() => onUpdate(appointment.id, action.status)}
                  disabled={isBusy}
                  aria-label={`${action.label} agendamento de ${appointment.customer_name}`}
                  className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${actionClasses(action.tone)}`}
                >
                  {isThisAction ? (
                    <LoaderCircle
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Icon className="size-3.5" aria-hidden="true" />
                  )}
                  {isThisAction ? action.loadingLabel : action.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {feedback && (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50/70 text-red-700'
              : 'border-emerald-soft bg-emerald-soft/40 text-emerald-deep'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
          )}
          {feedback.message}
        </p>
      )}
    </article>
  )
}
