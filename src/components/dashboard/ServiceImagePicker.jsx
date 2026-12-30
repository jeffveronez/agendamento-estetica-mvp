import { useId } from 'react'
import { Check, Sparkles } from 'lucide-react'
import {
  SERVICE_IMAGE_OPTIONS,
  normalizeServiceImageKey,
} from '../../lib/serviceImages'

const focusClasses =
  'focus-within:ring-2 focus-within:ring-gold/70 focus-within:ring-offset-2 focus-within:ring-offset-ivory'

export default function ServiceImagePicker({
  value = '',
  onChange,
  disabled = false,
  className = '',
}) {
  const groupName = useId()
  const selectedKey = normalizeServiceImageKey(value)
  const isAutomatic = !selectedKey
  const disabledClasses = disabled ? 'cursor-not-allowed opacity-60' : ''

  return (
    <fieldset disabled={disabled} className={`min-w-0 ${className}`}>
      <legend className="text-[0.65rem] font-medium tracking-[0.12em] text-muted uppercase">
        Imagem do serviço
      </legend>
      <p className="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
        Imagem ilustrativa do sistema, igual para todas as clínicas. Se você
        não escolher, usamos a imagem reconhecida pelo nome do serviço.
      </p>

      <label
        className={`mt-3 flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${focusClasses} ${
          isAutomatic
            ? 'border-emerald-deep bg-emerald-soft/40'
            : 'border-sand bg-white/70 hover:border-emerald-mid/40'
        } ${disabledClasses}`}
      >
        <input
          type="radio"
          name={groupName}
          value=""
          checked={isAutomatic}
          onChange={() => onChange?.('')}
          disabled={disabled}
          className="sr-only"
        />
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep"
          aria-hidden="true"
        >
          <Sparkles className="size-4" strokeWidth={1.5} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-ink">
            Automática pelo nome
          </span>
          <span className="mt-0.5 block text-[0.7rem] leading-relaxed text-muted">
            Usa a imagem reconhecida pelo nome do serviço.
          </span>
        </span>
        {isAutomatic && (
          <span
            className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-deep text-ivory"
            aria-hidden="true"
          >
            <Check className="size-3" strokeWidth={2.5} />
          </span>
        )}
      </label>

      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
        {SERVICE_IMAGE_OPTIONS.map((option) => {
          const selected = selectedKey === option.key

          return (
            <label
              key={option.key}
              data-service-image-option={option.key}
              className={`group relative flex cursor-pointer flex-col rounded-xl border p-1.5 transition-colors ${focusClasses} ${
                selected
                  ? 'border-emerald-deep bg-emerald-soft/30'
                  : 'border-sand/80 bg-white/70 hover:border-emerald-mid/40'
              } ${disabledClasses}`}
            >
              <input
                type="radio"
                name={groupName}
                value={option.key}
                checked={selected}
                onChange={() => onChange?.(option.key)}
                disabled={disabled}
                className="sr-only"
              />
              <img
                src={option.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full rounded-lg object-cover"
              />
              <span
                className={`mt-1.5 px-1 pb-0.5 text-center text-[0.65rem] leading-tight font-medium ${
                  selected ? 'text-emerald-deep' : 'text-muted'
                }`}
              >
                {option.label}
              </span>
              {selected && (
                <span
                  className="absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full bg-emerald-deep text-ivory shadow-sm"
                  aria-hidden="true"
                >
                  <Check className="size-3" strokeWidth={2.5} />
                </span>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
