import { LoaderCircle, Lock, Unlock } from 'lucide-react'

function formatTime(value) {
  return typeof value === 'string' ? value.slice(0, 5) : '—'
}

export default function ScheduleBlockCard({ block, isRemoving, onRemove }) {
  const label = block.reason || 'Horário bloqueado'

  return (
    <article className="rounded-2xl border border-dashed border-gold/40 bg-gold-soft/20 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="w-14 shrink-0 border-r border-gold/30 pr-4 sm:w-16">
            <p className="font-display text-2xl leading-none text-ink">
              {formatTime(block.start_time)}
            </p>
            <p className="mt-1.5 text-[0.65rem] leading-tight text-muted">
              até {formatTime(block.end_time)}
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft/60 px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.12em] text-emerald-deep uppercase">
              <Lock className="size-3" aria-hidden="true" />
              Bloqueado
            </span>
            <h3 className="mt-2 text-sm font-medium break-words text-ink">
              {label}
            </h3>
            <p className="mt-1 text-xs text-muted">
              Indisponível para novos agendamentos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(block.id)}
          disabled={isRemoving}
          aria-label={`Desbloquear ${label}`}
          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-gold/50 bg-white px-3.5 py-2 text-xs font-medium text-emerald-deep transition-colors hover:bg-gold-soft/40 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {isRemoving ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Unlock className="size-3.5" aria-hidden="true" />
          )}
          Desbloquear
        </button>
      </div>
    </article>
  )
}
