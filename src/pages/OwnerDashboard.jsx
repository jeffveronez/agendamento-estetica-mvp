import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  LoaderCircle,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import Logo from '../components/Logo'
import AppointmentCard from '../components/dashboard/AppointmentCard'
import MetricCard from '../components/dashboard/MetricCard'
import ScheduleBlockCard from '../components/dashboard/ScheduleBlockCard'
import ManualAppointmentForm from '../components/dashboard/ManualAppointmentForm'
import ScheduleBlockForm from '../components/dashboard/ScheduleBlockForm'
import ServiceCatalog from '../components/dashboard/ServiceCatalog'
import WeekStrip from '../components/dashboard/WeekStrip'
import { STATUS_LABELS } from '../components/dashboard/statusMeta'
import {
  createScheduleBlock,
  deleteScheduleBlock,
  listAppointmentsByDateRange,
  listScheduleBlocksByDateRange,
  updateAppointmentStatus,
} from '../lib/appointments'
import {
  addDays,
  getClinicNow,
  getDefaultBookingDate,
  getWeekDates,
  getWeekStart,
} from '../lib/booking'
import { clinicContent } from '../lib/clinicContent'
import { formatDateLong, formatPrice, formatWeekRange } from '../lib/format'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

const currentYear = new Date().getFullYear()
const trialDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

function formatTrialEnd(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : trialDateFormatter.format(date)
}

const ACTIVE_SUMMARY_STATUSES = ['pending', 'confirmed', 'completed']
const CONFIRMED_REVENUE_STATUSES = ['confirmed', 'completed']

export default function OwnerDashboard() {
  const { signOut, ownerClinic } = useAuth()
  const today = getClinicNow().date
  const demoDate = getDefaultBookingDate()
  const [date, setDate] = useState(() =>
    isSupabaseConfigured ? getClinicNow().date : getDefaultBookingDate(),
  )
  const [weekAppointments, setWeekAppointments] = useState([])
  const [weekBlocks, setWeekBlocks] = useState([])
  const [blocksError, setBlocksError] = useState(null)
  const [loadStatus, setLoadStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isBlockFormOpen, setIsBlockFormOpen] = useState(false)
  const [isManualFormOpen, setIsManualFormOpen] = useState(false)
  const [manualFeedback, setManualFeedback] = useState(null)
  const [removingBlockId, setRemovingBlockId] = useState(null)
  const [blockFeedback, setBlockFeedback] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  const weekStart = date ? getWeekStart(date) : ''
  const weekEnd = weekStart ? addDays(weekStart, 6) : ''
  const weekDays = weekStart ? getWeekDates(weekStart) : []

  useEffect(() => {
    if (!weekStart) return undefined

    let cancelled = false

    Promise.all([
      listAppointmentsByDateRange(weekStart, weekEnd),
      listScheduleBlocksByDateRange(weekStart, weekEnd).catch(() => ({
        data: [],
        error: {
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível carregar os bloqueios. Verifique sua conexão.',
        },
      })),
    ])
      .then(([appointmentsResult, blocksResult]) => {
        if (cancelled) return

        if (appointmentsResult.error) {
          setWeekAppointments([])
          setWeekBlocks([])
          setLoadStatus('error')
          setLoadError(appointmentsResult.error)
          setBlocksError(null)
          return
        }

        setWeekAppointments(appointmentsResult.data)
        setLoadError(null)

        if (blocksResult.error) {
          setWeekBlocks([])
          setBlocksError(blocksResult.error)
        } else {
          setWeekBlocks(blocksResult.data)
          setBlocksError(null)
        }

        setLoadStatus('ready')
      })
      .catch(() => {
        if (cancelled) return

        setWeekAppointments([])
        setWeekBlocks([])
        setLoadStatus('error')
        setLoadError({
          code: 'NETWORK_ERROR',
          message:
            'Não foi possível carregar a agenda. Verifique sua conexão e tente novamente.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [weekStart, weekEnd, reloadKey])

  const selectedAppointments = weekAppointments
    .filter((appointment) => appointment.appointment_date === date)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  const selectedBlocks = weekBlocks
    .filter((block) => block.block_date === date)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  const timeline = [
    ...selectedAppointments.map((item) => ({ type: 'appointment', item })),
    ...selectedBlocks.map((item) => ({ type: 'block', item })),
  ].sort((a, b) => a.item.start_time.localeCompare(b.item.start_time))

  const isReady = loadStatus === 'ready'
  const totalCount = selectedAppointments.length
  const activeCount = selectedAppointments.filter((appointment) =>
    ACTIVE_SUMMARY_STATUSES.includes(appointment.status),
  ).length
  const excludedCount = totalCount - activeCount
  const confirmedCount = selectedAppointments.filter(
    (appointment) => appointment.status === 'confirmed',
  ).length
  const confirmedRevenue = selectedAppointments
    .filter((appointment) =>
      CONFIRMED_REVENUE_STATUSES.includes(appointment.status),
    )
    .reduce(
      (total, appointment) =>
        total + (Number(appointment.service?.price) || 0),
      0,
    )
  const pendingRevenue = selectedAppointments
    .filter((appointment) => appointment.status === 'pending')
    .reduce(
      (total, appointment) =>
        total + (Number(appointment.service?.price) || 0),
      0,
    )

  function selectDate(nextDate) {
    if (nextDate === date || isBusy) return

    const currentWeek = date ? getWeekStart(date) : ''
    const nextWeek = nextDate ? getWeekStart(nextDate) : ''

    setDate(nextDate)
    setFeedback(null)
    setUpdatingId(null)
    setUpdatingStatus(null)
    setLoadError(null)
    setBlockFeedback(null)
    setManualFeedback(null)

    if (!nextDate) {
      setWeekAppointments([])
      setWeekBlocks([])
      setBlocksError(null)
      setLoadStatus('idle')
      return
    }

    if (nextWeek !== currentWeek) {
      setWeekAppointments([])
      setWeekBlocks([])
      setBlocksError(null)
      setLoadStatus('loading')
      return
    }

    if (loadStatus === 'error') {
      setLoadStatus('loading')
      setReloadKey((key) => key + 1)
    }
  }

  function moveDay(offset) {
    if (isBusy) return
    selectDate(addDays(date || today, offset))
  }

  function retry() {
    if (!date) return

    setLoadStatus('loading')
    setLoadError(null)
    setBlocksError(null)
    setFeedback(null)
    setBlockFeedback(null)
    setReloadKey((key) => key + 1)
  }

  async function handleLogout() {
    if (isLoggingOut) return

    setIsLoggingOut(true)
    setLogoutError(null)

    try {
      const { error } = await signOut()

      if (error) {
        setLogoutError(error.message)
        return
      }

      window.location.hash = '#/login'
    } catch {
      setLogoutError('Não foi possível sair do painel agora.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  async function handleUpdate(appointmentId, nextStatus) {
    if (updatingId) return

    setUpdatingId(appointmentId)
    setUpdatingStatus(nextStatus)
    setFeedback(null)

    try {
      const { data, error } = await updateAppointmentStatus(
        appointmentId,
        nextStatus,
      )

      if (error) {
        setFeedback({
          id: appointmentId,
          type: 'error',
          message: error.message,
        })
        return
      }

      const appliedStatus = data?.status ?? nextStatus

      setWeekAppointments((current) =>
        current.map((appointment) =>
          appointment.id === appointmentId
            ? { ...appointment, status: appliedStatus }
            : appointment,
        ),
      )
      setFeedback({
        id: appointmentId,
        type: 'success',
        message: `Status atualizado para ${
          STATUS_LABELS[appliedStatus] ?? appliedStatus
        }.`,
      })
    } catch {
      setFeedback({
        id: appointmentId,
        type: 'error',
        message:
          'Não foi possível atualizar o status agora. Tente novamente em instantes.',
      })
    } finally {
      setUpdatingId(null)
      setUpdatingStatus(null)
    }
  }

  const isBusy = Boolean(updatingId || removingBlockId)
  const permissionError = loadError?.code === 'PERMISSION_DENIED'

  async function handleCreateBlock(values) {
    if (updatingId) {
      return {
        error: {
          message:
            'Finalize a atualização de status em andamento antes de criar um bloqueio.',
        },
      }
    }

    try {
      const { data, error } = await createScheduleBlock({
        blockDate: values.blockDate,
        startTime: values.startTime,
        endTime: values.endTime,
        reason: values.reason,
      })

      if (error) return { error }

      const block = data
      const isInCurrentWeek =
        weekStart &&
        block.block_date >= weekStart &&
        block.block_date <= weekEnd

      if (isInCurrentWeek) {
        setWeekBlocks((current) => [
          ...current.filter((item) => item.id !== block.id),
          block,
        ])
      }

      setIsBlockFormOpen(false)
      setBlocksError(null)

      if (block.block_date !== date) {
        selectDate(block.block_date)
      }

      setBlockFeedback({
        type: 'success',
        message:
          'Horário bloqueado. O intervalo já está indisponível para novas reservas.',
      })

      return { error: null }
    } catch {
      return {
        error: {
          message:
            'Não foi possível criar o bloqueio agora. Tente novamente em instantes.',
        },
      }
    }
  }

  async function handleRemoveBlock(blockId) {
    if (removingBlockId) return

    setRemovingBlockId(blockId)
    setBlockFeedback(null)

    try {
      const { error } = await deleteScheduleBlock(blockId)

      if (error) {
        setBlockFeedback({ type: 'error', message: error.message })
        return
      }

      setWeekBlocks((current) =>
        current.filter((block) => block.id !== blockId),
      )
      setBlocksError(null)
      setBlockFeedback({
        type: 'success',
        message: 'Horário desbloqueado. O intervalo voltou a ficar disponível.',
      })
    } catch {
      setBlockFeedback({
        type: 'error',
        message:
          'Não foi possível remover o bloqueio agora. Tente novamente em instantes.',
      })
    } finally {
      setRemovingBlockId(null)
    }
  }

  function handleManualAppointmentCreated(appointment) {
    const targetDate = appointment.appointment_date
    const isInCurrentWeek =
      weekStart &&
      targetDate >= weekStart &&
      targetDate <= weekEnd

    if (isInCurrentWeek) {
      setWeekAppointments((current) => [
        ...current.filter((item) => item.id !== appointment.id),
        appointment,
      ])
    }

    setIsManualFormOpen(false)

    if (targetDate !== date) {
      selectDate(targetDate)
    }

    setManualFeedback({
      type: 'success',
      message: `Agendamento de ${appointment.customer_name} criado e confirmado.`,
    })
  }

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-40 border-b border-sand/70 bg-cream/90 backdrop-blur-md">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Logo compact />

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-soft bg-emerald-soft/50 px-3 py-1.5 text-[0.65rem] font-medium tracking-[0.12em] text-emerald-deep uppercase sm:inline-flex">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Painel do dono
            </span>
            <a
              href="#/painel/configuracoes"
              aria-label="Configurações da clínica"
              title="Configurações da clínica"
              className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream sm:size-auto sm:px-3.5 sm:py-2"
            >
              <Settings className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Configurações</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label="Sair do painel"
              title="Sair do painel"
              className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 sm:size-auto sm:px-3.5 sm:py-2"
            >
              {isLoggingOut ? (
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <LogOut className="size-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Sair</span>
            </button>
            <a
              href="#inicio"
              aria-label="Voltar ao site"
              className="inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-sand bg-ivory text-xs font-medium text-ink transition-colors hover:bg-cream sm:size-auto sm:px-3.5 sm:py-2"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Voltar ao site</span>
            </a>
          </div>
        </div>
      </header>

      <main className="container-page py-10 sm:py-14">
        {logoutError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{logoutError}</p>
          </div>
        )}

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-[0.65rem] font-medium tracking-[0.24em] text-gold uppercase">
              <span className="h-px w-6 bg-gold" aria-hidden="true" />
              Painel do dono
            </p>
            <h1 className="mt-4 font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance text-ink sm:text-5xl">
              Sua agenda, com clareza.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              Acompanhe o dia, confirme atendimentos e veja a receita estimada
              em um só lugar.
            </p>
            {ownerClinic?.status === 'trial' &&
              formatTrialEnd(ownerClinic.trial_ends_at) && (
                <p className="mt-2 text-xs text-muted">
                  Período de teste até{' '}
                  {formatTrialEnd(ownerClinic.trial_ends_at)}.
                </p>
              )}
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-sand bg-ivory px-3.5 py-2 text-[0.7rem] text-muted">
            <span
              className={`size-1.5 rounded-full ${
                isSupabaseConfigured ? 'bg-emerald-mid' : 'bg-gold'
              }`}
              aria-hidden="true"
            />
            {isSupabaseConfigured
              ? 'Supabase conectado'
              : 'Modo demonstração'}
          </span>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft/30 p-4 text-sm text-emerald-deep">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              <span className="font-medium">Modo demonstração.</span> A agenda
              usa dados em memória. Reservas feitas nesta sessão aparecem aqui e
              as alterações de status são simuladas.
            </p>
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-sand/80 bg-ivory p-4 sm:p-5">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="w-full max-w-sm">
                <label
                  htmlFor="dashboard-date"
                  className="text-xs font-medium tracking-[0.12em] text-muted uppercase"
                >
                  Data da agenda
                </label>

                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveDay(-1)}
                    disabled={isBusy}
                    aria-label="Dia anterior"
                    title="Dia anterior"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-sand bg-white text-ink transition-colors hover:border-emerald-mid/30 hover:bg-emerald-soft/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>

                  <input
                    id="dashboard-date"
                    type="date"
                    value={date}
                    onChange={(event) => selectDate(event.target.value)}
                    disabled={isBusy}
                    className="min-h-12 min-w-0 flex-1 rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink [color-scheme:light] focus:border-emerald-mid focus:ring-2 focus:ring-emerald-soft focus:outline-none disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => moveDay(1)}
                    disabled={isBusy}
                    aria-label="Próximo dia"
                    title="Próximo dia"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-sand bg-white text-ink transition-colors hover:border-emerald-mid/30 hover:bg-emerald-soft/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 text-xs text-muted">
                  {date ? formatDateLong(date) : 'Escolha uma data.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => selectDate(today)}
                  disabled={isBusy || date === today}
                  className="inline-flex items-center justify-center rounded-full border border-sand bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Hoje
                </button>

                {!isSupabaseConfigured && date !== demoDate && (
                  <button
                    type="button"
                    onClick={() => selectDate(demoDate)}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center rounded-full border border-gold/40 bg-gold-soft/40 px-4 py-2 text-xs font-medium text-emerald-deep transition-colors hover:bg-gold-soft/70 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Ver dia de exemplo
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsBlockFormOpen((isOpen) => !isOpen)}
                  disabled={isBusy}
                  aria-expanded={isBlockFormOpen}
                  aria-controls="schedule-block-form"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft/40 px-4 py-2 text-xs font-medium text-emerald-deep transition-colors hover:bg-gold-soft/70 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Lock className="size-3.5" aria-hidden="true" />
                  Bloquear horário
                </button>

                <button
                  type="button"
                  onClick={retry}
                  disabled={!date || isBusy || loadStatus === 'loading'}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadStatus === 'loading' ? (
                    <LoaderCircle
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                  )}
                  Atualizar
                </button>
              </div>
            </div>

            {weekDays.length > 0 && (
              <div className="border-t border-sand/70 pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.65rem] font-medium tracking-[0.16em] text-muted uppercase">
                    Semana
                  </p>
                  <span className="text-[0.7rem] text-muted">
                    {formatWeekRange(weekStart, weekEnd)}
                  </span>
                </div>
                <WeekStrip
                  dates={weekDays}
                  selectedDate={date}
                  today={today}
                  appointments={weekAppointments}
                  onSelect={selectDate}
                  disabled={isBusy}
                />
              </div>
            )}
          </div>
        </section>

        {isBlockFormOpen && (
          <div id="schedule-block-form">
            <ScheduleBlockForm
              defaultDate={date || today}
              onCreate={handleCreateBlock}
              onClose={() => setIsBlockFormOpen(false)}
            />
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <MetricCard
            icon={CalendarDays}
            label="Agendamentos"
            value={isReady ? totalCount : '—'}
            hint={
              excludedCount > 0
                ? `${activeCount} ativo(s); ${excludedCount} cancelado(s)/no-show fora da contagem ativa.`
                : 'Ativos no dia; cancelados e no-show ficam fora da contagem ativa.'
            }
          />
          <MetricCard
            icon={CheckCircle2}
            label="Confirmados"
            value={isReady ? confirmedCount : '—'}
            hint="Prontos para atender."
          />
          <MetricCard
            icon={Wallet}
            label="Receita confirmada"
            value={isReady ? formatPrice(confirmedRevenue) : '—'}
            hint={
              pendingRevenue > 0
                ? `+ ${formatPrice(pendingRevenue)} aguardando confirmação`
                : 'Confirmados e concluídos.'
            }
          />
        </div>

        <p className="mt-3 text-[0.7rem] leading-relaxed text-muted">
          Bloqueios de horário ocupam a disponibilidade e não entram nos cards.
          Cancelados e no-show permanecem na agenda para histórico, mas não
          contam como ativos nem na receita.
        </p>

        <section className="mt-8 rounded-2xl border border-sand/80 bg-ivory p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl text-ink">
                Agenda do dia
              </h2>
              <p className="mt-1 text-xs text-muted">
                {date ? formatDateLong(date) : 'Nenhuma data selecionada'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {loadStatus === 'loading' && date && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <LoaderCircle
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  Carregando agenda...
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsManualFormOpen((isOpen) => !isOpen)}
                disabled={isBusy}
                aria-expanded={isManualFormOpen}
                aria-controls="manual-appointment-form"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2.5 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Novo agendamento
              </button>
            </div>
          </div>

          {isManualFormOpen && (
            <div id="manual-appointment-form">
              <ManualAppointmentForm
                defaultDate={date || today}
                onCreated={handleManualAppointmentCreated}
                onClose={() => setIsManualFormOpen(false)}
              />
            </div>
          )}

          {manualFeedback && (
            <p
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-soft bg-emerald-soft/40 px-4 py-3 text-xs leading-relaxed text-emerald-deep"
            >
              <CheckCircle2
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              {manualFeedback.message}
            </p>
          )}

          {blocksError && (
            <div
              role="status"
              className="mt-4 flex flex-col gap-2 rounded-xl border border-gold/40 bg-gold-soft/30 px-4 py-3 text-xs leading-relaxed text-emerald-deep sm:flex-row sm:items-center sm:justify-between"
            >
              <span>{blocksError.message}</span>
              <button
                type="button"
                onClick={retry}
                className="inline-flex shrink-0 items-center justify-center rounded-full border border-gold/40 bg-white px-3 py-1.5 text-[0.65rem] font-medium text-emerald-deep hover:bg-cream"
              >
                Recarregar
              </button>
            </div>
          )}

          {blockFeedback && (
            <p
              role={blockFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                blockFeedback.type === 'error'
                  ? 'border-red-200 bg-red-50/70 text-red-700'
                  : 'border-emerald-soft bg-emerald-soft/40 text-emerald-deep'
              }`}
            >
              {blockFeedback.type === 'error' ? (
                <AlertCircle
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              {blockFeedback.message}
            </p>
          )}

          <div className="mt-5" aria-busy={loadStatus === 'loading'}>
            {loadStatus === 'idle' && (
              <div className="rounded-2xl border border-sand bg-cream/70 p-6 text-center text-sm text-muted">
                Escolha uma data para carregar a agenda.
              </div>
            )}

            {loadStatus === 'loading' && (
              <div className="space-y-3" aria-hidden="true">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-2xl border border-sand/60 bg-cream"
                  />
                ))}
              </div>
            )}

            {loadStatus === 'error' && (
              <div
                role="alert"
                className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-5 text-sm text-red-800 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">
                      {permissionError
                        ? 'Acesso restrito ao painel'
                        : 'Não foi possível carregar a agenda'}
                    </p>
                    <p className="mt-1 leading-relaxed text-red-700/90">
                      {loadError?.message}
                    </p>
                    {permissionError && (
                      <p className="mt-2 text-xs leading-relaxed text-red-700/80">
                        O painel exige uma sessão autenticada de owner/staff.
                        Saia e entre novamente com uma conta autorizada.
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Tentar novamente
                </button>
              </div>
            )}

            {loadStatus === 'ready' && timeline.length === 0 && (
              <div className="rounded-2xl border border-sand bg-cream/70 px-5 py-10 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-soft text-emerald-deep">
                  <CalendarX2
                    className="size-5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="mt-4 font-display text-2xl text-ink">
                  Nenhum compromisso nesta data.
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  Escolha outra data, acompanhe novas reservas ou bloqueie um
                  horário para a equipe.
                </p>
                {!isSupabaseConfigured && date !== demoDate && (
                  <button
                    type="button"
                    onClick={() => selectDate(demoDate)}
                    className="mt-5 inline-flex items-center justify-center rounded-full border border-gold/40 bg-gold-soft/40 px-4 py-2 text-xs font-medium text-emerald-deep transition-colors hover:bg-gold-soft/70"
                  >
                    Ver dia de exemplo
                  </button>
                )}
              </div>
            )}

            {loadStatus === 'ready' && timeline.length > 0 && (
              <div className="space-y-3">
                {timeline.map((entry) =>
                  entry.type === 'appointment' ? (
                    <AppointmentCard
                      key={`appointment-${entry.item.id}`}
                      appointment={entry.item}
                      updatingId={updatingId}
                      updatingStatus={updatingStatus}
                      feedback={
                        feedback?.id === entry.item.id ? feedback : null
                      }
                      onUpdate={handleUpdate}
                    />
                  ) : (
                    <ScheduleBlockCard
                      key={`block-${entry.item.id}`}
                      block={entry.item}
                      isRemoving={removingBlockId === entry.item.id}
                      onRemove={handleRemoveBlock}
                    />
                  ),
                )}
              </div>
            )}
          </div>
        </section>

        <ServiceCatalog />
      </main>

      <footer className="mt-4 border-t border-sand/80 bg-ivory">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear}{` ${ownerClinic?.name || clinicContent.name} · Painel do dono`}</p>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" aria-hidden="true" />
            {isSupabaseConfigured
              ? 'Acesso protegido por RLS · sessão de staff'
              : 'Modo demonstração · dados em memória'}
          </span>
        </div>
      </footer>
    </div>
  )
}
