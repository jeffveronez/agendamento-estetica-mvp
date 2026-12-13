import { CalendarCheck, CalendarDays, CheckCircle2, Sparkles } from 'lucide-react'
import { CONFIRMATION_TIME_TEXT } from '../lib/clinicContent'

const steps = [
  {
    number: '01',
    icon: Sparkles,
    title: 'Escolha o serviço',
    description:
      'Veja a duração e o valor de cada protocolo antes de reservar. Em caso de dúvida, a avaliação inicial orienta o melhor caminho.',
  },
  {
    number: '02',
    icon: CalendarDays,
    title: 'Selecione o horário',
    description:
      'A agenda exibe apenas horários compatíveis com a duração do serviço. Períodos já ocupados ficam indisponíveis.',
  },
  {
    number: '03',
    icon: CheckCircle2,
    title: 'Envie sua solicitação',
    description: `Preencha seus dados e envie o pedido. A clínica confirma manualmente pelo WhatsApp ou telefone, ${CONFIRMATION_TIME_TEXT}.`,
  },
]

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="py-20 sm:py-24">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-3 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            Como funciona
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance text-ink sm:text-5xl">
            Agendar é parte do cuidado.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-muted">
            Um fluxo simples, do primeiro clique ao envio da solicitação — pensado
            para respeitar o seu tempo e reservar a atenção que você merece.
          </p>
        </div>

        <ol className="mt-14 grid gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon

            return (
              <li
                key={step.number}
                className="relative rounded-3xl border border-sand/80 bg-white/60 p-8"
              >
                <span
                  className="absolute top-6 right-7 font-display text-5xl text-sand select-none"
                  aria-hidden="true"
                >
                  {step.number}
                </span>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep">
                  <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h3 className="mt-6 font-display text-2xl text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {step.description}
                </p>
              </li>
            )
          })}
        </ol>

        <div className="mt-10 flex items-start gap-3 rounded-2xl border border-emerald-soft bg-emerald-soft/40 p-5">
          <CalendarCheck
            className="mt-0.5 size-5 shrink-0 text-emerald-deep"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm leading-relaxed text-emerald-deep">
            <span className="font-medium">Agenda sem conflitos.</span> Cada
            horário é bloqueado pela duração total do serviço, incluindo o
            intervalo de preparação entre atendimentos.
          </p>
        </div>
      </div>
    </section>
  )
}
