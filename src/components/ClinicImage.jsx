import { useEffect, useState } from 'react'

/**
 * Exibe uma imagem configurada em clinicContent.images somente depois que o
 * arquivo carrega. Enquanto ela não chega — ou se o caminho estiver vazio ou
 * falhar — mostra o fallback atual da seção, sem imagem quebrada no layout.
 */
export default function ClinicImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  fallback = null,
}) {
  const [loadedSrc, setLoadedSrc] = useState('')

  useEffect(() => {
    if (!src) return undefined

    let active = true
    const image = new Image()

    image.onload = () => {
      if (active) setLoadedSrc(src)
    }
    image.onerror = () => {
      if (active) setLoadedSrc('')
    }
    image.src = src

    return () => {
      active = false
      image.onload = null
      image.onerror = null
    }
  }, [src])

  if (!src || loadedSrc !== src) return fallback

  const image = (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setLoadedSrc('')}
    />
  )

  return wrapperClassName ? (
    <div className={wrapperClassName}>{image}</div>
  ) : (
    image
  )
}
