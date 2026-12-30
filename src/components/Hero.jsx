import { useEffect, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Clock,
  Sparkles,
  Star,
} from 'lucide-react'
import { listActiveServices } from '../lib/appointments'
import { formatClinicText, getProfessionalInitials } from '../lib/clinicContent'
import { useClinicContent } from '../lib/currentClinic'
import { formatDuration, formatPrice } from '../lib/format'
import ClinicImage from './ClinicImage'

const timeSlots = [
  { time: '09:00', isAvailable: true },
  { time: '11:00', isAvailable: false },
  { time: '14:30', isAvailable: true },
]

const DEFAULT_HERO_IMAGE = '/images/hero.webp'

function BookingPreview({
  professional,
  professionalInitials,
  showModelSocialProof = false,
}) {
  const professionalName = String(professional?.name ?? '').trim()
  const professionalRole = String(professional?.role ?? '').trim()
  const [service, setService] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false

    listActiveServices()
      .then(({ data, error }) => {
        if (cancelled) return

        setService(error ? null : (data[0] ?? null))
        setStatus(error ? 'error' : 'ready')
      })
      .catch(() => {
        if (cancelled) return
        setService(null)
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [])

  const serviceName =
    service?.name ??
    (status === 'loading' ? 'Carregando serviço...' : 'Serviço da clínica')
  const durationLabel = service
    ? formatDuration(service.duration_minutes)
    : '—'
  const priceLabel = service ? formatPrice(service.price) : '—'

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-sm lg:max-w-md">
      <div
        className="absolute -inset-8 rounded-[3rem] bg-linear-to-br from-emerald-soft via-gold-soft/60 to-transparent blur-2xl"
        aria-hidden="true"
      />

      <div className="relative rounded-[2rem] border border-white/80 bg-white/55 p-3 shadow-[0_35px_90px_-45px_rgba(15,76,66,0.55)] backdrop-blur-sm">
        <div className="rounded-[1.6rem] border border-sand/70 bg-ivory p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.65rem] font-medium tracking-[0.22em] text-muted uppercase">
              Exemplo de solicitação
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/60 px-2.5 py-1 text-[0.65rem] font-medium text-emerald-deep">
              <Clock className="size-3" aria-hidden="true" />
              Aguardando confirmação
            </span>
          </div>

          <div className="mt-7 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-wide text-muted">
                Data e horário ilustrativos
              </p>
              <p className="mt-2 font-display text-5xl leading-none text-ink">
                14:30
              </p>
            </div>
            <span className="rounded-full border border-emerald-soft bg-emerald-soft/50 px-3 py-1 text-xs text-emerald-deep">
              {durationLabel}
            </span>
          </div>

          <div className="mt-7 flex items-start gap-3 rounded-2xl border border-sand/60 bg-cream/80 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ivory text-emerald-deep shadow-sm">
              <Sparkles className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">
                {serviceName}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Protocolo personalizado
              </p>
            </div>
            <p className="font-display text-lg text-emerald-deep">
              {priceLabel}
            </p>
          </div>

          {professionalName && (
            <div className="mt-5 flex items-center gap-3 border-t border-sand/70 pt-5">
              <span className="flex size-9 items-center justify-center rounded-full bg-emerald-deep text-[0.7rem] font-medium text-ivory">
                {professionalInitials}
              </span>
              <div className="flex-1">
                <p className="text-xs font-medium text-ink">
                  {professionalName}
                </p>
                {professionalRole && (
                  <p className="text-[0.7rem] text-muted">
                    {professionalRole}
                  </p>
                )}
              </div>
              <BadgeCheck className="size-4 text-gold" aria-hidden="true" />
            </div>
          )}

          <div className="mt-5 border-t border-sand/70 pt-5">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-medium tracking-[0.18em] text-muted uppercase">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Horários ilustrativos
              </p>
              <span className="text-[0.6rem] text-muted">3 opções</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {timeSlots.map((slot) => (
                <div
                  key={slot.time}
                  className={`rounded-lg border px-2 py-2 text-center ${
                    slot.isAvailable
                      ? 'border-emerald-soft bg-emerald-soft/40 text-emerald-deep'
                      : 'border-sand/70 bg-cream text-muted/60'
                  }`}
                >
                  <span
                    className={`block text-xs font-medium ${
                      slot.isAvailable ? '' : 'line-through'
                    }`}
                  >
                    {slot.time}
                  </span>
                  <span className="mt-0.5 block text-[0.55rem] tracking-wide uppercase">
                    {slot.isAvailable ? 'Livre' : 'Ocupado'}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[0.6rem] leading-relaxed text-muted">
              Horários ocupados são bloqueados automaticamente.
            </p>
          </div>
        </div>
      </div>

      {showModelSocialProof && (
        <div className="absolute -top-4 -right-2 hidden items-center gap-2 rounded-2xl border border-sand bg-ivory px-3.5 py-2.5 shadow-lg shadow-emerald-deep/5 sm:flex">
          <Star className="size-3.5 fill-gold text-gold" aria-hidden="true" />
          <span className="text-sm font-medium text-ink">4,9</span>
          <span className="text-[0.65rem] text-muted">320 avaliações</span>
        </div>
      )}
    </div>
  )
}

export default function Hero() {
  const content = useClinicContent()
  const isModelClinic = content.isModelClinic === true
  const professional = content.professional ?? { name: '', role: '' }
  const professionalInitials = getProfessionalInitials(content)
  const heroTitle = formatClinicText(content.hero.title, content)
  const heroDescription = formatClinicText(content.hero.description, content)
  const heroHighlight = content.hero.titleHighlight
  const heroHighlightIndex = heroHighlight
    ? heroTitle.indexOf(heroHighlight)
    : -1

  return (
    <section id="inicio" className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <ClinicImage
          src={content.images?.hero}
          fallbackSrc={DEFAULT_HERO_IMAGE}
          alt=""
          fallbackAlt=""
          wrapperClassName="absolute inset-0"
          className="h-full w-full object-cover object-center"
          fallback={null}
        />
        <div className="absolute inset-0 bg-cream/45" />
        <div className="absolute inset-0 bg-linear-to-r from-cream via-cream/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-cream to-transparent" />
      </div>

      <div
        className="absolute -top-40 -right-24 size-[34rem] rounded-full bg-emerald-soft/60 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute top-24 -left-32 size-96 rounded-full bg-gold-soft/40 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page relative grid gap-16 pt-14 pb-24 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:pt-24 lg:pb-32">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ivory/80 px-4 py-2 text-[0.65rem] font-medium tracking-[0.2em] text-emerald-deep uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {content.tagline}
          </span>

          <h1 className="mt-7 font-display text-[2.9rem] leading-[1.02] font-medium tracking-tight text-balance text-ink sm:text-6xl lg:text-[4.25rem]">
            {heroHighlightIndex >= 0 ? (
              <>
                {heroTitle.slice(0, heroHighlightIndex)}
                <span className="text-emerald-mid italic">{heroHighlight}</span>
                {heroTitle.slice(heroHighlightIndex + heroHighlight.length)}
              </>
            ) : (
              heroTitle
            )}
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted">
            {heroDescription}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#agendar"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3.5 text-sm font-medium text-ivory shadow-lg shadow-emerald-deep/15 transition-colors hover:bg-emerald-mid"
            >
              <CalendarDays
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {content.hero.primaryCta}
            </a>
            <a
              href="#servicos"
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-sand bg-ivory/70 px-6 py-3.5 text-sm font-medium text-ink transition-colors hover:border-emerald-mid/30 hover:bg-ivory"
            >
              {content.hero.secondaryCta}
              <ArrowRight
                className="size-4 text-emerald-deep transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          {isModelClinic && (
            <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-sand/80 border-t border-sand/80 pt-7">
              <div className="pr-4">
                <dt className="text-[0.65rem] tracking-wide text-muted uppercase">
                  Desde 2018
                </dt>
                <dd className="mt-1 font-display text-3xl text-ink">8+</dd>
                <p className="text-[0.7rem] text-muted">anos de cuidado</p>
              </div>
              <div className="px-4">
                <dt className="text-[0.65rem] tracking-wide text-muted uppercase">
                  Experiência
                </dt>
                <dd className="mt-1 font-display text-3xl text-ink">1,2k</dd>
                <p className="text-[0.7rem] text-muted">clientes atendidas</p>
              </div>
              <div className="pl-4">
                <dt className="text-[0.65rem] tracking-wide text-muted uppercase">
                  Avaliação
                </dt>
                <dd className="mt-1 flex items-baseline gap-1 font-display text-3xl text-ink">
                  4,9
                  <Star
                    className="size-3.5 shrink-0 translate-y-[-2px] fill-gold text-gold"
                    aria-hidden="true"
                  />
                </dd>
                <p className="text-[0.7rem] text-muted">média das clientes</p>
              </div>
            </dl>
          )}
        </div>

        <ClinicImage
          src={content.images?.hero}
          alt={`Ambiente da ${content.name}`}
          wrapperClassName="relative mx-auto w-full min-w-0 max-w-sm overflow-hidden rounded-[2rem] border border-white/80 bg-white/55 p-2 shadow-[0_35px_90px_-45px_rgba(15,76,66,0.55)] backdrop-blur-sm lg:max-w-md"
          className="aspect-[4/5] w-full rounded-[1.6rem] object-cover"
          fallback={
            <BookingPreview
              professional={professional}
              professionalInitials={professionalInitials}
              showModelSocialProof={isModelClinic}
            />
          }
        />
      </div>
    </section>
  )
}
