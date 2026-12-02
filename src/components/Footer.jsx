import { AtSign, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import Logo from './Logo'
import { isSupabaseConfigured } from '../lib/supabase'

const navigation = [
  { label: 'Início', href: '#inicio' },
  { label: 'Serviços', href: '#servicos' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'A clínica', href: '#sobre' },
  { label: 'Agendar', href: '#agendar' },
]

const contacts = [
  {
    icon: MapPin,
    text: 'Rua das Acácias, 128 — Jardins, São Paulo',
  },
  { icon: Phone, text: '(11) 4002-8922' },
  { icon: AtSign, text: '@lumiere.estetica' },
  { icon: Mail, text: 'contato@lumiere.demo' },
]

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer id="contato" className="border-t border-sand/80 bg-ivory">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1.2fr_1fr] lg:py-16">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            Estética avançada com escuta, técnica e tempo dedicado a você. Um
            refúgio no coração dos Jardins.
          </p>
        </div>

        <nav aria-label="Navegação do rodapé">
          <h2 className="text-[0.65rem] font-medium tracking-[0.22em] text-ink uppercase">
            Navegação
          </h2>
          <ul className="mt-4 space-y-2.5">
            {navigation.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-sm text-muted transition-colors hover:text-emerald-deep"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-[0.65rem] font-medium tracking-[0.22em] text-ink uppercase">
            Contato
          </h2>
          <ul className="mt-4 space-y-3">
            {contacts.map((contact) => {
              const Icon = contact.icon

              return (
                <li
                  key={contact.text}
                  className="flex items-start gap-2.5 text-sm text-muted"
                >
                  <Icon
                    className="mt-0.5 size-3.5 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{contact.text}</span>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <h2 className="text-[0.65rem] font-medium tracking-[0.22em] text-ink uppercase">
            Horários
          </h2>
          <div className="mt-4 flex items-start gap-2.5">
            <Clock
              className="mt-0.5 size-3.5 shrink-0 text-gold"
              aria-hidden="true"
            />
            <dl className="space-y-1.5 text-sm text-muted">
              <div>
                <dt className="text-xs text-muted/80">Segunda a sexta</dt>
                <dd className="text-ink">09h — 19h</dd>
              </div>
              <div className="pt-1">
                <dt className="text-xs text-muted/80">Sábado</dt>
                <dd className="text-ink">09h — 14h</dd>
              </div>
              <div className="pt-1">
                <dt className="text-xs text-muted/80">Domingo e feriados</dt>
                <dd className="text-ink">Fechado</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="border-t border-sand/70">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} Lumière Estética. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#/painel"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-emerald-mid/30 hover:bg-emerald-soft/40"
            >
              <ShieldCheck
                className="size-3.5 text-emerald-deep"
                aria-hidden="true"
              />
              Painel do dono
            </a>
            <span
              className="inline-flex items-center gap-2 rounded-full border border-sand bg-cream px-3 py-1.5"
              title="Estado da integração com o Supabase"
            >
              <span
                className={`size-1.5 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-mid' : 'bg-gold'
                }`}
                aria-hidden="true"
              />
              {isSupabaseConfigured
                ? 'Supabase configurado'
                : 'Ambiente de demonstração'}
            </span>
            <span className="text-muted/80">
              {isSupabaseConfigured
                ? 'Agendamentos gravados no Supabase.'
                : 'Modo demonstração · reservas simuladas nesta sessão.'}
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
