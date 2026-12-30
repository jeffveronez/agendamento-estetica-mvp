/**
 * Imagens ilustrativas fixas do sistema para os serviços públicos.
 *
 * A galeria é um conjunto fechado de imagens do próprio site (public/images).
 * O banco guarda apenas uma chave curta; nenhuma imagem é enviada ao Storage.
 *
 * Prioridade de exibição:
 *   1. image_key escolhida pela dona (se existir na galeria);
 *   2. reconhecimento pelo nome do serviço, sem acento e sem diferenciar
 *      maiúsculas;
 *   3. imagem padrão elegante.
 */
export const DEFAULT_SERVICE_IMAGE = '/images/servicos/limpeza-pele.webp'

export const SERVICE_IMAGE_OPTIONS = Object.freeze([
  {
    key: 'massagem',
    label: 'Massagem',
    image: '/images/servicos/massagem.webp',
  },
  {
    key: 'drenagem',
    label: 'Drenagem',
    image: '/images/servicos/drenagem.webp',
  },
  {
    key: 'sobrancelhas',
    label: 'Sobrancelhas',
    image: '/images/servicos/sobrancelhas.webp',
  },
  {
    key: 'limpeza-pele',
    label: 'Limpeza de pele',
    image: '/images/servicos/limpeza-pele.webp',
  },
  {
    key: 'manicure',
    label: 'Manicure',
    image: '/images/servicos/manicure.webp',
  },
  {
    key: 'pedicure',
    label: 'Pedicure',
    image: '/images/servicos/pedicure.webp',
  },
  {
    key: 'cabelo',
    label: 'Cabelo',
    image: '/images/servicos/cabelo.webp',
  },
  {
    key: 'cilios',
    label: 'Cílios',
    image: '/images/servicos/cilios.webp',
  },
  {
    key: 'depilacao',
    label: 'Depilação',
    image: '/images/servicos/depilacao.webp',
  },
  {
    key: 'maquiagem',
    label: 'Maquiagem',
    image: '/images/servicos/maquiagem.webp',
  },
  {
    key: 'barba',
    label: 'Barba',
    image: '/images/servicos/barba.webp',
  },
  {
    key: 'corporal',
    label: 'Corporal',
    image: '/images/servicos/corporal.webp',
  },
])

const SERVICE_IMAGE_BY_KEY = new Map(
  SERVICE_IMAGE_OPTIONS.map((option) => [option.key, option]),
)

/**
 * Lista única de palavras-chave reconhecidas pelo nome.
 * A ordem importa: regras mais específicas vêm antes das genéricas.
 * - "massagem modeladora" continua massagem;
 * - "unha" não rouba "sobrancelha";
 * - "coloração de cílios" continua cílios;
 * - o termo curto "pe" só casa como palavra inteira (evita "peeling").
 */
export const SERVICE_IMAGE_RULES = Object.freeze([
  { key: 'massagem', keywords: ['massagem'] },
  { key: 'drenagem', keywords: ['drenagem'] },
  { key: 'sobrancelhas', keywords: ['sobrancelha', 'henna'] },
  { key: 'cilios', keywords: ['cilios'] },
  {
    key: 'limpeza-pele',
    keywords: ['limpeza de pele', 'peeling', 'facial'],
  },
  { key: 'manicure', keywords: ['manicure', 'unha'] },
  { key: 'pedicure', keywords: ['pedicure', 'pe'] },
  {
    key: 'cabelo',
    keywords: ['cabelo', 'corte', 'escova', 'coloracao'],
  },
  { key: 'depilacao', keywords: ['depilacao', 'cera'] },
  { key: 'maquiagem', keywords: ['maquiagem', 'make'] },
  { key: 'barba', keywords: ['barba'] },
  { key: 'corporal', keywords: ['corporal', 'modeladora', 'radiofrequencia'] },
])

function normalizeServiceName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function matchesKeyword(normalized, keyword) {
  if (keyword.length > 3) return normalized.includes(keyword)

  // Termos muito curtos precisam de limite de palavra para não casar dentro
  // de outras palavras (ex.: "pe" em "peeling"). Aceita singular e plural.
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}s?($|[^a-z0-9])`).test(normalized)
}

/**
 * Normaliza uma chave de imagem vinda do banco ou do formulário.
 * Devolve '' quando a chave está ausente ou não pertence à galeria.
 */
export function normalizeServiceImageKey(value) {
  const key = String(value ?? '').trim()
  return SERVICE_IMAGE_BY_KEY.has(key) ? key : ''
}

export function isValidServiceImageKey(value) {
  return Boolean(normalizeServiceImageKey(value))
}

export function getServiceImageOption(value) {
  const key = normalizeServiceImageKey(value)
  return key ? SERVICE_IMAGE_BY_KEY.get(key) : null
}

export function getServiceImageByKey(value) {
  return getServiceImageOption(value)?.image ?? null
}

/**
 * Chave reconhecida pelo nome, ou null quando o nome não casa com nenhuma regra.
 */
export function getServiceImageKeyByName(serviceName) {
  const normalized = normalizeServiceName(serviceName)

  if (!normalized) return null

  const rule = SERVICE_IMAGE_RULES.find(({ keywords }) =>
    keywords.some((keyword) => matchesKeyword(normalized, keyword)),
  )

  return rule && SERVICE_IMAGE_BY_KEY.has(rule.key) ? rule.key : null
}

/**
 * Imagem reconhecida pelo nome; serviço desconhecido usa a imagem padrão.
 */
export function getServiceImage(serviceName) {
  return (
    getServiceImageByKey(getServiceImageKeyByName(serviceName)) ??
    DEFAULT_SERVICE_IMAGE
  )
}

/**
 * Candidatos em ordem de prioridade, sem repetição. A UI tenta cada um e só
 * mostra o placeholder visual depois que todos falharem.
 */
export function getServiceImageCandidates({ serviceName, imageKey } = {}) {
  const candidates = []
  const add = (image) => {
    if (image && !candidates.includes(image)) candidates.push(image)
  }

  add(getServiceImageByKey(imageKey))
  add(getServiceImageByKey(getServiceImageKeyByName(serviceName)))
  add(DEFAULT_SERVICE_IMAGE)

  return candidates
}
