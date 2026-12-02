import { Check } from 'lucide-react'

const steps = [
  { number: 1, label: 'Serviço' },
  { number: 2, label: 'Data e horário' },
  { number: 3, label: 'Seus dados' },
]

export default function StepIndicator({ currentStep }) {
  return (
    <ol
      className="grid grid-cols-3 gap-2"
      aria-label="Etapas do agendamento"
    >
      {steps.map((step) => {
        const isDone = currentStep > step.number
        const isCurrent = currentStep === step.number

        return (
          <li
            key={step.number}
            className="flex flex-col items-center gap-2 text-center"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span
              className={`flex size-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                isDone
                  ? 'border-emerald-deep bg-emerald-deep text-ivory'
                  : isCurrent
                    ? 'border-emerald-deep bg-emerald-soft text-emerald-deep'
                    : 'border-sand bg-white text-muted'
              }`}
            >
              {isDone ? (
                <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
              ) : (
                step.number
              )}
            </span>
            <span
              className={`text-[0.65rem] sm:text-xs ${
                isCurrent ? 'font-medium text-ink' : 'text-muted'
              }`}
            >
              {step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
