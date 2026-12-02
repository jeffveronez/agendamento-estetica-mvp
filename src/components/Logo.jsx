import { Sparkles } from 'lucide-react'

export default function Logo({ compact = false }) {
  return (
    <a
      href="#inicio"
      className="group flex items-center gap-3"
      aria-label="Lumière Estética — início"
    >
      <span className="flex size-10 items-center justify-center rounded-full border border-gold/40 bg-ivory text-emerald-deep shadow-sm transition-colors group-hover:bg-emerald-soft">
        <Sparkles className="size-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-2xl font-medium tracking-wide text-ink">
          Lumière
        </span>
        <span
          className={`mt-1 text-[0.6rem] font-medium tracking-[0.32em] text-muted uppercase ${
            compact ? 'hidden min-[360px]:block' : 'block'
          }`}
        >
          Estética avançada
        </span>
      </span>
    </a>
  )
}
