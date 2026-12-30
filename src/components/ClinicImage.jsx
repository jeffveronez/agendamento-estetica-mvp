import { useEffect, useState } from 'react'

/**
 * Exibe a imagem configurada para a clínica atual somente depois que o arquivo
 * carrega. Enquanto ela não chega — ou se o caminho estiver vazio ou falhar —
 * tenta a imagem padrão do sistema (quando fornecida) e, por fim, mostra o
 * fallback atual da seção, sem imagem quebrada no layout.
 */
export default function ClinicImage({
  src,
  fallbackSrc = '',
  alt = '',
  fallbackAlt = alt,
  className = '',
  wrapperClassName = '',
  fallback = null,
  loading = 'eager',
}) {
  const primary = String(src ?? '').trim()
  const defaultImage = String(fallbackSrc ?? '').trim()
  const signature = JSON.stringify([primary, defaultImage])
  const [loaded, setLoaded] = useState({
    signature: '',
    src: '',
    isFallback: false,
  })
  const resolved =
    loaded.signature === signature
      ? loaded
      : { src: '', isFallback: false }

  useEffect(() => {
    const candidates = []
    if (primary) candidates.push({ src: primary, isFallback: false })
    if (defaultImage && defaultImage !== primary) {
      candidates.push({ src: defaultImage, isFallback: true })
    }

    if (candidates.length === 0) return undefined

    let active = true
    let index = 0

    function tryNext() {
      if (!active || index >= candidates.length) return

      const candidate = candidates[index]
      index += 1

      const image = new Image()
      image.onload = () => {
        if (active) {
          setLoaded({
            signature,
            src: candidate.src,
            isFallback: candidate.isFallback,
          })
        }
      }
      image.onerror = () => {
        if (active) tryNext()
      }
      image.src = candidate.src
    }

    tryNext()

    return () => {
      active = false
    }
  }, [primary, defaultImage, signature])

  if (!resolved.src) return fallback

  const image = (
    <img
      src={resolved.src}
      alt={resolved.isFallback ? fallbackAlt : alt}
      className={className}
      loading={loading}
      onError={() =>
        setLoaded({ signature: '', src: '', isFallback: false })
      }
    />
  )

  return wrapperClassName ? (
    <div className={wrapperClassName}>{image}</div>
  ) : (
    image
  )
}
