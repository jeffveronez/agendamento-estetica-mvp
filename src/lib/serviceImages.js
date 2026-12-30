/**
 * Imagens ilustrativas fixas do sistema para os serviços públicos.
 * A regra é intencionalmente simples: o nome do serviço (sem acento e sem
 * diferenciar maiúsculas) contém uma das palavras abaixo. A lista fica aqui,
 * em um único lugar, para ser ampliada quando novos serviços forem criados.
 */
export const DEFAULT_SERVICE_IMAGE = '/images/servicos/limpeza-pele.webp'

export const SERVICE_IMAGE_RULES = Object.freeze([
  {
    keywords: ['massagem'],
    image: '/images/servicos/massagem.webp',
  },
  {
    keywords: ['drenagem'],
    image: '/images/servicos/drenagem.webp',
  },
  {
    keywords: ['sobrancelha', 'henna'],
    image: '/images/servicos/sobrancelhas.webp',
  },
  {
    keywords: ['limpeza de pele', 'peeling', 'facial'],
    image: '/images/servicos/limpeza-pele.webp',
  },
])

function normalizeServiceName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Devolve a imagem ilustrativa do sistema para o nome informado.
 * Serviço não reconhecido (ou vazio) usa a imagem padrão aprovada.
 */
export function getServiceImage(serviceName) {
  const normalized = normalizeServiceName(serviceName)

  if (!normalized) return DEFAULT_SERVICE_IMAGE

  const rule = SERVICE_IMAGE_RULES.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword)),
  )

  return rule?.image ?? DEFAULT_SERVICE_IMAGE
}
