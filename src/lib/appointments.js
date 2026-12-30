import {
  DEFAULT_CLINIC,
  getCurrentClinicId,
  getDemoClinic,
  setDemoClinic,
} from './currentClinic'
import { supabase } from './supabase'
import { getPhoneError } from './phone'
import { CLINIC_LOGO_BUCKET } from './clinicLogo'
import { isValidServiceImageKey } from './serviceImages'

/**
 * Camada de dados de serviços e agendamentos.
 *
 * Toda consulta e gravação é limitada à clínica corrente definida pela rota
 * (getCurrentClinicId()). Os componentes não precisam conhecer o slug nem o id.
 *
 * Todas as funções resolvem com `{ data, error }` e nunca lançam exceções:
 * - modo real: erros do Supabase são traduzidos para um código estável;
 * - modo demonstração (`supabase === null`): usa um estado em memória, com
 *   serviços e agendamentos de exemplo, para a UI funcionar sem backend.
 *
 * O seed de demonstração fica sempre no próximo dia útil, às 10:00
 * (confirmado) e 11:30 (cancelado), permitindo testar conflito e cancelamento
 * de forma previsível.
 */

const CLINIC_TIME_ZONE = 'America/Sao_Paulo'
export const BOOKING_WINDOW_DAYS = 60
export const MIN_ADVANCE_HOURS = 4
const WEEKDAY_OPEN_MINUTES = 9 * 60
const WEEKDAY_CLOSE_MINUTES = 19 * 60
const SATURDAY_CLOSE_MINUTES = 14 * 60

const ACTIVE_STATUSES = ['pending', 'confirmed']

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/

const INITIAL_MOCK_SERVICES = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    clinic_id: DEFAULT_CLINIC.id,
    name: 'Limpeza de pele profunda',
    duration_minutes: 60,
    price: 180,
    active: true,
    image_key: null,
    created_at: '2026-01-01T12:00:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    clinic_id: DEFAULT_CLINIC.id,
    name: 'Peeling de diamante',
    duration_minutes: 50,
    price: 220,
    active: true,
    image_key: null,
    created_at: '2026-01-01T12:00:00.000Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    clinic_id: DEFAULT_CLINIC.id,
    name: 'Microagulhamento',
    duration_minutes: 75,
    price: 350,
    active: true,
    image_key: null,
    created_at: '2026-01-01T12:00:00.000Z',
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    clinic_id: DEFAULT_CLINIC.id,
    name: 'Drenagem linfática',
    duration_minutes: 60,
    price: 160,
    active: true,
    image_key: null,
    created_at: '2026-01-01T12:00:00.000Z',
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    clinic_id: DEFAULT_CLINIC.id,
    name: 'Radiofrequência (inativa)',
    duration_minutes: 60,
    price: 280,
    active: false,
    image_key: null,
    created_at: '2026-01-01T12:00:00.000Z',
  },
]

let mockServices = INITIAL_MOCK_SERVICES.map((service) => ({ ...service }))
let mockAppointments = []
let mockBlocks = []
let mockSequence = 0
let mockBlockSequence = 0
let mockServiceSequence = 0

const SERVICE_COLUMNS =
  'id, name, duration_minutes, price, active, image_key, created_at'

const clinicClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: CLINIC_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function errorResult(code, message) {
  return { data: null, error: { code, message } }
}

function listErrorResult(code, message) {
  return { data: [], error: { code, message } }
}

function getClinicNow() {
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

function addDays(dateIso, days) {
  const date = new Date(`${dateIso}T12:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function getWeekday(dateIso) {
  return new Date(`${dateIso}T12:00:00.000Z`).getUTCDay()
}

function isValidDate(dateIso) {
  if (typeof dateIso !== 'string' || !DATE_PATTERN.test(dateIso)) return false

  const date = new Date(`${dateIso}T12:00:00.000Z`)
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === dateIso
  )
}

function normalizeTime(value) {
  if (typeof value !== 'string') return null

  const match = value.trim().match(TIME_PATTERN)
  return match ? `${match[1]}:${match[2]}` : null
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

function getBusinessCloseMinutes(dateIso) {
  const weekday = getWeekday(dateIso)

  if (weekday === 0) return null // domingo fechado
  if (weekday === 6) return SATURDAY_CLOSE_MINUTES

  return WEEKDAY_CLOSE_MINUTES
}

function getNextOpenDay() {
  let candidate = addDays(getClinicNow().date, 1)

  while (getBusinessCloseMinutes(candidate) === null) {
    candidate = addDays(candidate, 1)
  }

  return candidate
}

function getMinimumStart() {
  const now = getClinicNow()
  const totalMinutes = now.minutes + MIN_ADVANCE_HOURS * 60

  return {
    date: addDays(now.date, Math.floor(totalMinutes / 1440)),
    minutes: totalMinutes % 1440,
  }
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA
}

function generateUuid() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  // Fallback para ambientes sem Web Crypto (não usado em navegadores atuais).
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0
    const value = char === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

const OWNER_STATUS_OPTIONS = ['confirmed', 'completed', 'cancelled', 'no_show']

function mapOwnerError(error, fallbackMessage) {
  if (error?.code === '42501') {
    return {
      code: 'PERMISSION_DENIED',
      message:
        'Acesso restrito ao painel. Entre com uma conta owner/staff para continuar.',
    }
  }

  if (error?.code === 'PGRST116' || error?.code === '22P02') {
    return {
      code: 'NOT_FOUND',
      message: 'Agendamento não encontrado. Atualize a agenda e tente novamente.',
    }
  }

  return mapDatabaseError(error, fallbackMessage)
}

function mapBlockError(error, fallbackMessage) {
  if (error?.code === 'P0001' || error?.code === '23P01') {
    return {
      code: 'BLOCK_CONFLICT',
      message:
        'Este intervalo conflita com um agendamento ou outro bloqueio.',
    }
  }

  if (error?.code === '42P01') {
    return {
      code: 'SCHEMA_NOT_READY',
      message:
        'A gestão de bloqueios ainda não está disponível. Aplique o schema atualizado no Supabase.',
    }
  }

  if (error?.code === '23514') {
    return {
      code: 'VALIDATION_ERROR',
      message: 'Os dados do bloqueio não são válidos.',
    }
  }

  return mapOwnerError(error, fallbackMessage)
}

function normalizeAppointmentRow(row) {
  const relation = row.services
  const service = Array.isArray(relation) ? relation[0] : relation
  const appointment = { ...row }

  delete appointment.services

  return {
    ...appointment,
    service: service ?? null,
  }
}

function mapDatabaseError(error, fallbackMessage) {
  const message = String(error?.message ?? '').toLowerCase()

  if (
    error?.status === 0 ||
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message:
        'Não foi possível conectar. Verifique sua internet e tente novamente.',
    }
  }

  switch (error?.code) {
    case '23P01':
      return {
        code: 'SLOT_CONFLICT',
        message:
          'Este horário acabou de ser reservado. Escolha outro horário disponível.',
      }
    case 'P0001':
      return {
        code: 'SLOT_CONFLICT',
        message:
          'Este horário não está disponível. Escolha outro horário ou data.',
      }
    case '23503':
      return {
        code: 'SERVICE_NOT_FOUND',
        message: 'O serviço selecionado não está mais disponível.',
      }
    case '23514':
    case '22007':
      return {
        code: 'VALIDATION_ERROR',
        message: 'Os dados do agendamento não são válidos. Revise e tente novamente.',
      }
    case '42501':
      return {
        code: 'PERMISSION_DENIED',
        message:
          'Não foi possível concluir a reserva. Entre em contato com a clínica.',
      }
    default:
      return {
        code: 'DATABASE_ERROR',
        message: fallbackMessage,
      }
  }
}

function buildMockAppointments() {
  const seedDate = getNextOpenDay()
  const createdAt = '2026-01-01T12:00:00.000Z'

  return [
    {
      id: 'demo-seed-1',
      clinic_id: DEFAULT_CLINIC.id,
      service_id: mockServices[0].id,
      appointment_date: seedDate,
      start_time: '10:00',
      end_time: '11:00',
      customer_name: 'Cliente demonstração',
      customer_phone: '11999990000',
      notes: null,
      status: 'confirmed',
      created_at: createdAt,
    },
    {
      id: 'demo-seed-2',
      clinic_id: DEFAULT_CLINIC.id,
      service_id: mockServices[1].id,
      appointment_date: seedDate,
      start_time: '11:30',
      end_time: '12:20',
      customer_name: 'Cliente demonstração',
      customer_phone: '11999990001',
      notes: null,
      status: 'cancelled',
      created_at: createdAt,
    },
  ]
}

function buildMockBlocks() {
  const seedDate = getNextOpenDay()
  const createdAt = '2026-01-01T12:00:00.000Z'

  return [
    {
      id: 'demo-block-1',
      clinic_id: DEFAULT_CLINIC.id,
      block_date: seedDate,
      start_time: '13:00',
      end_time: '14:00',
      reason: 'Intervalo / Almoço',
      created_at: createdAt,
    },
  ]
}

function seedMockState() {
  mockServices = INITIAL_MOCK_SERVICES.map((service) => ({ ...service }))
  mockAppointments = buildMockAppointments()
  mockBlocks = buildMockBlocks()
  mockSequence = 0
  mockBlockSequence = 0
  mockServiceSequence = 0
}

seedMockState()

/**
 * Restaura serviços, agendamentos e bloqueios de demonstração. Útil em testes
 * e em um eventual botão "reiniciar demonstração"; não afeta o Supabase real.
 */
export function resetMockAppointments() {
  seedMockState()
}

function normalizeServices(services, clinicId) {
  return services
    .filter(
      (service) =>
        service.active && service.clinic_id === clinicId,
    )
    .map((service) => ({ ...service }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

async function fetchOccupiedSlots(appointmentDate, clinicId) {
  if (!supabase) {
    const appointments = mockAppointments
      .filter(
        (appointment) =>
          appointment.clinic_id === clinicId &&
          appointment.appointment_date === appointmentDate &&
          ACTIVE_STATUSES.includes(appointment.status),
      )
      .map((appointment) => ({
        appointment_date: appointment.appointment_date,
        start_time: appointment.start_time,
        end_time: appointment.end_time,
      }))

    const blocks = mockBlocks
      .filter(
        (block) =>
          block.clinic_id === clinicId &&
          block.block_date === appointmentDate,
      )
      .map((block) => ({
        appointment_date: block.block_date,
        start_time: block.start_time,
        end_time: block.end_time,
      }))

    return {
      data: [...appointments, ...blocks].sort((a, b) =>
        a.start_time.localeCompare(b.start_time),
      ),
      error: null,
    }
  }

  const { data, error } = await supabase
    .from('busy_slots')
    .select('appointment_date, start_time, end_time')
    .eq('clinic_id', clinicId)
    .eq('appointment_date', appointmentDate)
    .order('start_time', { ascending: true })

  if (error) {
    const mapped = mapDatabaseError(
      error,
      'Não foi possível consultar a agenda.',
    )
    return listErrorResult(mapped.code, mapped.message)
  }

  const slots = (data ?? [])
    .map((slot) => ({
      appointment_date: slot.appointment_date,
      start_time: normalizeTime(slot.start_time),
      end_time: normalizeTime(slot.end_time),
    }))
    .filter((slot) => slot.start_time && slot.end_time)

  return { data: slots, error: null }
}

function parseServicePayload(input, { requireAll = false } = {}) {
  const payload = {}

  if (requireAll || input?.name !== undefined) {
    const name = typeof input?.name === 'string' ? input.name.trim() : ''
    if (name.length < 2 || name.length > 120) {
      return errorResult(
        'VALIDATION_ERROR',
        'O nome do serviço deve ter entre 2 e 120 caracteres.',
      )
    }
    payload.name = name
  }

  if (requireAll || input?.duration_minutes !== undefined) {
    const duration = Number(input?.duration_minutes)
    if (
      !Number.isInteger(duration) ||
      duration < 15 ||
      duration > 480 ||
      duration % 5 !== 0
    ) {
      return errorResult(
        'VALIDATION_ERROR',
        'A duração deve ser um múltiplo de 5 entre 15 e 480 minutos.',
      )
    }
    payload.duration_minutes = duration
  }

  if (requireAll || input?.price !== undefined) {
    const rawPrice =
      typeof input?.price === 'string'
        ? input.price.trim().replace(',', '.')
        : input?.price
    const price = Number(rawPrice)

    if (rawPrice === '' || !Number.isFinite(price) || price < 0) {
      return errorResult('VALIDATION_ERROR', 'Informe um preço válido.')
    }

    payload.price = Math.round(price * 100) / 100
  }

  if (requireAll || input?.active !== undefined) {
    payload.active = input?.active === undefined ? true : input.active === true
  }

  if (requireAll || input?.image_key !== undefined) {
    const imageKey = String(input?.image_key ?? '').trim()
    if (!imageKey) {
      payload.image_key = null
    } else if (!isValidServiceImageKey(imageKey)) {
      return errorResult(
        'VALIDATION_ERROR',
        'Escolha uma imagem válida da galeria.',
      )
    } else {
      payload.image_key = imageKey
    }
  }

  if (!requireAll && Object.keys(payload).length === 0) {
    return errorResult('VALIDATION_ERROR', 'Informe ao menos um campo do serviço.')
  }

  return { data: payload, error: null }
}

/**
 * Lista todos os serviços, inclusive inativos, para o painel do staff.
 * No Supabase depende da RLS de owner/staff; no demo lê o estado local.
 *
 * Retorna { data: Service[], error }.
 */
export async function listAllServices() {
  const clinicId = getCurrentClinicId()
  if (!supabase) {
    return {
      data: mockServices
        .filter((service) => service.clinic_id === clinicId)
        .map((service) => ({ ...service }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      error: null,
    }
  }

  const { data, error } = await supabase
    .from('services')
    .select(SERVICE_COLUMNS)
    .eq('clinic_id', clinicId)
    .order('name', { ascending: true })

  if (error) {
    return {
      data: [],
      error: mapOwnerError(
        error,
        'Não foi possível carregar o catálogo de serviços.',
      ),
    }
  }

  return { data: data ?? [], error: null }
}

/**
 * Cria um serviço. Requer staff autenticado no modo Supabase.
 *
 * @param {{ name: string, duration_minutes: number, price: number|string, active?: boolean, image_key?: string|null }} input
 * @returns {Promise<{ data: object|null, error: object|null }>}
 */
export async function createService(input) {
  const clinicId = getCurrentClinicId()
  const parsed = parseServicePayload(input, { requireAll: true })
  if (parsed.error) return parsed

  if (!supabase) {
    const service = {
      id: `demo-service-${String(++mockServiceSequence).padStart(3, '0')}`,
      clinic_id: clinicId,
      ...parsed.data,
      created_at: new Date().toISOString(),
    }

    mockServices.push(service)
    return { data: { ...service }, error: null }
  }

  const { data, error } = await supabase
    .from('services')
    .insert({ ...parsed.data, clinic_id: clinicId })
    .select(SERVICE_COLUMNS)
    .single()

  if (error) {
    return {
      data: null,
      error: mapOwnerError(error, 'Não foi possível cadastrar o serviço.'),
    }
  }

  return { data, error: null }
}

/**
 * Edita um serviço existente; aceita atualização parcial (ex.: só active).
 * Nunca apaga o registro para preservar o histórico de agendamentos.
 *
 * @param {string} serviceId
 * @param {object} input
 * @returns {Promise<{ data: object|null, error: object|null }>}
 */
export async function updateService(serviceId, input) {
  const clinicId = getCurrentClinicId()
  if (!serviceId || typeof serviceId !== 'string') {
    return errorResult('VALIDATION_ERROR', 'Serviço inválido.')
  }

  const parsed = parseServicePayload(input)
  if (parsed.error) return parsed

  if (!supabase) {
    const index = mockServices.findIndex(
      (service) =>
        service.id === serviceId && service.clinic_id === clinicId,
    )

    if (index === -1) {
      return errorResult('NOT_FOUND', 'Serviço não encontrado.')
    }

    mockServices[index] = { ...mockServices[index], ...parsed.data }
    return { data: { ...mockServices[index] }, error: null }
  }

  const { data, error } = await supabase
    .from('services')
    .update(parsed.data)
    .eq('id', serviceId)
    .eq('clinic_id', clinicId)
    .select(SERVICE_COLUMNS)
    .single()

  if (error) {
    return {
      data: null,
      error: mapOwnerError(error, 'Não foi possível atualizar o serviço.'),
    }
  }

  return { data, error: null }
}

/**
 * Lista os serviços ativos, ordenados por nome, para o agendamento público.
 * Retorna { data: Service[], error }.
 */
export async function listActiveServices() {
  const clinicId = getCurrentClinicId()
  if (!supabase) {
    return { data: normalizeServices(mockServices, clinicId), error: null }
  }

  const { data, error } = await supabase
    .from('services')
    .select(SERVICE_COLUMNS)
    .eq('clinic_id', clinicId)
    .eq('active', true)
    .order('name', { ascending: true })

  if (error) {
    return {
      data: [],
      error: mapDatabaseError(error, 'Não foi possível carregar os serviços.'),
    }
  }

  return { data: data ?? [], error: null }
}

/**
 * Lista os agendamentos de um período (inclusive) com os dados do serviço.
 * Requer staff autenticado no modo Supabase (RLS); no modo demonstração lê o
 * estado em memória, incluindo reservas criadas nesta sessão.
 *
 * Retorna { data: AppointmentWithService[], error }.
 */
export async function listAppointmentsByDateRange(startDate, endDate) {
  const clinicId = getCurrentClinicId()
  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate) ||
    startDate > endDate
  ) {
    return listErrorResult(
      'INVALID_DATE',
      'Informe um período de datas válido no formato AAAA-MM-DD.',
    )
  }

  if (!supabase) {
    const rows = mockAppointments
      .filter(
        (appointment) =>
          appointment.clinic_id === clinicId &&
          appointment.appointment_date >= startDate &&
          appointment.appointment_date <= endDate,
      )
      .map((appointment) => {
        const service = mockServices.find(
          (mockService) =>
            mockService.id === appointment.service_id &&
            mockService.clinic_id === clinicId,
        )

        return {
          ...appointment,
          service: service ? { ...service } : null,
        }
      })
      .sort(
        (a, b) =>
          a.appointment_date.localeCompare(b.appointment_date) ||
          a.start_time.localeCompare(b.start_time),
      )

    return { data: rows, error: null }
  }

  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, appointment_date, start_time, end_time, customer_name, customer_phone, notes, status, service_id, services(id, name, duration_minutes, price)',
    )
    .eq('clinic_id', clinicId)
    .gte('appointment_date', startDate)
    .lte('appointment_date', endDate)
    .order('appointment_date', { ascending: true })
    .order('start_time', { ascending: true })

  if (error) {
    const mapped = mapOwnerError(
      error,
      'Não foi possível carregar a agenda do período.',
    )
    return listErrorResult(mapped.code, mapped.message)
  }

  return {
    data: (data ?? []).map(normalizeAppointmentRow),
    error: null,
  }
}

/**
 * Lista os agendamentos de uma data com os dados do serviço, para o painel.
 * Requer staff autenticado no modo Supabase (RLS); no modo demonstração lê o
 * estado em memória, incluindo reservas criadas nesta sessão.
 *
 * Retorna { data: AppointmentWithService[], error }.
 */
export async function listAppointmentsByDate(appointmentDate) {
  return listAppointmentsByDateRange(appointmentDate, appointmentDate)
}

/**
 * Lista os bloqueios de horário de um período (inclusive), para o painel.
 * No Supabase requer staff autenticado (RLS); no modo demonstração lê o
 * estado local.
 *
 * Retorna { data: ScheduleBlock[], error }.
 */
export async function listScheduleBlocksByDateRange(startDate, endDate) {
  const clinicId = getCurrentClinicId()
  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate) ||
    startDate > endDate
  ) {
    return listErrorResult(
      'INVALID_DATE',
      'Informe um período de datas válido no formato AAAA-MM-DD.',
    )
  }

  if (!supabase) {
    return {
      data: mockBlocks
        .filter(
          (block) =>
            block.clinic_id === clinicId &&
            block.block_date >= startDate && block.block_date <= endDate,
        )
        .map((block) => ({ ...block }))
        .sort(
          (a, b) =>
            a.block_date.localeCompare(b.block_date) ||
            a.start_time.localeCompare(b.start_time),
        ),
      error: null,
    }
  }

  // PostgREST: use uma projeção universal e uma única ordenação servidor.
  // A ordenação secundária por start_time é feita no cliente para evitar
  // parâmetros de select/order frágeis e o HTTP 400 na tabela de bloqueios.
  const { data, error } = await supabase
    .from('schedule_blocks')
    .select('*')
    .eq('clinic_id', clinicId)
    .gte('block_date', startDate)
    .lte('block_date', endDate)
    .order('block_date', { ascending: true })

  if (error) {
    const mapped = mapBlockError(
      error,
      'Não foi possível carregar os bloqueios de horário.',
    )
    return listErrorResult(mapped.code, mapped.message)
  }

  const blocks = (data ?? []).sort(
    (a, b) =>
      String(a.block_date).localeCompare(String(b.block_date)) ||
      String(a.start_time).localeCompare(String(b.start_time)),
  )

  return { data: blocks, error: null }
}

/**
 * Cria um bloqueio de horário para o staff. O backend valida conflitos com
 * agendamentos ativos e com outros bloqueios.
 *
 * @param {{ blockDate: string, startTime: string, endTime: string, reason?: string }} input
 * @returns {Promise<{ data: object | null, error: object | null }>}
 */
export async function createScheduleBlock(input) {
  const clinicId = getCurrentClinicId()
  const blockDate = input?.blockDate
  const startTime = normalizeTime(input?.startTime)
  const endTime = normalizeTime(input?.endTime)
  const reason =
    typeof input?.reason === 'string' ? input.reason.trim() : ''

  if (!isValidDate(blockDate)) {
    return errorResult(
      'INVALID_DATE',
      'Informe uma data válida no formato AAAA-MM-DD.',
    )
  }

  if (!startTime || !endTime) {
    return errorResult(
      'INVALID_TIME',
      'Informe horários de início e fim no formato HH:MM.',
    )
  }

  if (startTime >= endTime) {
    return errorResult(
      'VALIDATION_ERROR',
      'O horário final deve ser posterior ao inicial.',
    )
  }

  if (reason.length > 200) {
    return errorResult(
      'VALIDATION_ERROR',
      'O motivo deve ter no máximo 200 caracteres.',
    )
  }

  if (!supabase) {
    const appointmentConflict = mockAppointments.some(
      (appointment) =>
        appointment.clinic_id === clinicId &&
        appointment.appointment_date === blockDate &&
        ACTIVE_STATUSES.includes(appointment.status) &&
        startTime < appointment.end_time &&
        appointment.start_time < endTime,
    )

    const blockConflict = mockBlocks.some(
      (block) =>
        block.clinic_id === clinicId &&
        block.block_date === blockDate &&
        startTime < block.end_time &&
        block.start_time < endTime,
    )

    if (appointmentConflict || blockConflict) {
      return errorResult(
        'BLOCK_CONFLICT',
        'Este intervalo conflita com um agendamento ou outro bloqueio.',
      )
    }

    const block = {
      id: `demo-block-${String(++mockBlockSequence).padStart(3, '0')}`,
      clinic_id: clinicId,
      block_date: blockDate,
      start_time: startTime,
      end_time: endTime,
      reason: reason || null,
      created_at: new Date().toISOString(),
    }

    mockBlocks.push(block)
    return { data: { ...block }, error: null }
  }

  const { data, error } = await supabase
    .from('schedule_blocks')
    .insert({
      clinic_id: clinicId,
      block_date: blockDate,
      start_time: startTime,
      end_time: endTime,
      reason: reason || null,
    })
    .select('id, block_date, start_time, end_time, reason, created_at')
    .single()

  if (error) {
    return {
      data: null,
      error: mapBlockError(
        error,
        'Não foi possível criar o bloqueio de horário.',
      ),
    }
  }

  return { data, error: null }
}

/**
 * Remove um bloqueio de horário (desbloqueia o intervalo).
 *
 * Retorna { data: { id } | null, error }.
 */
export async function deleteScheduleBlock(blockId) {
  const clinicId = getCurrentClinicId()
  if (!blockId || typeof blockId !== 'string') {
    return errorResult('VALIDATION_ERROR', 'Bloqueio inválido.')
  }

  if (!supabase) {
    const index = mockBlocks.findIndex(
      (block) =>
        block.id === blockId && block.clinic_id === clinicId,
    )

    if (index === -1) {
      return errorResult('NOT_FOUND', 'Bloqueio não encontrado.')
    }

    mockBlocks.splice(index, 1)
    return { data: { id: blockId }, error: null }
  }

  const { data, error } = await supabase
    .from('schedule_blocks')
    .delete()
    .eq('id', blockId)
    .eq('clinic_id', clinicId)
    .select('id')
    .single()

  if (error) {
    return {
      data: null,
      error: mapBlockError(error, 'Não foi possível remover o bloqueio.'),
    }
  }

  return { data, error: null }
}

/**
 * Altera o status de um agendamento a partir do painel do dono.
 * Transições expostas na UI: pending/confirmed → confirmed/completed/cancelled.
 *
 * Retorna { data: { id, status } | null, error }.
 */
export async function updateAppointmentStatus(appointmentId, nextStatus) {
  const clinicId = getCurrentClinicId()
  if (!appointmentId || typeof appointmentId !== 'string') {
    return errorResult('VALIDATION_ERROR', 'Agendamento inválido.')
  }

  if (!OWNER_STATUS_OPTIONS.includes(nextStatus)) {
    return errorResult('VALIDATION_ERROR', 'Status de agendamento inválido.')
  }

  if (!supabase) {
    const appointment = mockAppointments.find(
      (item) =>
        item.id === appointmentId &&
        item.clinic_id === clinicId,
    )

    if (!appointment) {
      return errorResult(
        'NOT_FOUND',
        'Agendamento não encontrado. Atualize a agenda e tente novamente.',
      )
    }

    appointment.status = nextStatus
    return { data: { id: appointment.id, status: nextStatus }, error: null }
  }

  const { data, error } = await supabase
    .from('appointments')
    .update({ status: nextStatus })
    .eq('id', appointmentId)
    .eq('clinic_id', clinicId)
    .select('id, status')
    .single()

  if (error) {
    return {
      data: null,
      error: mapOwnerError(
        error,
        'Não foi possível atualizar o status do agendamento.',
      ),
    }
  }

  return { data, error: null }
}

/**
 * Retorna os intervalos já ocupados em uma data (somente pending/confirmed,
 * portanto cancelados não bloqueiam). Cada item traz start_time e end_time,
 * que refletem a duração integral do serviço reservado.
 *
 * Retorna { data: Array<{ appointment_date, start_time, end_time }>, error }.
 */
export async function getOccupiedSlots(appointmentDate) {
  const clinicId = getCurrentClinicId()
  if (!isValidDate(appointmentDate)) {
    return listErrorResult(
      'INVALID_DATE',
      'Informe uma data válida no formato AAAA-MM-DD.',
    )
  }

  return fetchOccupiedSlots(appointmentDate, clinicId)
}

/**
 * Cria uma reserva pending verificando serviço ativo, janela de agendamento,
 * horário de funcionamento, antecedência mínima e conflito de horário.
 *
 * O `id` é gerado no cliente para que a confirmação não dependa de um SELECT
 * público em appointments (a tabela não é legível por anon). Em produção, a
 * constraint de exclusão do banco é a garantia final contra double booking.
 *
 * @param {{
 *   serviceId: string,
 *   appointmentDate: string,
 *   startTime: string,
 *   customerName: string,
 *   customerPhone: string,
 *   notes?: string,
 * }} input
 * @returns {Promise<{ data: object | null, error: { code: string, message: string } | null }>}
 */
export async function createAppointment(input) {
  try {
    return await createAppointmentInternal(input)
  } catch (error) {
    const message = String(error?.message ?? '').toLowerCase()
    const isNetworkError =
      error?.name === 'TypeError' ||
      message.includes('failed to fetch') ||
      message.includes('network') ||
      message.includes('load failed') ||
      message.includes('fetch')

    return errorResult(
      isNetworkError ? 'NETWORK_ERROR' : 'SERVER_ERROR',
      isNetworkError
        ? 'Não foi possível conectar. Verifique sua internet e tente novamente.'
        : 'O servidor não conseguiu concluir o agendamento. Tente novamente em instantes.',
    )
  }
}

async function createAppointmentInternal(input) {
  const clinicId = getCurrentClinicId()
  const serviceId = typeof input?.serviceId === 'string' ? input.serviceId.trim() : ''
  const appointmentDate = input?.appointmentDate
  const startTime = normalizeTime(input?.startTime)
  const customerName =
    typeof input?.customerName === 'string' ? input.customerName.trim() : ''
  const customerPhone =
    typeof input?.customerPhone === 'string' ? input.customerPhone.trim() : ''
  const notes = typeof input?.notes === 'string' ? input.notes.trim() : ''

  if (!serviceId) {
    return errorResult('VALIDATION_ERROR', 'Selecione um serviço.')
  }

  if (!isValidDate(appointmentDate)) {
    return errorResult(
      'INVALID_DATE',
      'Informe uma data válida no formato AAAA-MM-DD.',
    )
  }

  if (!startTime) {
    return errorResult('INVALID_TIME', 'Informe um horário válido no formato HH:MM.')
  }

  if (customerName.length < 2 || customerName.length > 120) {
    return errorResult(
      'VALIDATION_ERROR',
      'Informe o nome completo (entre 2 e 120 caracteres).',
    )
  }

  const phoneError = getPhoneError(customerPhone)

  if (phoneError) {
    return errorResult('VALIDATION_ERROR', phoneError)
  }

  if (notes.length > 1000) {
    return errorResult(
      'VALIDATION_ERROR',
      'As observações devem ter no máximo 1000 caracteres.',
    )
  }

  const today = getClinicNow().date
  const latestDate = addDays(today, BOOKING_WINDOW_DAYS)

  if (appointmentDate < today) {
    return errorResult('DATE_OUT_OF_RANGE', 'Não é possível agendar em uma data passada.')
  }

  if (appointmentDate > latestDate) {
    return errorResult(
      'DATE_OUT_OF_RANGE',
      `Agendamentos podem ser feitos com até ${BOOKING_WINDOW_DAYS} dias de antecedência.`,
    )
  }

  const startMinutes = timeToMinutes(startTime)
  const minimumStart = getMinimumStart()

  if (
    appointmentDate < minimumStart.date ||
    (appointmentDate === minimumStart.date &&
      startMinutes < minimumStart.minutes)
  ) {
    return errorResult(
      'MIN_ADVANCE',
      `Agende com pelo menos ${MIN_ADVANCE_HOURS} horas de antecedência.`,
    )
  }

  const businessClose = getBusinessCloseMinutes(appointmentDate)

  if (businessClose === null) {
    return errorResult(
      'CLOSED_DAY',
      'A clínica não atende aos domingos. Escolha outro dia.',
    )
  }

  let service = null

  if (!supabase) {
    service = mockServices.find(
      (mockService) =>
        mockService.id === serviceId &&
        mockService.clinic_id === clinicId &&
        mockService.active,
    )
  } else {
    const { data, error } = await supabase
      .from('services')
      .select('id, name, duration_minutes, price, active')
      .eq('id', serviceId)
      .eq('clinic_id', clinicId)
      .eq('active', true)
      .maybeSingle()

    if (error) {
      return {
        data: null,
        error: mapDatabaseError(
          error,
          'Não foi possível validar o serviço selecionado.',
        ),
      }
    }

    service = data
  }

  if (!service) {
    return errorResult(
      'SERVICE_NOT_FOUND',
      'O serviço selecionado não está disponível.',
    )
  }

  const endMinutes = startMinutes + service.duration_minutes

  if (
    startMinutes < WEEKDAY_OPEN_MINUTES ||
    endMinutes > businessClose
  ) {
    return errorResult(
      'OUTSIDE_BUSINESS_HOURS',
      'O horário escolhido está fora do funcionamento da clínica.',
    )
  }

  const occupied = await fetchOccupiedSlots(appointmentDate, clinicId)

  if (occupied.error) {
    return { data: null, error: occupied.error }
  }

  const hasConflict = occupied.data.some((slot) => {
    const slotStart = timeToMinutes(slot.start_time)
    const slotEnd = timeToMinutes(slot.end_time)
    return rangesOverlap(startMinutes, endMinutes, slotStart, slotEnd)
  })

  if (hasConflict) {
    return errorResult(
      'SLOT_CONFLICT',
      'Este horário já está reservado. Escolha outro horário disponível.',
    )
  }

  const startsAt = minutesToTime(startMinutes)
  const endsAt = minutesToTime(endMinutes)
  const createdAt = new Date().toISOString()
  const id = supabase
    ? generateUuid()
    : `demo-appointment-${String(++mockSequence).padStart(3, '0')}`

  const payload = {
    id,
    clinic_id: clinicId,
    service_id: service.id,
    appointment_date: appointmentDate,
    start_time: startsAt,
    end_time: endsAt,
    customer_name: customerName,
    customer_phone: customerPhone,
    notes: notes || null,
    status: 'pending',
  }

  if (!supabase) {
    const appointment = { ...payload, created_at: createdAt }
    mockAppointments.push(appointment)
    return { data: { ...appointment }, error: null }
  }

  // Sem `.select()`: anon não tem SELECT em appointments. O id gerado no
  // cliente permite devolver a confirmação sem expor a tabela.
  const { error } = await supabase.from('appointments').insert(payload)

  if (error) {
    return {
      data: null,
      error: mapDatabaseError(
        error,
        'O servidor não conseguiu concluir o agendamento. Tente novamente em instantes.',
      ),
    }
  }

  return { data: { ...payload, created_at: createdAt }, error: null }
}

/**
 * Cria um agendamento manual pelo painel do staff.
 *
 * Diferente da reserva pública, não aplica a janela de 60 dias nem a
 * antecedência mínima de 4h: o dono pode encaixar horários do dia. Ainda
 * respeita funcionamento da clínica, duração do serviço, agendamentos ativos
 * e bloqueios. O registro nasce como `confirmed`.
 *
 * @param {{ serviceId: string, appointmentDate: string, startTime: string, customerName: string, customerPhone: string, notes?: string }} input
 * @returns {Promise<{ data: object|null, error: object|null }>}
 */
export async function createManualAppointment(input) {
  const clinicId = getCurrentClinicId()
  const serviceId =
    typeof input?.serviceId === 'string' ? input.serviceId.trim() : ''
  const appointmentDate = input?.appointmentDate
  const startTime = normalizeTime(input?.startTime)
  const customerName =
    typeof input?.customerName === 'string' ? input.customerName.trim() : ''
  const customerPhone =
    typeof input?.customerPhone === 'string' ? input.customerPhone.trim() : ''
  const notes = typeof input?.notes === 'string' ? input.notes.trim() : ''

  if (!serviceId) {
    return errorResult('VALIDATION_ERROR', 'Selecione um serviço.')
  }

  if (!isValidDate(appointmentDate)) {
    return errorResult(
      'INVALID_DATE',
      'Informe uma data válida no formato AAAA-MM-DD.',
    )
  }

  if (!startTime) {
    return errorResult(
      'INVALID_TIME',
      'Informe um horário válido no formato HH:MM.',
    )
  }

  if (customerName.length < 2 || customerName.length > 120) {
    return errorResult(
      'VALIDATION_ERROR',
      'Informe o nome completo (entre 2 e 120 caracteres).',
    )
  }

  if (customerPhone.length < 8 || customerPhone.length > 30) {
    return errorResult(
      'VALIDATION_ERROR',
      'Informe um telefone válido com DDD (entre 8 e 30 caracteres).',
    )
  }

  if (notes.length > 1000) {
    return errorResult(
      'VALIDATION_ERROR',
      'As observações devem ter no máximo 1000 caracteres.',
    )
  }

  if (appointmentDate < getClinicNow().date) {
    return errorResult(
      'DATE_OUT_OF_RANGE',
      'Não é possível criar um agendamento em uma data passada.',
    )
  }

  const businessClose = getBusinessCloseMinutes(appointmentDate)

  if (businessClose === null) {
    return errorResult(
      'CLOSED_DAY',
      'A clínica não atende aos domingos. Escolha outra data.',
    )
  }

  let service = null

  if (!supabase) {
    service = mockServices.find(
      (mockService) =>
        mockService.id === serviceId &&
        mockService.clinic_id === clinicId &&
        mockService.active,
    )
  } else {
    const { data, error } = await supabase
      .from('services')
      .select('id, name, duration_minutes, price, active')
      .eq('id', serviceId)
      .eq('clinic_id', clinicId)
      .eq('active', true)
      .maybeSingle()

    if (error) {
      return {
        data: null,
        error: mapOwnerError(
          error,
          'Não foi possível validar o serviço selecionado.',
        ),
      }
    }

    service = data
  }

  if (!service) {
    return errorResult(
      'SERVICE_NOT_FOUND',
      'O serviço selecionado não está disponível.',
    )
  }

  const startMinutes = timeToMinutes(startTime)
  const endMinutes = startMinutes + service.duration_minutes

  if (
    startMinutes < WEEKDAY_OPEN_MINUTES ||
    endMinutes > businessClose
  ) {
    return errorResult(
      'OUTSIDE_BUSINESS_HOURS',
      'O horário escolhido está fora do funcionamento da clínica.',
    )
  }

  const occupied = await fetchOccupiedSlots(appointmentDate, clinicId)

  if (occupied.error) {
    return { data: null, error: occupied.error }
  }

  const hasConflict = occupied.data.some((slot) => {
    const slotStart = timeToMinutes(slot.start_time)
    const slotEnd = timeToMinutes(slot.end_time)
    return rangesOverlap(startMinutes, endMinutes, slotStart, slotEnd)
  })

  if (hasConflict) {
    return errorResult(
      'SLOT_CONFLICT',
      'Este horário está ocupado por um atendimento ou bloqueio. Escolha outro horário.',
    )
  }

  const startsAt = minutesToTime(startMinutes)
  const endsAt = minutesToTime(endMinutes)
  const createdAt = new Date().toISOString()
  const appointment = {
    id: supabase
      ? generateUuid()
      : `demo-manual-${String(++mockSequence).padStart(3, '0')}`,
    clinic_id: clinicId,
    service_id: service.id,
    appointment_date: appointmentDate,
    start_time: startsAt,
    end_time: endsAt,
    customer_name: customerName,
    customer_phone: customerPhone,
    notes: notes || null,
    status: 'confirmed',
    created_at: createdAt,
    service: {
      id: service.id,
      name: service.name,
      duration_minutes: service.duration_minutes,
      price: service.price,
    },
  }

  const payload = {
    id: appointment.id,
    clinic_id: appointment.clinic_id,
    service_id: appointment.service_id,
    appointment_date: appointment.appointment_date,
    start_time: appointment.start_time,
    end_time: appointment.end_time,
    customer_name: appointment.customer_name,
    customer_phone: appointment.customer_phone,
    notes: appointment.notes,
    status: appointment.status,
  }

  if (!supabase) {
    mockAppointments.push(payload)
    return { data: appointment, error: null }
  }

  const { error } = await supabase.from('appointments').insert(payload)

  if (error) {
    return {
      data: null,
      error: mapOwnerError(
        error,
        'Não foi possível criar o agendamento manual.',
      ),
    }
  }

  return { data: appointment, error: null }
}

// -----------------------------------------------------------------------------
// Clínica da conta e onboarding self-service
// -----------------------------------------------------------------------------

function mapOnboardingError(error, fallbackMessage) {
  const message = String(error?.message ?? '')
  const normalized = message.toLowerCase()

  if (
    error?.name === 'TypeError' ||
    normalized.includes('failed to fetch') ||
    normalized.includes('network') ||
    normalized.includes('fetch')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message:
        'Não foi possível conectar. Verifique sua internet e tente novamente.',
    }
  }

  if (
    error?.code === '23505' ||
    normalized.includes('slug_taken') ||
    normalized.includes('duplicate key')
  ) {
    return {
      code: 'SLUG_TAKEN',
      message:
        'Este endereço já está em uso. Escolha outro slug para sua página.',
    }
  }

  if (normalized.includes('invalid_slug')) {
    return {
      code: 'INVALID_SLUG',
      message:
        'Use de 3 a 40 caracteres, com letras minúsculas, números e hífens.',
    }
  }

  if (normalized.includes('invalid_whatsapp')) {
    return {
      code: 'INVALID_WHATSAPP',
      message: 'Informe um WhatsApp válido com DDD.',
    }
  }

  if (normalized.includes('invalid_logo_url')) {
    return {
      code: 'INVALID_LOGO_URL',
      message: 'Informe uma URL https válida para o logo ou deixe em branco.',
    }
  }

  if (normalized.includes('invalid_services')) {
    return {
      code: 'INVALID_SERVICES',
      message:
        'Revise os serviços: nome, duração e preço precisam ser válidos.',
    }
  }

  if (
    normalized.includes('auth_required') ||
    error?.code === '42501' ||
    error?.code === 'PGRST301'
  ) {
    return {
      code: 'AUTH_REQUIRED',
      message: 'Entre novamente na sua conta para continuar.',
    }
  }

  return {
    code: 'ONBOARDING_ERROR',
    message: fallbackMessage,
  }
}

/**
 * Clínica vinculada à conta autenticada (RPC get_owner_clinic).
 * Retorna { data: clinic | null, error }.
 */
export async function getOwnerClinic() {
  if (!supabase) {
    return {
      data: null,
      error: {
        code: 'DEMO_MODE',
        message: 'A clínica da conta está disponível apenas com o Supabase configurado.',
      },
    }
  }

  try {
    const { data, error } = await supabase.rpc('get_owner_clinic')

    if (error) {
      return {
        data: null,
        error: mapDatabaseError(
          error,
          'Não foi possível verificar a clínica da sua conta.',
        ),
      }
    }

    return {
      data: Array.isArray(data) ? (data[0] ?? null) : (data ?? null),
      error: null,
    }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível verificar a clínica da sua conta. Verifique sua conexão e tente novamente.',
      },
    }
  }
}

/**
 * Atualiza somente os campos editáveis da própria clínica.
 * O slug, o status, o trial e o owner_id não fazem parte do whitelist.
 * A RLS de clinics_clinic_update garante que a conta só altere a própria linha.
 */
export async function updateOwnerClinic(input) {
  const clinicId = getCurrentClinicId()
  const payload = {
    name: typeof input?.name === 'string' ? input.name.trim() : '',
    short_name:
      typeof input?.short_name === 'string' ? input.short_name.trim() : '',
    tagline: typeof input?.tagline === 'string' ? input.tagline.trim() : '',
    professional_name:
      typeof input?.professional_name === 'string'
        ? input.professional_name.trim()
        : '',
    professional_role:
      typeof input?.professional_role === 'string'
        ? input.professional_role.trim()
        : '',
    whatsapp:
      typeof input?.whatsapp === 'string' ? input.whatsapp.trim() : '',
    phone: typeof input?.phone === 'string' ? input.phone.trim() : '',
    instagram:
      typeof input?.instagram === 'string' ? input.instagram.trim() : '',
    email: typeof input?.email === 'string' ? input.email.trim() : '',
    location: typeof input?.location === 'string' ? input.location.trim() : '',
    address: typeof input?.address === 'string' ? input.address.trim() : '',
    logo_url: typeof input?.logo_url === 'string' ? input.logo_url.trim() : '',
  }

  if (payload.name.length < 2 || payload.name.length > 120) {
    return errorResult(
      'VALIDATION_ERROR',
      'Informe o nome da clínica (entre 2 e 120 caracteres).',
    )
  }

  if (!supabase) {
    const current = getDemoClinic()
    const next = setDemoClinic({ ...current, ...payload })
    return { data: next, error: null }
  }

  try {
    const { data, error } = await supabase
      .from('clinics')
      .update(payload)
      .eq('id', clinicId)
      .select('*')
      .maybeSingle()

    if (error) {
      return {
        data: null,
        error: mapDatabaseError(
          error,
          'Não foi possível salvar as configurações agora. Tente novamente em instantes.',
        ),
      }
    }

    if (!data) {
      return errorResult(
        'NOT_FOUND',
        'Não foi possível localizar a clínica da sua conta.',
      )
    }

    return { data, error: null }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível salvar as configurações agora. Verifique sua conexão e tente novamente.',
      },
    }
  }
}

function mapStorageError(error, fallbackMessage) {
  const message = String(error?.message ?? '').toLowerCase()

  if (
    error?.name === 'TypeError' ||
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message:
        'Não foi possível conectar. Verifique sua internet e tente novamente.',
    }
  }

  if (
    message.includes('bucket not found') ||
    message.includes('bucket does not exist')
  ) {
    return {
      code: 'STORAGE_NOT_READY',
      message:
        'O espaço de logos ainda não está configurado. Avise o suporte antes de tentar novamente.',
    }
  }

  if (
    message.includes('payload too large') ||
    message.includes('exceeded the maximum') ||
    message.includes('size limit') ||
    message.includes('too large')
  ) {
    return {
      code: 'FILE_TOO_LARGE',
      message:
        'A imagem ficou maior que o limite do espaço de logos. Escolha outra imagem ou reduza o arquivo.',
    }
  }

  if (
    message.includes('mime') ||
    message.includes('content type') ||
    message.includes('invalid file')
  ) {
    return {
      code: 'INVALID_FILE_TYPE',
      message: 'Envie uma imagem PNG, JPG ou WebP.',
    }
  }

  if (
    message.includes('row-level security') ||
    message.includes('not authorized') ||
    message.includes('permission') ||
    error?.status === 403
  ) {
    return {
      code: 'PERMISSION_DENIED',
      message: 'Você não tem permissão para alterar a logo desta clínica.',
    }
  }

  return {
    code: 'STORAGE_ERROR',
    message: fallbackMessage,
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('file_read_failed'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Envia a logo já otimizada para o bucket privado de escrita da clínica.
 * A RLS do Storage valida que o primeiro segmento do caminho pertence à
 * clínica da conta autenticada. Retorna { data: { path, publicUrl }, error }.
 */
export async function uploadClinicLogo({ path, blob, upsert = false }) {
  if (!blob || !path) {
    return errorResult('VALIDATION_ERROR', 'Selecione uma imagem para enviar.')
  }

  if (!supabase) {
    try {
      const publicUrl = await blobToDataUrl(blob)
      return { data: { path, publicUrl }, error: null }
    } catch {
      return errorResult(
        'STORAGE_ERROR',
        'Não foi possível preparar a imagem agora. Tente novamente.',
      )
    }
  }

  try {
    const { error } = await supabase.storage
      .from(CLINIC_LOGO_BUCKET)
      .upload(path, blob, {
        upsert,
        contentType: blob.type || 'image/webp',
        cacheControl: '31536000',
      })

    if (error) {
      return {
        data: null,
        error: mapStorageError(
          error,
          'Não foi possível enviar a logo agora. Tente novamente em instantes.',
        ),
      }
    }

    const { data } = supabase.storage
      .from(CLINIC_LOGO_BUCKET)
      .getPublicUrl(path)

    return {
      data: { path, publicUrl: data?.publicUrl ?? '' },
      error: null,
    }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível enviar a logo agora. Verifique sua conexão e tente novamente.',
      },
    }
  }
}

/**
 * Remove um objeto do bucket de logos. Best-effort para limpeza de arquivos
 * antigos; a clínica só perde a referência depois do update bem-sucedido.
 */
export async function removeClinicLogoFile(path) {
  if (!path) return { data: null, error: null }
  if (!supabase) return { data: null, error: null }

  try {
    const { error } = await supabase.storage
      .from(CLINIC_LOGO_BUCKET)
      .remove([path])

    if (error) {
      return {
        data: null,
        error: mapStorageError(
          error,
          'Não foi possível remover a imagem antiga do espaço de logos.',
        ),
      }
    }

    return { data: null, error: null }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível remover a imagem antiga agora. Verifique sua conexão.',
      },
    }
  }
}

/**
 * Atualiza somente logo_url da clínica informada (usado no onboarding, onde
 * a clínica acabou de ser criada e ainda não é a clínica corrente do painel).
 * A RLS continua garantindo que a conta só altere a própria clínica.
 */
export async function setClinicLogo(clinicId, logoUrl) {
  if (!clinicId) {
    return errorResult('VALIDATION_ERROR', 'Clínica inválida.')
  }

  if (!supabase) {
    const current = getDemoClinic()
    if (current.id !== clinicId) {
      return errorResult(
        'PERMISSION_DENIED',
        'Você não tem permissão para alterar a logo desta clínica.',
      )
    }

    return { data: setDemoClinic({ logo_url: logoUrl }), error: null }
  }

  try {
    const { data, error } = await supabase
      .from('clinics')
      .update({ logo_url: logoUrl })
      .eq('id', clinicId)
      .select('*')
      .maybeSingle()

    if (error) {
      return {
        data: null,
        error: mapDatabaseError(
          error,
          'Não foi possível salvar a logo da clínica agora. Tente novamente em instantes.',
        ),
      }
    }

    if (!data) {
      return errorResult(
        'NOT_FOUND',
        'Não foi possível localizar a clínica para salvar a logo.',
      )
    }

    return { data, error: null }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível salvar a logo agora. Verifique sua conexão e tente novamente.',
      },
    }
  }
}

/**
 * Consulta pública (autenticada) se um slug está disponível.
 * Retorna { data: boolean, error }.
 */
export async function checkClinicSlugAvailable(slug) {
  if (!supabase) {
    return {
      data: false,
      error: {
        code: 'DEMO_MODE',
        message: 'O cadastro de salões está disponível com o Supabase configurado.',
      },
    }
  }

  try {
    const { data, error } = await supabase.rpc('clinic_slug_available', {
      p_slug: String(slug ?? '').trim(),
    })

    if (error) {
      return {
        data: false,
        error: mapOnboardingError(
          error,
          'Não foi possível verificar a disponibilidade do endereço.',
        ),
      }
    }

    return { data: data === true, error: null }
  } catch {
    return {
      data: false,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível verificar a disponibilidade do endereço. Verifique sua conexão e tente novamente.',
      },
    }
  }
}

/**
 * Cria a clínica em trial de 14 dias e seus serviços em uma única RPC
 * transacional. A repetição é idempotente no banco e devolve a clínica atual.
 */
export async function completeOnboarding(input) {
  if (!supabase) {
    return {
      data: null,
      error: {
        code: 'DEMO_MODE',
        message: 'O cadastro de salões está disponível com o Supabase configurado.',
      },
    }
  }

  const services = Array.isArray(input?.services) ? input.services : []

  try {
    const { data, error } = await supabase.rpc('complete_onboarding', {
      p_owner_name: input?.ownerName ?? '',
      p_salon_name: input?.salonName ?? '',
      p_slug: input?.slug ?? '',
      p_whatsapp: input?.whatsapp ?? '',
      p_instagram: input?.instagram ?? '',
      p_location: input?.location ?? '',
      p_address: input?.address ?? '',
      p_logo_url: input?.logoUrl ?? '',
      p_services: services.map((service) => ({
        name: service.name,
        duration_minutes: service.durationMinutes,
        price: service.price,
      })),
    })

    if (error) {
      return {
        data: null,
        error: mapOnboardingError(
          error,
          'Não foi possível concluir o cadastro agora. Tente novamente em instantes.',
        ),
      }
    }

    return {
      data: Array.isArray(data) ? (data[0] ?? null) : (data ?? null),
      error: null,
    }
  } catch {
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Não foi possível concluir o cadastro agora. Verifique sua conexão e tente novamente.',
      },
    }
  }
}
