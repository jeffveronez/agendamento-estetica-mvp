import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react'
import { formatDuration, formatPrice } from '../../lib/format'
import ServiceImage from '../ServiceImage'

function ServiceSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="flex min-h-20 animate-pulse items-center gap-3 rounded-2xl border border-sand/70 bg-white/60 p-3 sm:gap-4 sm:p-4"
        >
          <div className="aspect-[16/10] w-20 shrink-0 rounded-xl bg-sand/70 sm:w-24" />
          <div className="min-w-0 flex-1">
            <div className="h-5 w-3/4 rounded bg-sand/70" />
            <div className="mt-2 h-3 w-1/2 rounded bg-sand/50" />
          </div>
          <div className="size-5 shrink-0 rounded-full bg-sand/60" />
        </div>
      ))}
    </div>
  )
}

export default function ServiceStep({
  services,
  status,
  error,
  selectedServiceId,
  onSelect,
  onRetry,
  onContinue,
}) {
  return (
    <div>
      <div>
        <p className="text-[0.65rem] font-medium tracking-[0.2em] text-gold uppercase">
          Etapa 1 de 3
        </p>
        <h3
          className="mt-2 font-display text-3xl text-ink sm:text-4xl"
          data-step-heading
          tabIndex={-1}
        >
          Escolha seu serviço
        </h3>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Cada protocolo tem duração e valor próprios. Selecione o cuidado que
          faz sentido para o seu momento.
        </p>
      </div>

      <div className="mt-6" aria-busy={status === 'loading'}>
        {status === 'loading' && <ServiceSkeleton />}

        {status === 'error' && (
          <div
            role="alert"
            className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Não foi possível carregar os serviços.</p>
                <p className="mt-1 text-red-700/90">
                  {error?.message ?? 'Tente novamente em instantes.'}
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

        {status === 'ready' && services.length === 0 && (
          <div className="rounded-2xl border border-sand bg-cream/70 p-6 text-center text-sm text-muted">
            Nenhum serviço disponível para agendamento no momento. Fale com a
            clínica para mais informações.
          </div>
        )}

        {status === 'ready' && services.length > 0 && (
          <fieldset>
            <legend className="sr-only">Selecione um serviço</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((service) => {
                const isSelected = service.id === selectedServiceId

                return (
                  <label
                    key={service.id}
                    data-service-id={service.id}
                    className={`flex min-h-20 cursor-pointer items-center gap-3 rounded-2xl border p-3 transition duration-200 focus-within:ring-2 focus-within:ring-gold/60 focus-within:ring-offset-2 sm:gap-4 sm:p-4 ${
                      isSelected
                        ? 'border-emerald-deep bg-emerald-soft/50 shadow-sm'
                        : 'border-sand/80 bg-white hover:-translate-y-0.5 hover:border-emerald-mid/30 hover:shadow-md hover:shadow-emerald-deep/5'
                    }`}
                  >
                    <input
                      type="radio"
                      name="booking-service"
                      value={service.id}
                      checked={isSelected}
                      onChange={() => onSelect(service.id)}
                      className="sr-only"
                    />

                    <ServiceImage
                      serviceName={service.name}
                      imageKey={service.image_key}
                      variant="thumbnail"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg leading-tight text-ink sm:text-xl">
                        {service.name}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1 text-sm text-muted">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {formatDuration(service.duration_minutes)}
                        </span>
                        <span className="font-display text-lg leading-none text-emerald-deep">
                          {formatPrice(service.price)}
                        </span>
                      </span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isSelected
                          ? 'border-emerald-deep bg-emerald-deep text-ivory'
                          : 'border-sand bg-white text-transparent'
                      }`}
                    >
                      <Check className="size-3" strokeWidth={2.5} />
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-sand/70 pt-6 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={onContinue}
          disabled={!selectedServiceId || status !== 'ready'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          Continuar
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      {status === 'loading' && (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          Carregando serviços...
        </p>
      )}
    </div>
  )
}
