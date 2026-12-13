import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Clock,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { listActiveServices } from '../lib/appointments'
import { formatDuration, formatPrice } from '../lib/format'

function ServiceCard({ service, onSelectService }) {
  return (
    <article className="group relative flex flex-col rounded-3xl border border-sand/80 bg-ivory p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-mid/25 hover:shadow-xl hover:shadow-emerald-deep/5">
      <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep transition-colors group-hover:bg-emerald-deep group-hover:text-ivory">
        <Sparkles className="size-5" strokeWidth={1.5} aria-hidden="true" />
      </span>

      <h3 className="mt-6 font-display text-2xl leading-tight text-ink">
        {service.name}
      </h3>

      <div className="flex-1" />

      <div className="mt-6 flex items-end justify-between gap-3 border-t border-sand/70 pt-4">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <Clock className="size-3.5" aria-hidden="true" />
          {formatDuration(service.duration_minutes)}
        </span>
        <span className="text-right">
          <span className="block text-[0.6rem] tracking-wide text-muted">
            a partir de
          </span>
          <span className="font-display text-xl text-emerald-deep">
            {formatPrice(service.price)}
          </span>
        </span>
      </div>

      <a
        href="#agendar"
        onClick={() => onSelectService?.(service.id)}
        className="mt-4 inline-flex items-center justify-between gap-2 text-xs font-medium text-emerald-deep"
      >
        Agendar este serviço
        <span className="flex size-7 items-center justify-center rounded-full border border-sand transition-colors group-hover:border-emerald-mid/30 group-hover:bg-emerald-soft">
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      </a>
    </article>
  )
}

function ServicesSkeleton() {
  return (
    <>
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-3xl border border-sand/70 bg-white/60 p-6"
          aria-hidden="true"
        >
          <div className="size-11 rounded-2xl bg-sand/70" />
          <div className="mt-7 h-6 w-3/4 rounded bg-sand/70" />
          <div className="mt-8 h-3 w-1/2 rounded bg-sand/50" />
          <div className="mt-4 h-10 w-full rounded bg-sand/40" />
        </div>
      ))}
    </>
  )
}

export default function Services({ onSelectService }) {
  const [services, setServices] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    listActiveServices()
      .then(({ data, error: loadError }) => {
        if (cancelled) return

        if (loadError) {
          setServices([])
          setError(loadError)
          setStatus('error')
          return
        }

        setServices(data)
        setError(null)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return

        setServices([])
        setError({
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível carregar os serviços. Verifique sua conexão e tente novamente.',
        })
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retry() {
    setStatus('loading')
    setError(null)
    setReloadKey((key) => key + 1)
  }

  return (
    <section
      id="servicos"
      className="border-y border-sand/60 bg-ivory py-20 sm:py-24"
    >
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-3 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
              <span className="h-px w-6 bg-gold" aria-hidden="true" />
              Nossos serviços
            </span>
            <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance text-ink sm:text-5xl">
              Protocolos para a sua pele, com tempo e atenção.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted lg:text-right">
            Cada sessão tem duração e valor definidos. Na agenda, o sistema
            reserva o tempo completo do procedimento — sem pressa e sem
            sobreposição de clientes.
          </p>
        </div>

        <div
          className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4"
          aria-busy={status === 'loading'}
        >
          {status === 'loading' && <ServicesSkeleton />}

          {status === 'error' && (
            <div
              role="alert"
              className="flex flex-col gap-4 rounded-3xl border border-red-200 bg-red-50/60 p-6 text-sm text-red-800 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between xl:col-span-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium">
                    {error?.message ?? 'Não foi possível carregar os serviços.'}
                  </p>
                  <p className="mt-1 leading-relaxed text-red-700/90">
                    Tente novamente em instantes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={retry}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          )}

          {status === 'ready' && services.length === 0 && (
            <div className="rounded-3xl border border-sand bg-cream/70 p-8 text-center text-sm leading-relaxed text-muted sm:col-span-2 xl:col-span-4">
              Nenhum serviço ativo disponível no momento. Fale com a clínica
              para conhecer as opções de atendimento.
            </div>
          )}

          {status === 'ready' &&
            services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onSelectService={onSelectService}
              />
            ))}
        </div>
      </div>
    </section>
  )
}
