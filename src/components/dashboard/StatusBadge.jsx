import { getStatusMeta } from './statusMeta'

export default function StatusBadge({ status }) {
  const meta = getStatusMeta(status)

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.12em] uppercase ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
