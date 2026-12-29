import { createContext, useContext } from 'react'
import { clinicContent } from './clinicContent'
import { supabase } from './supabase'

/**
 * Clínica corrente e contexto de apresentação da página pública.
 *
 * A rota define a clínica ativa: #/ usa a clínica padrão e #/s/<slug> usa a
 * clínica pública encontrada pelo slug. getCurrentClinicId() é o único ponto
 * consultado pela camada de dados; os componentes não recebem slug nem id.
 *
 * O UUID padrão precisa ser o mesmo de public.clinics.id para o slug "lumiere",
 * definido em supabase/schema.sql e na migration de fundação multi-tenant.
 */
export const DEFAULT_CLINIC = Object.freeze({
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'lumiere',
})

// Referência histórica da clínica padrão. O runtime usa getCurrentClinic().
export const CURRENT_CLINIC = DEFAULT_CLINIC

const PUBLIC_CLINIC_COLUMNS =
  'id, slug, name, short_name, tagline, professional_name, professional_role, location, address, whatsapp, phone, instagram, email, logo_url, hero_image_url, about_image_url, status'

const ACTIVE_CLINIC_STATUSES = ['trial', 'active']

export const DEMO_CLINIC = Object.freeze({
  id: DEFAULT_CLINIC.id,
  slug: DEFAULT_CLINIC.slug,
  name: clinicContent.name,
  short_name: clinicContent.shortName,
  tagline: clinicContent.tagline,
  professional_name: clinicContent.professional?.name ?? '',
  professional_role: clinicContent.professional?.role ?? '',
  location: clinicContent.location?.reference ?? '',
  address: clinicContent.location?.address ?? '',
  whatsapp: clinicContent.contact?.whatsapp ?? '',
  phone: clinicContent.contact?.phone ?? '',
  instagram: clinicContent.contact?.instagram ?? '',
  email: clinicContent.contact?.email ?? '',
  logo_url: clinicContent.images?.logo ?? '',
  hero_image_url: clinicContent.images?.hero ?? '',
  about_image_url: clinicContent.images?.about ?? '',
  status: 'active',
})

let demoClinic = { ...DEMO_CLINIC }

export function getDemoClinic() {
  return { ...demoClinic }
}

export function setDemoClinic(next) {
  demoClinic = { ...demoClinic, ...next }
  return { ...demoClinic }
}

let currentClinic = { ...DEFAULT_CLINIC }

/**
 * Define a clínica usada pelas próximas consultas e gravações.
 * A rota pública chama esta função depois de carregar o registro da clínica.
 */
export function setCurrentClinic(clinic = DEFAULT_CLINIC) {
  currentClinic = {
    id: clinic?.id ?? DEFAULT_CLINIC.id,
    slug: clinic?.slug ?? null,
  }
}

export function getCurrentClinic() {
  return currentClinic
}

export function getCurrentClinicId() {
  return currentClinic.id
}

export const ClinicContentContext = createContext(null)

/**
 * Conteúdo de apresentação da clínica atual.
 * Login, painel e modo demonstração não têm provider e usam o fallback padrão.
 */
export function useClinicContent() {
  return useContext(ClinicContentContext) ?? clinicContent
}

/**
 * Carrega a clínica pública da rota.
 * - slug null: clínica padrão (rota #/);
 * - slug preenchido: clínica correspondente (rota #/s/<slug>);
 * - somente status trial/active são considerados disponíveis;
 * - sem retorno, devolve data null (página indisponível).
 */
export async function loadPublicClinic(slug = null) {
  const isDefault = slug == null

  if (!supabase) {
    if (isDefault || slug === DEFAULT_CLINIC.slug) {
      return { data: getDemoClinic(), error: null }
    }
    return { data: null, error: null }
  }

  const query = supabase.from('clinics').select(PUBLIC_CLINIC_COLUMNS)
  const { data, error } = isDefault
    ? await query.eq('id', DEFAULT_CLINIC.id).maybeSingle()
    : await query.eq('slug', slug).maybeSingle()

  if (error) {
    return { data: null, error }
  }

  if (!data || !ACTIVE_CLINIC_STATUSES.includes(data.status)) {
    return { data: null, error: null }
  }

  return { data, error: null }
}
