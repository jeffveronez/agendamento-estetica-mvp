/**
 * Textos institucionais padrão e fallback de apresentação.
 *
 * Na página pública, nome, profissional, localização, contatos e imagens são
 * montados a partir do registro de public.clinics por buildClinicContent().
 * Os textos institucionais (hero, sobre, CTA e rodapé), que não existem na
 * tabela, continuam neste arquivo. Os dados de apresentação abaixo permanecem
 * como fallback do login, painel e modo demonstração.
 *
 * Nos textos, os tokens {name}, {brand}, {tagline}, {location}, {Location},
 * {professional} e {role} são substituídos por formatClinicText().
 * {brand} usa o nome curto do logo; {Location} tem a primeira letra maiúscula.
 *
 * Observação: index.html e public/manifest.webmanifest são arquivos estáticos
 * e não importam este módulo. Eles permanecem com o nome padrão e precisam ser
 * alinhados manualmente quando o nome da clínica mudar.
 */

/**
 * AJUSTE AQUI: prazo real de confirmação da clínica.
 * Troque o texto abaixo por uma estimativa que a clínica cumpra, por exemplo:
 * "normalmente em até 2 horas úteis" ou "normalmente no mesmo dia".
 * Enquanto não houver um prazo fechado, mantemos uma resposta sem promessa.
 */
export const CONFIRMATION_TIME_TEXT = 'normalmente assim que possível'

/**
 * Catálogo modelo usado no onboarding. É a única fonte no código para os
 * quatro serviços iniciais; a cópia escolhida pela dona é gravada na clínica.
 */
export const DEFAULT_SERVICE_CATALOG = Object.freeze([
  {
    name: 'Limpeza de pele profunda',
    durationMinutes: 60,
    price: 180,
  },
  {
    name: 'Peeling de diamante',
    durationMinutes: 50,
    price: 220,
  },
  {
    name: 'Microagulhamento',
    durationMinutes: 75,
    price: 350,
  },
  {
    name: 'Drenagem linfática',
    durationMinutes: 60,
    price: 160,
  },
])

export const clinicContent = {
  // AJUSTE AQUI — nome completo da clínica. É usado em títulos, rodapé,
  // login e painel.
  name: 'Lumière Estética',

  // AJUSTE AQUI — nome curto exibido no logo (opcional). Se ficar vazio,
  // usamos o nome acima sem o sufixo "Estética".
  shortName: '',

  // AJUSTE AQUI — slogan/assinatura exibido no logo, no selo do hero e no
  // texto do rodapé.
  tagline: 'Estética avançada',

  // AJUSTE AQUI — nome e cargo da profissional responsável.
  professional: {
    name: 'Marina Costa',
    role: 'Esteticista responsável',
  },

  // AJUSTE AQUI — endereço ou referência de localização.
  location: {
    // Referência usada nas frases (ex.: "no coração dos Jardins").
    reference: 'no coração dos Jardins',
    // Endereço completo opcional, exibido no rodapé quando preenchido.
    address: '',
  },

  // AJUSTE AQUI — contatos da clínica. Deixe vazio o item que não deve
  // aparecer. WhatsApp deve conter DDI + DDD + número; Instagram aceita
  // @perfil ou URL do perfil.
  contact: {
    whatsapp: '',
    phone: '',
    instagram: '',
    email: '',
  },

  // AJUSTE AQUI — caminhos das imagens em public/. Deixe um caminho vazio
  // ou remova o arquivo para manter o fallback visual atual.
  images: {
    logo: '/images/logo.png',
    hero: '/images/hero.jpg',
    about: '/images/sobre.jpg',
  },

  // AJUSTE AQUI — textos principais do hero.
  hero: {
    title: 'Sua beleza merece um ritual de cuidado.',
    titleHighlight: 'ritual',
    description:
      'Protocolos personalizados, ambiente reservado e tempo dedicado a você. Na {brand}, cada sessão é pensada para revelar a sua melhor versão — com leveza e precisão.',
    primaryCta: 'Agendar avaliação',
    secondaryCta: 'Conhecer serviços',
  },

  // AJUSTE AQUI — textos principais da seção "sobre".
  about: {
    quote: '“Cuidar da pele é cuidar de como você se sente.”',
    quoteSupport:
      'Cada protocolo nasce de uma escuta atenta: sua rotina, sua pele e o que faz sentido para o seu momento.',
    title: 'Um espaço para desacelerar e se reconectar.',
    description:
      '{Location}, a {brand} foi criada para ser um refúgio: luz suave, aromas discretos e um atendimento que começa na escuta. Aqui, a estética caminha junto com o bem-estar.',
  },

  // AJUSTE AQUI — textos principais do CTA.
  cta: {
    title: 'Reserve um momento só seu.',
    description:
      'Escolha o serviço, encontre o horário livre e envie sua solicitação em poucos cliques. A clínica confirma manualmente pelo WhatsApp ou telefone. Simples assim — para você cuidar de você sem complicação.',
    primaryCta: 'Agendar agora',
    secondaryCta: 'Ver serviços',
  },

  // AJUSTE AQUI — descrição exibida no rodapé.
  footer: {
    description:
      '{tagline} com escuta, técnica e tempo dedicado a você. Um refúgio {location}.',
  },
}

function getTrimmed(value) {
  return String(value ?? '').trim()
}

/**
 * Monta o conteúdo de apresentação da página pública a partir do registro de
 * public.clinics. Nome, profissional, localização, contatos e imagens vêm do
 * banco; os textos institucionais continuam no conteúdo padrão deste arquivo.
 */
export function buildClinicContent(clinic) {
  if (!clinic) return clinicContent

  return {
    ...clinicContent,
    name: getTrimmed(clinic.name),
    shortName: getTrimmed(clinic.short_name),
    tagline: getTrimmed(clinic.tagline),
    professional: {
      name: getTrimmed(clinic.professional_name),
      role: getTrimmed(clinic.professional_role),
    },
    location: {
      reference: getTrimmed(clinic.location),
      address: getTrimmed(clinic.address),
    },
    contact: {
      whatsapp: getTrimmed(clinic.whatsapp),
      phone: getTrimmed(clinic.phone),
      instagram: getTrimmed(clinic.instagram),
      email: getTrimmed(clinic.email),
    },
    images: {
      logo: getTrimmed(clinic.logo_url),
      hero: getTrimmed(clinic.hero_image_url),
      about: getTrimmed(clinic.about_image_url),
    },
  }
}

function capitalizeFirst(value) {
  const text = getTrimmed(value)
  if (!text) return ''
  return `${text.charAt(0).toLocaleUpperCase('pt-BR')}${text.slice(1)}`
}

/**
 * Nome curto exibido no logo e no login. Usa shortName quando informado;
 * caso contrário, remove o sufixo "Estética" do nome completo.
 */
export function getClinicWordmark(content = clinicContent) {
  const shortName = getTrimmed(content.shortName)
  if (shortName) return shortName

  const name = getTrimmed(content.name)
  const withoutDescriptor = name.replace(/\s+Estética$/i, '').trim()
  return withoutDescriptor || name
}

export function getProfessionalInitials(content = clinicContent) {
  const ignoredTitles = new Set(['dr', 'dra', 'sr', 'sra'])
  const parts = getTrimmed(content.professional?.name)
    .split(/\s+/)
    .filter(Boolean)
    .filter(
      (part) => !ignoredTitles.has(part.replace(/\./g, '').toLowerCase()),
    )

  if (parts.length === 0) return ''
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toLocaleUpperCase('pt-BR')
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toLocaleUpperCase(
    'pt-BR',
  )
}

/**
 * Resolve os tokens de texto da configuração. Tokens desconhecidos ficam
 * intactos para facilitar a identificação de um erro de digitação.
 */
export function formatClinicText(template, content = clinicContent) {
  const professional = content.professional ?? {}
  const locationReference = getTrimmed(content.location?.reference)
  const tokens = {
    name: getTrimmed(content.name),
    brand: getClinicWordmark(content),
    tagline: getTrimmed(content.tagline),
    location: locationReference,
    Location: capitalizeFirst(locationReference),
    professional: getTrimmed(professional.name),
    role: getTrimmed(professional.role),
  }

  let source = String(template ?? '')

  // Sem referência de localização, retiramos apenas as construções que
  // ficariam quebradas ("No , a ..." ou "Um refúgio .").
  if (!locationReference) {
    source = source
      .replace(/^\{Location\},\s*/i, '')
      .replace(/\s*\{location\}(?=\s*[.,;:!?]|$)/g, '')
  }

  return capitalizeFirst(
    source.replace(
      /\{(name|brand|tagline|location|Location|professional|role)\}/g,
      (match, key) => (Object.hasOwn(tokens, key) ? tokens[key] : match),
    ),
  )
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '')
}

function getInstagramHandle(value) {
  const raw = getTrimmed(value)
  if (!raw) return ''

  const profileMatch = raw.match(
    /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i,
  )
  return (profileMatch ? profileMatch[1] : raw)
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
}

export function buildWhatsAppUrl(value) {
  const digits = digitsOnly(value)
  return digits ? `https://wa.me/${digits}` : ''
}

export function buildPhoneUrl(value) {
  const digits = digitsOnly(value)
  return digits ? `tel:+${digits}` : ''
}

export function buildInstagramUrl(value) {
  const handle = getInstagramHandle(value)
  return handle ? `https://www.instagram.com/${handle}/` : ''
}

export function formatInstagramHandle(value) {
  const handle = getInstagramHandle(value)
  return handle ? `@${handle}` : ''
}

/**
 * Lista somente os contatos efetivamente preenchidos, já com links prontos.
 * O rodapé usa esta lista para não renderizar itens vazios.
 */
export function getClinicContactLinks(content = clinicContent) {
  const contact = content.contact ?? {}
  const links = []

  const whatsapp = getTrimmed(contact.whatsapp)
  const whatsappUrl = buildWhatsAppUrl(whatsapp)
  if (whatsappUrl) {
    links.push({
      key: 'whatsapp',
      href: whatsappUrl,
      text: whatsapp,
      external: true,
    })
  }

  const phone = getTrimmed(contact.phone)
  const phoneUrl = buildPhoneUrl(phone)
  if (phoneUrl) {
    links.push({
      key: 'phone',
      href: phoneUrl,
      text: phone,
      external: false,
    })
  }

  const instagramUrl = buildInstagramUrl(contact.instagram)
  if (instagramUrl) {
    links.push({
      key: 'instagram',
      href: instagramUrl,
      text: formatInstagramHandle(contact.instagram),
      external: true,
    })
  }

  const email = getTrimmed(contact.email)
  if (email) {
    links.push({
      key: 'email',
      href: `mailto:${email}`,
      text: email,
      external: false,
    })
  }

  return links
}

/**
 * Exemplo de e-mail para o placeholder do login, derivado do nome curto.
 * O padrão continua sendo "voce@lumiere.com".
 */
export function getClinicExampleEmail(content = clinicContent) {
  const slug = getClinicWordmark(content)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

  return `voce@${slug || 'clinica'}.com`
}
