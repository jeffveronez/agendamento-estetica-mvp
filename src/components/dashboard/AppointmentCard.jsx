import { useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  LoaderCircle,
  Phone,
  UserX,
  X,
} from 'lucide-react'
import {
  formatDateLong,
  formatDuration,
  formatPrice,
} from '../../lib/format'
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

function normalizePhone(value) {
  const raw = String(value ?? '').replace(/\D/g, '').replace(/^0+/, '')

  if (raw.length < 10) return null

  if (raw.length >= 12) {
    if (!raw.startsWith('55')) return null

    const national = raw.slice(2)
    return national.length === 10 || national.length === 11 ? raw : null
  }

  return `55${raw}`
}

function buildWhatsAppUrl(appointment, serviceName) {
  const phone = normalizePhone(appointment.customer_phone)
  if (!phone) return null

  const customerName = appointment.customer_name?.trim() || 'tudo bem'
  const service = serviceName || 'seu atendimento'
  const date = formatDateLong(appointment.appointment_date) || 'data combinada'
  const time = formatTime(appointment.start_time)
  const message = `Olá, ${customerName}! Aqui é da clínica. Seu horário de ${service} no dia ${date} às ${time} está confirmado. Qualquer imprevisto, me avisa por aqui.`

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

function WhatsAppIcon({ className = 'size-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.693.247-1.287.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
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
  const whatsappUrl = buildWhatsAppUrl(appointment, service?.name)
  const phone = normalizePhone(appointment.customer_phone)
  const telUrl = phone ? `tel:+${phone}` : null
  const [isConfirmationPromptDismissed, setIsConfirmationPromptDismissed] =
    useState(false)
  const showConfirmationPrompt =
    !isConfirmationPromptDismissed &&
    appointment.status === 'confirmed' &&
    feedback?.type === 'success' &&
    Boolean(whatsappUrl || telUrl)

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

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {whatsappUrl ? (
                <>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Enviar confirmação pelo WhatsApp para ${appointment.customer_name}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#1fb85a] bg-[#25D366] px-3.5 text-xs font-semibold text-[#073b2b] transition-colors hover:bg-[#20c25e]"
                  >
                    <WhatsAppIcon />
                    WhatsApp
                  </a>
                  <span className="text-xs break-all text-muted">
                    {appointment.customer_phone}
                  </span>
                </>
              ) : (
                <p className="text-xs text-muted">
                  {appointment.customer_phone || 'Telefone não informado'}
                </p>
              )}

              {telUrl && (
                <a
                  href={telUrl}
                  aria-label={`Ligar para ${appointment.customer_name}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-sand bg-white px-3 text-xs font-medium text-ink transition-colors hover:bg-cream"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  Ligar
                </a>
              )}
            </div>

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

      {showConfirmationPrompt && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-2xl border border-emerald-soft bg-emerald-soft/40 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-emerald-deep">
                Agendamento confirmado. Avisar a cliente?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Envie a mensagem pronta ou ligue para ela.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsConfirmationPromptDismissed(true)}
              aria-label="Dispensar aviso de confirmação"
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium text-emerald-deep transition-colors hover:bg-white/60"
            >
              <X className="size-3.5" aria-hidden="true" />
              Dispensar
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Enviar confirmação pelo WhatsApp para ${appointment.customer_name}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#1fb85a] bg-[#25D366] px-3.5 text-xs font-semibold text-[#073b2b] transition-colors hover:bg-[#20c25e]"
              >
                <WhatsAppIcon />
                Enviar WhatsApp
              </a>
            )}
            {telUrl && (
              <a
                href={telUrl}
                aria-label={`Ligar para ${appointment.customer_name}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 text-xs font-medium text-ink transition-colors hover:bg-cream"
              >
                <Phone className="size-3.5" aria-hidden="true" />
                Ligar
              </a>
            )}
          </div>
        </div>
      )}

      {feedback && !(showConfirmationPrompt && feedback.type === 'success') && (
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
