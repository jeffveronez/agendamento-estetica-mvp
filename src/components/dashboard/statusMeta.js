const STATUS_META = {
  pending: {
    label: 'Pendente',
    className: 'border-gold/40 bg-gold-soft/60 text-emerald-deep',
  },
  confirmed: {
    label: 'Confirmado',
    className: 'border-emerald-soft bg-emerald-soft text-emerald-deep',
  },
  completed: {
    label: 'Concluído',
    className: 'border-emerald-deep bg-emerald-deep text-ivory',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'border-red-200 bg-red-50 text-red-700',
  },
  no_show: {
    label: 'Não compareceu',
    className: 'border-sand bg-cream text-muted',
  },
}

export const STATUS_LABELS = Object.fromEntries(
  Object.entries(STATUS_META).map(([status, meta]) => [status, meta.label]),
)

export function getStatusMeta(status) {
  return (
    STATUS_META[status] ?? {
      label: status ?? 'Desconhecido',
      className: 'border-sand bg-cream text-muted',
    }
  )
}
