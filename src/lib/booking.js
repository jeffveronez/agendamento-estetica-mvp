import {
  BOOKING_WINDOW_DAYS,
  MIN_ADVANCE_HOURS,
} from './appointments'

const CLINIC_TIME_ZONE = 'America/Sao_Paulo'
const SLOT_INTERVAL_MINUTES = 30
const WEEKDAY_OPEN_MINUTES = 9 * 60
const WEEKDAY_CLOSE_MINUTES = 19 * 60
const SATURDAY_CLOSE_MINUTES = 14 * 60

const clinicClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: CLINIC_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function getClinicNow() {
  const parts = Object.fromEntries(
    clinicClock
      .formatToParts(new Date())
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

export function addDays(dateIso, days) {
  const date = new Date(`${dateIso}T12:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function getWeekday(dateIso) {
  return new Date(`${dateIso}T12:00:00.000Z`).getUTCDay()
}

/**
 * Primeiro dia (segunda-feira) da semana da data informada.
 */
export function getWeekStart(dateIso) {
  if (!dateIso) return ''

  const date = new Date(`${dateIso}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return ''

  const offset = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - offset)

  return date.toISOString().slice(0, 10)
}

/**
 * Os sete dias (segunda a domingo) da semana da data informada.
 */
export function getWeekDates(dateIso) {
  const start = getWeekStart(dateIso)
  if (!start) return []

  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function getBusinessHours(dateIso) {
  if (!dateIso) return null

  const weekday = getWeekday(dateIso)
  if (weekday === 0) return null

  return {
    open: WEEKDAY_OPEN_MINUTES,
    close: weekday === 6 ? SATURDAY_CLOSE_MINUTES : WEEKDAY_CLOSE_MINUTES,
  }
}

export function getBookingDateRange() {
  const today = getClinicNow().date

  return {
    min: today,
    max: addDays(today, BOOKING_WINDOW_DAYS),
  }
}

/**
 * Sugere o próximo dia útil como data inicial do fluxo.
 */
export function getDefaultBookingDate() {
  let candidate = addDays(getClinicNow().date, 1)

  while (getBusinessHours(candidate) === null) {
    candidate = addDays(candidate, 1)
  }

  return candidate
}

export function timeToMinutes(value) {
  if (typeof value !== 'string') return Number.NaN

  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export function formatTimeRange(startTime, durationMinutes) {
  const start = timeToMinutes(startTime)
  const duration = Number(durationMinutes)

  if (!Number.isFinite(start) || !Number.isFinite(duration)) {
    return startTime ?? ''
  }

  return `${minutesToTime(start)} — ${minutesToTime(start + duration)}`
}

/**
 * Gera os inícios de atendimento a cada 30 min para a data e duração dadas,
 * já considerando funcionamento, janela de 60 dias, antecedência mínima de 4h
 * e conflito com os intervalos ocupados.
 */
export function buildTimeSlots({
  date,
  durationMinutes,
  occupiedSlots = [],
  now = getClinicNow(),
}) {
  const hours = getBusinessHours(date)
  const duration = Number(durationMinutes)
  const maxDate = addDays(now.date, BOOKING_WINDOW_DAYS)

  if (
    !hours ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !date ||
    date < now.date ||
    date > maxDate
  ) {
    return []
  }

  let earliest = hours.open

  if (date === now.date) {
    earliest = Math.max(
      earliest,
      now.minutes + MIN_ADVANCE_HOURS * 60,
    )
  }

  const slots = []

  for (
    let start = hours.open;
    start + duration <= hours.close;
    start += SLOT_INTERVAL_MINUTES
  ) {
    if (start < earliest) continue

    const end = start + duration
    const isBlocked = occupiedSlots.some((slot) => {
      const slotStart = timeToMinutes(slot.start_time)
      const slotEnd = timeToMinutes(slot.end_time)

      if (!Number.isFinite(slotStart) || !Number.isFinite(slotEnd)) {
        return false
      }

      return start < slotEnd && slotStart < end
    })

    slots.push({
      time: minutesToTime(start),
      endTime: minutesToTime(end),
      isBlocked,
    })
  }

  return slots
}
