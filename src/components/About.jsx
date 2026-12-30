import { useEffect, useRef, useState } from 'react'
import { Check, Clock, Quote, UserCheck } from 'lucide-react'
import ClinicImage from './ClinicImage'
import { formatClinicText, getProfessionalInitials } from '../lib/clinicContent'
import { useClinicContent } from '../lib/currentClinic'

const highlights = [
  {
    title: 'Protocolos personalizados',
    description: 'Avaliação individual antes de cada sessão, com plano sob medida.',
  },
  {
    title: 'Ambiente reservado',
    description: 'Atendimento privativo e acolhedor, sem salas compartilhadas.',
  },
  {
    title: 'Produtos profissionais',
    description: 'Ativos selecionados e técnicas seguras para cada tipo de pele.',
  },
]

const DEFAULT_ABOUT_IMAGE = '/images/sobre.webp'

function useNearViewport(rootMargin = '600px 0px') {
  const sentinelRef = useRef(null)
  const [isNear, setIsNear] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )

  useEffect(() => {
    if (isNear) return undefined

    const node = sentinelRef.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNear(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [isNear, rootMargin])

  return [sentinelRef, isNear]
}

function AboutQuoteCard({
  content,
  professional,
  professionalInitials,
  isModelClinic = false,
}) {
  const professionalName = String(professional?.name ?? '').trim()
  const professionalRole = String(professional?.role ?? '').trim()

  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-emerald-deep via-emerald-deep to-emerald-mid p-8 text-ivory sm:p-10">
      <div
        className="absolute -top-24 -right-24 size-72 rounded-full border border-white/10"
        aria-hidden="true"
      />
      <div
        className="absolute -top-12 -right-12 size-44 rounded-full border border-gold/20"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-20 -left-20 size-56 rounded-full bg-gold/5 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative">
        <Quote
          className="size-8 text-gold"
          strokeWidth={1.25}
          aria-hidden="true"
        />
        <blockquote className="mt-8 font-display text-3xl leading-[1.15] text-balance sm:text-4xl">
          {content.about.quote}
        </blockquote>
        <p className="mt-6 max-w-sm text-sm leading-relaxed text-emerald-soft/80">
          {content.about.quoteSupport}
        </p>

        {(professionalName || isModelClinic) && (
          <div className="mt-10 flex items-center gap-3 border-t border-white/15 pt-6">
            {professionalName && (
              <>
                <span className="flex size-11 items-center justify-center rounded-full bg-gold-soft text-sm font-medium text-emerald-deep">
                  {professionalInitials}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{professionalName}</p>
                  {professionalRole && (
                    <p className="text-xs text-emerald-soft/70">
                      {professionalRole}
                    </p>
                  )}
                </div>
              </>
            )}
            {isModelClinic && (
              <span className="ml-auto rounded-full border border-white/15 px-3 py-1 text-[0.65rem] text-emerald-soft/80">
                Desde 2018
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function About() {
  const content = useClinicContent()
  const isModelClinic = content.isModelClinic === true
  const professional = content.professional ?? { name: '', role: '' }
  const professionalInitials = getProfessionalInitials(content)
  const aboutDescription = formatClinicText(content.about.description, content)
  const [aboutImageSentinelRef, isAboutImageNear] = useNearViewport()

  return (
    <section
      id="sobre"
      className="border-y border-sand/60 bg-ivory py-20 sm:py-24"
    >
      <div className="container-page grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <div ref={aboutImageSentinelRef} aria-hidden="true" />
          <ClinicImage
            src={isAboutImageNear ? content.images?.about : ''}
            fallbackSrc={isAboutImageNear ? DEFAULT_ABOUT_IMAGE : ''}
            alt={`Ambiente da ${content.name}`}
            fallbackAlt="Imagem ilustrativa"
            loading="lazy"
            wrapperClassName="overflow-hidden rounded-[2rem] border border-sand/70 bg-ivory shadow-[0_30px_80px_-60px_rgba(15,76,66,0.55)]"
            className="aspect-[4/5] w-full object-cover"
            fallback={
              <AboutQuoteCard
                content={content}
                professional={professional}
                professionalInitials={professionalInitials}
                isModelClinic={isModelClinic}
              />
            }
          />

          <div className="absolute -right-3 -bottom-5 hidden items-center gap-2 rounded-2xl border border-sand bg-ivory px-4 py-3 shadow-lg shadow-emerald-deep/10 sm:flex">
            <UserCheck className="size-4 text-emerald-deep" aria-hidden="true" />
            <span className="text-xs font-medium text-ink">
              1 cliente por horário
            </span>
          </div>
        </div>

        <div>
          <span className="inline-flex items-center gap-3 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            A clínica
          </span>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance text-ink sm:text-5xl">
            {content.about.title}
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">
            {aboutDescription}
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-soft text-emerald-deep">
                  <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </span>
                <p className="text-sm leading-relaxed text-muted">
                  <span className="font-medium text-ink">{item.title}.</span>{' '}
                  {item.description}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-2xl border border-sand bg-cream p-5">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-emerald-deep" aria-hidden="true" />
              <p className="text-xs font-medium tracking-[0.16em] text-emerald-deep uppercase">
                Horário de atendimento
              </p>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex items-center justify-between gap-4 sm:block">
                <dt className="text-muted">Segunda a sexta</dt>
                <dd className="text-ink">09h — 19h</dd>
              </div>
              <div className="flex items-center justify-between gap-4 sm:block">
                <dt className="text-muted">Sábado</dt>
                <dd className="text-ink">09h — 14h</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-sand/70 pt-3 text-xs text-muted">
              Atendimento exclusivamente com hora marcada.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
