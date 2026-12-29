import { DEFAULT_SERVICE_CATALOG } from './clinicContent'

export const RESERVED_CLINIC_SLUGS = Object.freeze([
  'login',
  'painel',
  'cadastro',
  'admin',
  'api',
])

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/
const DRAFT_VERSION = 1
const DRAFT_PREFIX = 'lumiere:onboarding-draft:'

export function slugifyClinicName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

export function getClinicSlugError(value) {
  const slug = String(value ?? '').trim()

  if (!slug) return 'Escolha um endereço para a página do seu salão.'
  if (slug.length < 3 || slug.length > 40) {
    return 'O endereço deve ter entre 3 e 40 caracteres.'
  }
  if (!SLUG_PATTERN.test(slug)) {
    return 'Use apenas letras minúsculas, números e hífens, sem começar ou terminar com hífen.'
  }
  if (RESERVED_CLINIC_SLUGS.includes(slug)) {
    return 'Este endereço é reservado. Escolha outro slug.'
  }

  return ''
}

export function isValidLogoUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return true
  if (/\s/.test(raw)) return false

  try {
    const url = new URL(raw)
    return url.protocol === 'https:'
  } catch {
    return false
  }
}

export function createDefaultServiceRows() {
  return DEFAULT_SERVICE_CATALOG.map((service, index) => ({
    key: `model-${index}`,
    name: service.name,
    durationMinutes: String(service.durationMinutes),
    price: String(service.price),
    selected: true,
    isCustom: false,
  }))
}

export function buildInitialOnboardingState() {
  return {
    step: 1,
    salonName: '',
    slug: '',
    slugTouched: false,
    whatsapp: '',
    instagram: '',
    location: '',
    address: '',
    logoUrl: '',
    services: createDefaultServiceRows(),
  }
}

function getDraftKey(userId) {
  return `${DRAFT_PREFIX}${userId ?? 'anon'}`
}

function normalizeDraft(value) {
  const initial = buildInitialOnboardingState()

  if (!value || typeof value !== 'object') return initial

  const services = Array.isArray(value.services)
    ? value.services
        .filter((service) => service && typeof service === 'object')
        .map((service, index) => ({
          key: String(service.key ?? `draft-${index}`),
          name: String(service.name ?? ''),
          durationMinutes: String(service.durationMinutes ?? ''),
          price: String(service.price ?? ''),
          selected: service.selected !== false,
          isCustom: Boolean(service.isCustom),
        }))
    : initial.services

  return {
    ...initial,
    ...value,
    step: [1, 2, 3].includes(Number(value.step)) ? Number(value.step) : 1,
    services: services.length > 0 ? services : initial.services,
  }
}

export function loadOnboardingDraft(userId) {
  if (typeof window === 'undefined') return buildInitialOnboardingState()

  try {
    const raw = window.localStorage.getItem(getDraftKey(userId))
    if (!raw) return buildInitialOnboardingState()

    const parsed = JSON.parse(raw)
    if (parsed?.version !== DRAFT_VERSION) return buildInitialOnboardingState()

    return normalizeDraft(parsed)
  } catch {
    return buildInitialOnboardingState()
  }
}

export function saveOnboardingDraft(userId, state) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(
      getDraftKey(userId),
      JSON.stringify({ version: DRAFT_VERSION, ...state }),
    )
  } catch {
    // Sem storage, o preenchimento continua na memória durante a navegação.
  }
}

export function clearOnboardingDraft(userId) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(getDraftKey(userId))
  } catch {
    // Sem storage, não há rascunho persistido para limpar.
  }
}
