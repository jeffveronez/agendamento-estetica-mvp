import { useState } from 'react'
import { CalendarDays, Menu, X } from 'lucide-react'
import Logo from './Logo'

const navigation = [
  { label: 'Início', href: '#inicio' },
  { label: 'Serviços', href: '#servicos' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'A clínica', href: '#sobre' },
  { label: 'Contato', href: '#contato' },
]

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  function closeMenu() {
    setIsMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-sand/70 bg-cream/85 backdrop-blur-md">
      <div className="container-page flex h-20 items-center justify-between gap-6">
        <Logo />

        <nav
          className="hidden items-center gap-8 lg:flex"
          aria-label="Navegação principal"
        >
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-muted transition-colors hover:text-emerald-deep"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="#agendar"
            className="hidden items-center gap-2 rounded-full bg-emerald-deep px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid sm:inline-flex"
          >
            <CalendarDays
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Agendar horário
          </a>

          <button
            type="button"
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="inline-flex size-10 items-center justify-center rounded-full border border-sand bg-ivory text-ink transition-colors hover:bg-emerald-soft lg:hidden"
          >
            {isMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div id="mobile-menu" className="border-t border-sand/70 bg-cream lg:hidden">
          <nav
            className="container-page flex flex-col gap-1 py-4"
            aria-label="Navegação mobile"
          >
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="rounded-xl px-3 py-3 text-sm text-muted transition-colors hover:bg-ivory hover:text-emerald-deep"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#agendar"
              onClick={closeMenu}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-emerald-mid"
            >
              <CalendarDays
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Agendar horário
            </a>
          </nav>
        </div>
      )}
    </header>
  )
}
