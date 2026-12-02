const priceFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const longDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * Formata um valor monetário em BRL. Aceita number ou string numérica vinda
 * do Postgres (numeric).
 */
export function formatPrice(value) {
  const amount = typeof value === 'string' ? Number(value) : value

  if (!Number.isFinite(amount)) return '—'

  return priceFormatter.format(amount)
}

/**
 * Retorna, por exemplo, "Quarta-feira, 2 de dezembro de 2026".
 */
export function formatDateLong(dateIso) {
  if (!dateIso) return ''

  const date = new Date(`${dateIso}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return ''

  const formatted = longDateFormatter.format(date)
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

/**
 * Duração em minutos, como exibida na landing ("60 min").
 */
export function formatDuration(minutes) {
  const value = Number(minutes)
  return Number.isFinite(value) ? `${value} min` : '—'
}
