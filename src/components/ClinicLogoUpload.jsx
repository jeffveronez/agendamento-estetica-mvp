import { useRef, useState } from 'react'
import {
  AlertCircle,
  ImagePlus,
  LoaderCircle,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { getLogoHelpText } from '../lib/clinicLogo'

function LogoImage({ src, alt, fallback }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) return fallback

  return (
    <img
      src={src}
      alt={alt}
      className="h-10 w-auto max-w-64 object-contain"
      onError={() => setFailed(true)}
    />
  )
}

export default function ClinicLogoUpload({
  currentLogoUrl = '',
  selectedLogo = null,
  previewUrl = '',
  onFileSelect,
  onRemove,
  isProcessing = false,
  error = '',
  warning = '',
  fallbackName = 'Sua clínica',
  fallbackTagline = '',
  disabled = false,
}) {
  const inputRef = useRef(null)
  const previewSrc = previewUrl || currentLogoUrl
  const isBusy = isProcessing || disabled
  const hasLogo = Boolean(previewSrc)

  const fallback = (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-full border border-gold/40 bg-ivory text-emerald-deep shadow-sm">
        <Sparkles className="size-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span className="min-w-0 leading-none">
        <span className="block truncate font-display text-2xl font-medium tracking-wide text-ink">
          {fallbackName}
        </span>
        {fallbackTagline && (
          <span className="mt-1 block truncate text-[0.6rem] font-medium tracking-[0.32em] text-muted uppercase">
            {fallbackTagline}
          </span>
        )}
      </span>
    </div>
  )

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onFileSelect?.(file)
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-h-20 min-w-0 flex-1 items-center justify-center rounded-2xl border border-dashed border-sand bg-cream/80 p-4">
          <div className="flex h-20 w-full items-center justify-center">
            {selectedLogo && !previewUrl && isProcessing ? (
              <span className="flex items-center gap-2 text-xs text-muted">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Preparando imagem...
              </span>
            ) : (
              <LogoImage
                key={previewSrc || 'fallback'}
                src={previewSrc}
                alt="Prévia da logo no cabeçalho"
                fallback={fallback}
              />
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            id="clinic-logo-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Selecionar imagem da logo"
            className="sr-only"
            onChange={handleFileChange}
            disabled={isBusy}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-emerald-deep px-4 text-xs font-medium text-ivory transition-colors hover:bg-emerald-mid disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isProcessing ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : hasLogo ? (
              <Upload className="size-4" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            {isProcessing
              ? 'Preparando...'
              : hasLogo
                ? 'Trocar'
                : 'Enviar logo'}
          </button>

          {hasLogo && (
            <button
              type="button"
              onClick={onRemove}
              disabled={isBusy}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-sand bg-white px-4 text-xs font-medium text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Remover
            </button>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        {getLogoHelpText()}
      </p>
      <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
        A prévia acima usa o tamanho real da logo no cabeçalho. Sem imagem, a
        página usa o emblema e o nome.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {warning && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-gold/40 bg-gold-soft/30 px-3 py-2 text-xs leading-relaxed text-emerald-deep"
        >
          {warning}
        </p>
      )}
    </div>
  )
}
