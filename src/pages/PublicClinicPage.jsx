import { useEffect, useState } from 'react'
import { LoaderCircle, RefreshCw, Sparkles } from 'lucide-react'
import Home from './Home'
import { buildClinicContent, clinicContent } from '../lib/clinicContent'
import {
  ClinicContentContext,
  DEFAULT_CLINIC,
  loadPublicClinic,
  setCurrentClinic,
} from '../lib/currentClinic'
import { useAuth } from '../hooks/useAuth'

const BASE_TITLE =
  typeof document === 'undefined'
    ? 'Lumière Estética — Agendamento Online'
    : document.title
const DESCRIPTION_SELECTOR = 'meta[name="description"]'
const BASE_DESCRIPTION =
  typeof document === 'undefined'
    ? ''
    : document.querySelector(DESCRIPTION_SELECTOR)?.getAttribute('content') ?? ''

const UNAVAILABLE_TITLE = 'Página não encontrada'
const UNAVAILABLE_DESCRIPTION =
  'Página não encontrada ou indisponível no momento. Confira o endereço ou tente novamente mais tarde.'
const ERROR_TITLE = 'Não foi possível carregar a página'
const ERROR_DESCRIPTION =
  'Verifique sua conexão e tente novamente em instantes.'

function getShareDescription(clinicName) {
  return BASE_DESCRIPTION.replace(clinicContent.name, () => clinicName)
}

function setDocumentMetadata(title, description) {
  document.title = title

  const meta = document.querySelector(DESCRIPTION_SELECTOR)
  if (meta && description) {
    meta.setAttribute('content', description)
  }
}

function restoreDocumentMetadata() {
  setDocumentMetadata(BASE_TITLE, BASE_DESCRIPTION)
}

function ClinicPageLoading() {
  return (
    <div
      className="grid min-h-screen place-items-center bg-cream px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div>
        <LoaderCircle
          className="mx-auto size-6 animate-spin text-emerald-deep"
          aria-hidden="true"
        />
        <p className="mt-4 text-sm text-muted">Carregando página...</p>
      </div>
    </div>
  )
}

function ClinicPageMessage({ title, description, onRetry }) {
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-6 py-16 text-center">
      <div
        className="w-full max-w-lg rounded-[2rem] border border-sand/80 bg-ivory px-6 py-12 shadow-[0_30px_80px_-60px_rgba(15,76,66,0.5)] sm:px-10"
        role={onRetry ? 'alert' : 'status'}
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-gold/40 bg-gold-soft/50 text-emerald-deep">
          <Sparkles className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-3xl leading-tight font-medium text-balance text-ink sm:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Tentar novamente
          </button>
        )}
      </div>
    </main>
  )
}

export default function PublicClinicPage({ slug = null }) {
  const { isLoading: isAuthLoading } = useAuth()
  const [status, setStatus] = useState('loading')
  const [clinic, setClinic] = useState(null)
  const [content, setContent] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (isAuthLoading) return undefined

    let cancelled = false

    loadPublicClinic(slug)
      .then(({ data, error }) => {
        if (cancelled) return

        if (error || !data) {
          setStatus(error ? 'error' : 'unavailable')
          return
        }

        setCurrentClinic(data)
        setClinic(data)
        setContent({
          ...buildClinicContent(data),
          // Números e selo de avaliação do hero são dados do modelo. As demais
          // clínicas exibem apenas o que vier do próprio registro.
          isModelClinic: data.id === DEFAULT_CLINIC.id,
        })
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [isAuthLoading, reloadKey, slug])

  useEffect(() => {
    if (status === 'ready' && content) {
      const name = String(content.name ?? '').trim()
      setDocumentMetadata(
        name ? `${name} — Agendamento Online` : BASE_TITLE,
        name ? getShareDescription(name) : BASE_DESCRIPTION,
      )
    } else if (status === 'unavailable') {
      setDocumentMetadata(UNAVAILABLE_TITLE, UNAVAILABLE_DESCRIPTION)
    } else if (status === 'error') {
      setDocumentMetadata(ERROR_TITLE, ERROR_DESCRIPTION)
    } else {
      restoreDocumentMetadata()
    }

    return restoreDocumentMetadata
  }, [content, status])

  useEffect(() => {
    if (!slug) return undefined

    function handleAnchorClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const anchor =
        event.target instanceof Element
          ? event.target.closest('a[href^="#"]')
          : null
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href === '#' || href.startsWith('#/')) return

      const targetId = decodeURIComponent(href.slice(1))
      const target = document.getElementById(targetId)
      if (!target) return

      event.preventDefault()
      target.scrollIntoView()
    }

    document.addEventListener('click', handleAnchorClick)

    return () => {
      document.removeEventListener('click', handleAnchorClick)
    }
  }, [slug])

  if (status === 'loading') {
    return <ClinicPageLoading />
  }

  if (status === 'unavailable') {
    return (
      <ClinicPageMessage
        title="Página não encontrada ou indisponível no momento"
        description="Confira o endereço ou tente novamente mais tarde."
      />
    )
  }

  if (status === 'error') {
    return (
      <ClinicPageMessage
        title="Não foi possível carregar a página"
        description={ERROR_DESCRIPTION}
        onRetry={() => {
          setStatus('loading')
          setClinic(null)
          setContent(null)
          setReloadKey((key) => key + 1)
        }}
      />
    )
  }

  return (
    <ClinicContentContext.Provider value={content}>
      <Home key={clinic.id} />
    </ClinicContentContext.Provider>
  )
}
