import { ArrowRight, CalendarDays, CheckCircle2, Info } from 'lucide-react'
import BookingSummary from './BookingSummary'
import { isSupabaseConfigured } from '../../lib/supabase'

export default function BookingConfirmation({ appointment, service, onReset }) {
  const bookingCode = appointment?.id
    ? appointment.id.startsWith('demo-')
      ? `DEMO-${appointment.id.split('-').pop().toUpperCase()}`
      : appointment.id.replace(/-/g, '').slice(0, 8).toUpperCase()
    : ''

  return (
    <div
      className="px-1 py-4 text-center sm:px-6"
      role="status"
      aria-live="polite"
    >
      <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-emerald-soft bg-emerald-soft/60 text-emerald-deep">
        <CheckCircle2
          className="size-8"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </span>

      <p className="mt-6 text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
        Agendamento solicitado
      </p>
      <h3 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
        Seu pedido foi enviado.
      </h3>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
        Recebemos sua solicitação. A clínica vai confirmar o horário pelo
        telefone ou WhatsApp informado. Você não precisa enviar nada agora.
      </p>

      <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft/50 px-3.5 py-1.5 text-xs font-medium text-emerald-deep">
        <CalendarDays className="size-3.5" aria-hidden="true" />
        Aguardando confirmação
      </div>

      <div className="mx-auto mt-8 max-w-xl text-left">
        <BookingSummary
          service={service}
          date={appointment.appointment_date}
          startTime={appointment.start_time}
          customerName={appointment.customer_name}
          customerPhone={appointment.customer_phone}
          notes={appointment.notes}
        />
      </div>

      {bookingCode && (
        <p className="mt-4 text-[0.7rem] text-muted">
          Código da solicitação:{' '}
          <span className="font-mono tracking-[0.12em] text-ink">
            {bookingCode}
          </span>
        </p>
      )}

      {!isSupabaseConfigured && (
        <div className="mx-auto mt-6 flex max-w-xl items-start gap-3 rounded-2xl border border-gold/30 bg-gold-soft/30 p-4 text-left text-xs leading-relaxed text-emerald-deep">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-medium">Modo demonstração.</span> Esta reserva
            existe apenas nesta sessão do navegador e não foi enviada para a
            clínica.
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid sm:w-auto"
        >
          Fazer outro agendamento
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
        <a
          href="#inicio"
          className="inline-flex w-full items-center justify-center rounded-full border border-sand bg-white px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream sm:w-auto"
        >
          Voltar ao início
        </a>
      </div>
    </div>
  )
}
