import { useState } from 'react'
import { getServiceImageCandidates } from '../lib/serviceImages'

export default function ServiceImage({
  serviceName,
  imageKey,
  variant = 'card',
  className = '',
}) {
  const label = String(serviceName ?? 'Serviço').trim() || 'Serviço'
  const candidates = getServiceImageCandidates({ serviceName, imageKey })
  const [failedSources, setFailedSources] = useState([])
  const source =
    candidates.find((candidate) => !failedSources.includes(candidate)) ?? ''
  const isThumbnail = variant === 'thumbnail'

  const wrapperClasses = isThumbnail
    ? `relative aspect-[16/10] w-20 shrink-0 overflow-hidden rounded-xl border border-sand/70 bg-cream sm:w-24 ${className}`
    : `relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-sand/70 bg-cream ${className}`

  if (!source) {
    return (
      <div
        className={wrapperClasses}
        role="img"
        aria-label={`${label} — imagem ilustrativa`}
      >
        <div
          className={`flex h-full w-full items-center justify-center bg-linear-to-br from-emerald-soft via-gold-soft/40 to-cream text-center ${
            isThumbnail ? 'p-1.5' : 'p-4'
          }`}
        >
          <span
            className={`font-display leading-tight text-emerald-deep/70 ${
              isThumbnail ? 'text-[0.55rem]' : 'text-lg'
            }`}
          >
            Imagem ilustrativa
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={wrapperClasses}>
      <img
        src={source}
        alt={`${label} — imagem ilustrativa`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
        onError={() => {
          setFailedSources((current) =>
            current.includes(source) ? current : [...current, source],
          )
        }}
      />
    </div>
  )
}
