import { ArrowRight, Clock, Gem, Info, Sparkles, Syringe, Waves } from 'lucide-react'

const services = [
  {
    icon: Sparkles,
    name: 'Limpeza de pele profunda',
    description:
      'Extração cuidadosa, hidratação e finalização calmante para devolver viço e equilíbrio à pele.',
    duration: '60 min',
    price: 'R$ 180',
    isFeatured: false,
  },
  {
    icon: Gem,
    name: 'Peeling de diamante',
    description:
      'Renovação da textura e luminosidade com microdermoabrasão suave e progressiva.',
    duration: '50 min',
    price: 'R$ 220',
    isFeatured: true,
  },
  {
    icon: Syringe,
    name: 'Microagulhamento',
    description:
      'Estímulo de colágeno para firmeza, uniformidade e viço, com protocolo individualizado.',
    duration: '75 min',
    price: 'R$ 350',
    isFeatured: false,
  },
  {
    icon: Waves,
    name: 'Drenagem linfática',
    description:
      'Toque suave e ritmado para reduzir o inchaço, aliviar a tensão e relaxar o corpo.',
    duration: '60 min',
    price: 'R$ 160',
    isFeatured: false,
  },
]

function ServiceCard({ service }) {
  const Icon = service.icon

  return (
    <article className="group relative flex flex-col rounded-3xl border border-sand/80 bg-ivory p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-mid/25 hover:shadow-xl hover:shadow-emerald-deep/5">
      {service.isFeatured && (
        <span className="absolute -top-3 left-6 rounded-full border border-gold/40 bg-gold-soft px-3 py-1 text-[0.6rem] font-medium tracking-[0.16em] text-emerald-deep uppercase">
          Mais procurado
        </span>
      )}

      <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep transition-colors group-hover:bg-emerald-deep group-hover:text-ivory">
        <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
      </span>

      <h3 className="mt-6 font-display text-2xl leading-tight text-ink">
        {service.name}
      </h3>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">
        {service.description}
      </p>

      <div className="mt-6 flex items-end justify-between gap-3 border-t border-sand/70 pt-4">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <Clock className="size-3.5" aria-hidden="true" />
          {service.duration}
        </span>
        <span className="text-right">
          <span className="block text-[0.6rem] tracking-wide text-muted">
            a partir de
          </span>
          <span className="font-display text-xl text-emerald-deep">
            {service.price}
          </span>
        </span>
      </div>

      <a
        href="#agendar"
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

export default function Services() {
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

        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {services.map((service) => (
            <ServiceCard key={service.name} service={service} />
          ))}
        </div>

        <p className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-muted">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Duração e valores ilustrativos nesta versão de demonstração. A agenda
          real será ativada com a integração ao Supabase.
        </p>
      </div>
    </section>
  )
}
