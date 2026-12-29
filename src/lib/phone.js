/**
 * Telefone brasileiro: máscara progressiva e validação de DDD.
 * O valor salvo é o texto formatado exibido no formulário e no painel.
 */
export function getPhoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export function formatPhone(value) {
  const digits = getPhoneDigits(value).slice(0, 11)

  if (!digits) return ''
  if (digits.length <= 2) return `(${digits}`

  const ddd = digits.slice(0, 2)
  const number = digits.slice(2)
  const isMobile = digits.length === 11 || number.startsWith('9')
  const firstPart = isMobile ? number.slice(0, 5) : number.slice(0, 4)
  const secondPart = isMobile ? number.slice(5) : number.slice(4)

  if (!secondPart) return `(${ddd}) ${firstPart}`

  return `(${ddd}) ${firstPart}-${secondPart}`
}

export function getPhoneError(value) {
  const digits = getPhoneDigits(value)

  if (digits.length !== 10 && digits.length !== 11) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos).'
  }

  const ddd = Number(digits.slice(0, 2))

  if (!Number.isInteger(ddd) || ddd < 11 || ddd > 99) {
    return 'Informe um DDD válido (11 a 99).'
  }

  return ''
}


/**
 * Converte um telefone possivelmente salvo com DDI 55 para a máscara local
 * usada nos formulários. O valor local continua tendo DDD + 10/11 dígitos.
 */
export function getLocalPhone(value) {
  const digits = getPhoneDigits(value)

  if (
    (digits.length === 12 || digits.length === 13) &&
    digits.startsWith('55')
  ) {
    return formatPhone(digits.slice(2))
  }

  return formatPhone(value)
}

/**
 * Padrão persistido do WhatsApp do salão: DDI 55 + máscara local.
 * O link wa.me remove a máscara e obtém os 12/13 dígitos completos.
 */
export function toStoredWhatsApp(value) {
  const local = formatPhone(value)
  return local ? `55 ${local}` : ''
}
