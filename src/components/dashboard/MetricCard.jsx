export default function MetricCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-sand/80 bg-ivory p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.65rem] font-medium tracking-[0.16em] text-muted uppercase">
          {label}
        </p>
        <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
          <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 font-display text-2xl leading-none text-ink sm:text-3xl">
        {value}
      </p>
      <p className="mt-2 text-[0.7rem] leading-relaxed text-muted">{hint}</p>
    </div>
  )
}
