import { ArrowRight, CalendarDays, Sparkles } from 'lucide-react'

const steps = [
  {
    number: '01',
    title: 'Escolha o serviço',
    description: 'Veja duração e valor antes de reservar.',
  },
  {
    number: '02',
    title: 'Encontre o horário',
    description: 'A agenda mostra apenas o que está livre.',
  },
  {
    number: '03',
    title: 'Envie seus dados',
    description: 'A clínica confirma manualmente pelo WhatsApp ou telefone.',
  },
]

export default function CallToAction() {
  return (
    <section id="convite" className="py-20 sm:py-24">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-emerald-deep px-6 py-12 text-ivory sm:px-10 lg:px-16 lg:py-16">
          <div
            className="absolute -top-24 -right-20 size-80 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div
            className="absolute -right-16 -bottom-32 size-96 rounded-full bg-gold/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="absolute top-10 left-1/2 size-24 rounded-full bg-emerald-mid/40 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <span className="inline-flex items-center gap-2 text-[0.65rem] font-medium tracking-[0.22em] text-gold uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Agendamento online
              </span>
              <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance sm:text-5xl">
                Reserve um momento só seu.
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-emerald-soft/80">
                Escolha o serviço, encontre o horário livre e envie sua
                solicitação em poucos cliques. A clínica confirma manualmente
                pelo WhatsApp ou telefone. Simples assim — para você cuidar de
                você sem complicação.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#agendar"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-soft px-6 py-3.5 text-sm font-medium text-emerald-deep transition-colors hover:bg-ivory"
                >
                  Agendar agora
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <a
                  href="#servicos"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-medium text-ivory transition-colors hover:border-white/40 hover:bg-white/5"
                >
                  Ver serviços
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <p className="text-[0.65rem] font-medium tracking-[0.2em] text-gold uppercase">
                Agende em 3 passos
              </p>
              <ol className="mt-5 space-y-4">
                {steps.map((step) => (
                  <li key={step.number} className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-[0.6rem] font-medium text-gold-soft">
                      {step.number}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ivory">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-emerald-soft/70">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
                <span className="flex size-9 items-center justify-center rounded-full bg-white/10">
                  <CalendarDays
                    className="size-4 text-gold-soft"
                    aria-hidden="true"
                  />
                </span>
                <p className="text-xs leading-relaxed text-emerald-soft/70">
                  Atendimento exclusivo,
                  <br />
                  com hora marcada.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
