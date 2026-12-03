import { formatDateLong } from '../../lib/format'

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const ACTIVE_STATUSES = new Set(['pending', 'confirmed', 'completed'])

export default function WeekStrip({
  dates,
  selectedDate,
  today,
  appointments,
  onSelect,
  disabled = false,
}) {
  if (!dates || dates.length === 0) return null

  const counts = new Map()

  for (const appointment of appointments) {
    if (!ACTIVE_STATUSES.has(appointment.status)) continue
    counts.set(
      appointment.appointment_date,
      (counts.get(appointment.appointment_date) ?? 0) + 1,
    )
  }

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {dates.map((day, index) => {
          const isSelected = day === selectedDate
          const isToday = day === today
          const count = counts.get(day) ?? 0
          const dayNumber = Number(day.slice(8, 10))

          return (
            <button
              key={day}
              type="button"
              data-week-date={day}
              onClick={() => onSelect(day)}
              disabled={disabled}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatDateLong(day)}${
                isToday ? ', hoje' : ''
              }, ${count === 0 ? 'sem agendamentos' : `${count} agendamento${count > 1 ? 's' : ''}`}`}
              className={`flex min-w-0 flex-col items-center rounded-xl border px-0.5 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? 'border-emerald-deep bg-emerald-deep text-ivory shadow-sm'
                  : isToday
                    ? 'border-gold/70 bg-gold-soft/30 text-ink hover:bg-gold-soft/50'
                    : 'border-sand bg-white text-ink hover:border-emerald-mid/30 hover:bg-emerald-soft/30'
              } ${
                isToday && isSelected ? 'ring-1 ring-gold/60' : ''
              }`}
            >
              <span
                className={`text-[0.5rem] font-medium tracking-[0.08em] uppercase ${
                  isSelected
                    ? 'text-ivory/70'
                    : isToday
                      ? 'text-emerald-deep'
                      : 'text-muted'
                }`}
              >
                {WEEKDAY_LABELS[index]}
              </span>
              <span className="mt-1 font-display text-lg leading-none">
                {dayNumber}
              </span>
              <span
                className={`mt-1.5 size-1.5 rounded-full ${
                  count > 0
                    ? isSelected
                      ? 'bg-gold-soft'
                      : 'bg-emerald-mid'
                    : 'bg-transparent'
                }`}
                aria-hidden="true"
              />
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.6rem] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-1.5 rounded-full bg-emerald-mid"
            aria-hidden="true"
          />
          Com agendamentos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-[3px] border border-gold bg-gold-soft/40"
            aria-hidden="true"
          />
          Hoje
        </span>
      </div>
    </div>
  )
}
