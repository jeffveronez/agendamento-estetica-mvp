/**
 * Logo da clínica: validação do arquivo original, redimensionamento no
 * navegador e convenções de caminho no Storage.
 */
export const CLINIC_LOGO_BUCKET = 'clinic-logos'
export const MAX_LOGO_SOURCE_BYTES = 10 * 1024 * 1024
export const MAX_LOGO_DIMENSION = 512
export const MIN_LOGO_RECOMMENDED_DIMENSION = 64
export const ACCEPTED_LOGO_TYPES = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/webp',
])

const ACCEPTED_LOGO_TYPE_SET = new Set(ACCEPTED_LOGO_TYPES)
const STORAGE_PUBLIC_MARKER = `/storage/v1/object/public/${CLINIC_LOGO_BUCKET}/`

export function validateLogoFile(file) {
  if (!file) return 'Selecione uma imagem para enviar.'

  if (!ACCEPTED_LOGO_TYPE_SET.has(file.type)) {
    return 'Envie uma imagem PNG, JPG ou WebP.'
  }

  if (file.size > MAX_LOGO_SOURCE_BYTES) {
    return 'A imagem deve ter até 10 MB.'
  }

  return ''
}

function getExtensionForMime(mimeType) {
  if (mimeType === 'image/png') return 'png'
  if (mimeType === 'image/webp') return 'webp'
  if (mimeType === 'image/jpeg') return 'jpg'
  return 'webp'
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image_decode_failed'))
    }

    image.src = url
  })
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

function hasTransparency(context, width, height) {
  const data = context.getImageData(0, 0, width, height).data

  for (let index = 3; index < data.length; index += 4) {
    if (data[index] < 255) return true
  }

  return false
}

function makeUniqueSuffix() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Valida e prepara a imagem escolhida pela dona.
 * - aceita PNG, JPG/JPEG e WebP até 10 MB;
 * - reduz para caber em 512x512 mantendo proporção e sem cortar;
 * - não amplia imagens menores;
 * - preserva transparência (PNG quando houver alpha; senão WebP);
 * - nunca achata o fundo transparente.
 */
export async function optimizeLogoFile(file) {
  const validationError = validateLogoFile(file)
  if (validationError) return { error: validationError, logo: null }

  let source = null
  let width = 0
  let height = 0
  let closeSource = () => {}

  try {
    if (typeof createImageBitmap === 'function') {
      const original = await createImageBitmap(file)
      width = original.width
      height = original.height

      const scale = Math.min(
        1,
        MAX_LOGO_DIMENSION / width,
        MAX_LOGO_DIMENSION / height,
      )
      const targetWidth = Math.max(1, Math.round(width * scale))
      const targetHeight = Math.max(1, Math.round(height * scale))

      if (targetWidth !== width || targetHeight !== height) {
        try {
          const resized = await createImageBitmap(file, {
            resizeWidth: targetWidth,
            resizeHeight: targetHeight,
            resizeQuality: 'high',
          })
          source = resized
          closeSource = () => resized.close?.()
          original.close?.()
        } catch {
          source = original
          closeSource = () => original.close?.()
        }
      } else {
        source = original
        closeSource = () => original.close?.()
      }
    } else {
      source = await loadImageElement(file)
      width = source.naturalWidth || source.width
      height = source.naturalHeight || source.height
    }

    const scale = Math.min(
      1,
      MAX_LOGO_DIMENSION / width,
      MAX_LOGO_DIMENSION / height,
    )
    const targetWidth = Math.max(1, Math.round(width * scale))
    const targetHeight = Math.max(1, Math.round(height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight

    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      return {
        error: 'Não foi possível preparar a imagem. Tente novamente.',
        logo: null,
      }
    }

    context.clearRect(0, 0, targetWidth, targetHeight)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(source, 0, 0, targetWidth, targetHeight)

    const transparent = hasTransparency(context, targetWidth, targetHeight)
    const targetMime = transparent ? 'image/png' : 'image/webp'
    let blob = await canvasToBlob(
      canvas,
      targetMime,
      transparent ? undefined : 0.9,
    )

    if (!blob && targetMime === 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/png')
    }

    if (!blob) {
      return {
        error: 'Não foi possível preparar a imagem. Tente novamente.',
        logo: null,
      }
    }

    const mimeType = blob.type || targetMime
    const extension = getExtensionForMime(mimeType)

    return {
      error: '',
      logo: {
        blob,
        width: targetWidth,
        height: targetHeight,
        originalWidth: width,
        originalHeight: height,
        mimeType,
        extension,
        size: blob.size,
        hasTransparency: transparent,
        isTiny:
          Math.min(targetWidth, targetHeight) < MIN_LOGO_RECOMMENDED_DIMENSION,
      },
    }
  } catch {
    return {
      error: 'Não foi possível preparar a imagem. Tente novamente.',
      logo: null,
    }
  } finally {
    closeSource?.()
  }
}

/**
 * Caminho no bucket: sempre dentro da pasta da própria clínica.
 * O onboarding usa o caminho estável para uma repetição não criar arquivo
 * duplicado; as configurações usam sufixo único para evitar cache antigo.
 */
export function getClinicLogoStoragePath(clinicId, extension, unique = false) {
  const ext = String(extension || 'webp').replace(/[^a-z0-9]/gi, '').toLowerCase()
  const safeExtension = ext || 'webp'
  const suffix = unique ? `-${makeUniqueSuffix()}` : ''
  return `${clinicId}/logo${suffix}.${safeExtension}`
}

/**
 * Extrai o caminho de um objeto que pertence ao bucket de logos.
 * Retorna null para caminhos internos (/images/...), URLs externas e data URLs.
 */
export function getClinicLogoStoragePathFromUrl(value) {
  const url = String(value ?? '').trim()
  if (!url) return null

  const markerIndex = url.indexOf(STORAGE_PUBLIC_MARKER)
  if (markerIndex < 0) return null

  const encodedPath = url
    .slice(markerIndex + STORAGE_PUBLIC_MARKER.length)
    .split('?')[0]
    .split('#')[0]

  if (!encodedPath) return null

  try {
    return decodeURIComponent(encodedPath)
  } catch {
    return encodedPath
  }
}

export function getLogoHelpText() {
  return 'Envie uma imagem do seu celular ou computador. Aceitamos PNG, JPG ou WebP de até 10 MB. O app reduz para até 512 × 512 pixels, mantendo a proporção e a transparência, antes de enviar.'
}
