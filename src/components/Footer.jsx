import {
  AtSign,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react'
import Logo from './Logo'
import { formatClinicText, getClinicContactLinks } from '../lib/clinicContent'
import { useClinicContent } from '../lib/currentClinic'

const contactIcons = {
  whatsapp: MessageCircle,
  phone: Phone,
  instagram: AtSign,
  email: Mail,
}

const contactLabels = {
  whatsapp: 'WhatsApp',
  phone: 'Telefone',
  instagram: 'Instagram',
  email: 'E-mail',
}

const navigation = [
  { label: 'Início', href: '#inicio' },
  { label: 'Serviços', href: '#servicos' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'A clínica', href: '#sobre' },
  { label: 'Agendar', href: '#agendar' },
]

const currentYear = new Date().getFullYear()

export default function Footer() {
  const content = useClinicContent()
  const contactLinks = getClinicContactLinks(content)
  const clinicAddress = (content.location?.address ?? '').trim()
  const hasContactDetails = contactLinks.length > 0 || Boolean(clinicAddress)

  return (
    <footer id="contato" className="border-t border-sand/80 bg-ivory">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1.2fr_1fr] lg:py-16">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            {formatClinicText(content.footer.description, content)}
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
          <div className="mt-4 flex items-start gap-2.5 text-sm text-muted">
            <CalendarDays
              className="mt-0.5 size-3.5 shrink-0 text-gold"
              aria-hidden="true"
            />
            <div className="leading-relaxed">
              <p>Atendimento online</p>
              <a
                href="#agendar"
                className="mt-1 inline-flex text-sm font-medium text-emerald-deep transition-colors hover:text-emerald-mid"
              >
                Agendar horário
              </a>
            </div>
          </div>

          {hasContactDetails && (
            <ul className="mt-4 space-y-3 border-t border-sand/70 pt-4">
              {clinicAddress && (
                <li className="flex items-start gap-2.5 text-sm text-muted">
                  <MapPin
                    className="mt-0.5 size-3.5 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-relaxed">
                    <p className="text-xs text-muted/80">Endereço</p>
                    <p className="break-words text-ink">{clinicAddress}</p>
                  </div>
                </li>
              )}

              {contactLinks.map((item) => {
                const Icon = contactIcons[item.key]

                return (
                  <li key={item.key}>
                    <a
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noreferrer' : undefined}
                      className="group flex items-start gap-2.5 text-sm text-muted transition-colors hover:text-emerald-deep"
                    >
                      <Icon
                        className="mt-0.5 size-3.5 shrink-0 text-gold"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 leading-relaxed">
                        <span className="block text-xs text-muted/80">
                          {contactLabels[item.key]}
                        </span>
                        <span className="block break-words text-sm text-ink transition-colors group-hover:text-emerald-deep">
                          {item.text}
                        </span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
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
        <div className="container-page py-5 text-xs text-muted">
          <p>© {currentYear}{` ${content.name}. Todos os direitos reservados.`}</p>
        </div>
      </div>
    </footer>
  )
}
