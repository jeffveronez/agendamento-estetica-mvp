import { Sparkles } from 'lucide-react'
import ClinicImage from './ClinicImage'
import { getClinicWordmark } from '../lib/clinicContent'
import { useClinicContent } from '../lib/currentClinic'

export default function Logo({ compact = false }) {
  const content = useClinicContent()
  const wordmark = getClinicWordmark(content)

  return (
    <a
      href="#inicio"
      className="group flex items-center gap-3"
      aria-label={`${content.name} — início`}
    >
      <ClinicImage
        src={content.images?.logo}
        alt={content.name}
        className="h-10 w-auto max-w-64 object-contain"
        fallback={
          <>
            <span className="flex size-10 items-center justify-center rounded-full border border-gold/40 bg-ivory text-emerald-deep shadow-sm transition-colors group-hover:bg-emerald-soft">
              <Sparkles className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="leading-none">
              <span className="block font-display text-2xl font-medium tracking-wide text-ink">
                {wordmark}
              </span>
              <span
                className={`mt-1 text-[0.6rem] font-medium tracking-[0.32em] text-muted uppercase ${
                  compact ? 'hidden min-[360px]:block' : 'block'
                }`}
              >
                {content.tagline}
              </span>
            </span>
          </>
        }
      />
    </a>
  )
}
