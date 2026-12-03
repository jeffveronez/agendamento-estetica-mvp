# Lumière Estética — MVP de agendamento online

Mini app SaaS de agendamento para clínica de estética, com landing page responsiva, fluxo de reserva em 3 passos, login do dono, painel protegido, camada de dados Supabase e suporte a instalação como PWA no celular e no desktop.

## Stack

- React 19 + Vite 8
- Tailwind CSS 4
- lucide-react
- @supabase/supabase-js
- Supabase (PostgreSQL + RLS) — schema inicial em `supabase/schema.sql`
- PWA sem plugin adicional: Web App Manifest + service worker próprio

## Como rodar

```bash
npm install
cp .env.example .env.local   # opcional: sem as variáveis, roda em modo demonstração
npm run dev                  # http://localhost:5173 (sem service worker)
```

Build, lint e teste do PWA:

```bash
npm run lint
npm run build
npm run preview              # http://localhost:4173 (service worker ativo)
```

## Banco de dados (Supabase)

1. Crie um projeto no Supabase.
2. Abra **SQL Editor → New query**.
3. Cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
4. Confira em **Table Editor** as tabelas `services` e `appointments` e, em **Database → Views**, a view `busy_slots`.
5. Cadastre os serviços iniciais (o arquivo não inclui seed).
6. Para o dono, defina `app_metadata` do usuário como `{"role":"owner"}` (Dashboard/Auth ou Admin API com service role no servidor). `user_metadata` não concede acesso de staff.

O script é **idempotente**: pode ser reaplicado sem apagar dados; as políticas RLS são recriadas e a constraint só é criada se ainda não existir. Mudanças estruturais futuras devem ir para migrations.

O schema é **single-clinic** nesta fase e inclui:

- `services` e `appointments` com constraints de duração, preço e status;
- trigger que deriva `end_time` da duração do serviço;
- constraint de exclusão que impede overbooking;
- view `busy_slots` com apenas data/horários ocupados, sem PII;
- RLS: leitura pública de serviços ativos, reserva anônima apenas como `pending` e gestão restrita ao staff.

## Camada de dados

`src/lib/appointments.js` expõe:

- `listActiveServices()`
- `getOccupiedSlots(appointmentDate)`
- `createAppointment({ serviceId, appointmentDate, startTime, customerName, customerPhone, notes })`
- `listAppointmentsByDateRange(startDate, endDate)` — agenda do painel por período
- `listAppointmentsByDate(appointmentDate)` — atalho para um único dia
- `updateAppointmentStatus(appointmentId, status)` — `confirmed`, `completed` ou `cancelled`

Todas retornam `{ data, error }` e não lançam exceção. Sem Supabase configurado, a lib usa estado em memória (próximo dia útil, 10:00 confirmado e 11:30 cancelado); `resetMockAppointments()` restaura o seed.

## Agendamento do cliente

A seção **`#agendar`** (todos os CTAs da landing apontam para ela) implementa o fluxo completo:

1. **Serviço:** busca os serviços ativos com `listActiveServices()` e exibe nome, duração em minutos e preço em BRL.
2. **Data e horário:** permite escolher uma data entre hoje e 60 dias; consulta `getOccupiedSlots(date)` e gera inícios de 30 em 30 min. Slots que não cabem na duração, que conflitam com outro atendimento ou que não respeitam as 4h de antecedência ficam indisponíveis; domingos mostram a clínica fechada.
3. **Dados:** nome, telefone/WhatsApp e observações opcionais, com validação e mensagens acessíveis.
4. **Confirmação:** envia via `createAppointment()` com estado de carregamento; trata `SLOT_CONFLICT` oferecendo outro horário e recarregando a agenda; ao concluir, mostra resumo, status “Aguardando confirmação” e código da solicitação.

Em modo demonstração, uma reserva de exemplo às 10:00 permite testar o bloqueio de slots. A confirmação avisa que a reserva existe apenas na sessão. Com Supabase configurado, a reserva é gravada como `pending` e protegida por RLS.

## Login do dono

Acesse **`#/login`** pelo link “Painel do dono” no rodapé. O painel em **`#/painel`** exige sessão autenticada com papel `owner`/`staff`.

- **Login real:** e-mail e senha via Supabase Auth, com mostrar/ocultar senha, loading, mensagens para credenciais inválidas, e-mail não confirmado, excesso de tentativas e rede.
- **Sessão:** hidratada com `getSession()` e acompanhada por `onAuthStateChange`; logout no header do painel limpa a sessão.
- **Rotas protegidas:** `#/painel` sem sessão redireciona para `#/login`; após login, o painel carrega os agendamentos reais via RLS.
- **Modo demonstração:** o formulário de e-mail/senha permanece visível, e o botão **“Entrar no modo demonstração”** cria uma sessão local em `sessionStorage` para testar o painel sem banco. Ela persiste no reload da aba e é apagada no logout.
- **Segurança:** somente contas com `app_metadata.role` `owner` ou `staff` acessam; a senha é enviada direto ao Supabase Auth e não é armazenada pelo app.

## Painel do dono

- **Resumo:** total de agendamentos do dia, confirmados e receita estimada (pendentes + confirmados + concluídos; cancelados e no-show ficam fora).
- **Agenda por data:** seletor com setas “Dia anterior/Próximo dia”, atalho “Hoje” e lista com horário, cliente, telefone, serviço, duração, preço, observações e status.
- **Visão semanal:** faixa Seg–Dom com dia selecionado, dia atual e ponto nos dias com agendamentos ativos. A semana é carregada em uma única consulta e a troca de dia dentro dela é instantânea; ao cruzar a semana, os dados são recarregados.
- **Status:** confirmar, concluir ou cancelar conforme o estado atual, com spinner, bloqueio de duplo clique, mensagem de sucesso e erro amigável.
- **Modo demonstração:** data inicial no próximo dia útil, com os agendamentos de exemplo; novas reservas da sessão aparecem na agenda.
- **Supabase real:** leitura/escrita protegidas por RLS de staff. Sem sessão autenticada, o painel mostra “Acesso restrito” e não carrega dados. A tela de login ainda é pendente.

## PWA e instalação

O app é instalável e funciona offline após a primeira visita:

- `public/manifest.webmanifest` — nome, escopo, `display: standalone`, cores, ícones any/maskable e atalhos para Agendar e Painel.
- `public/sw.js` — cache `lumiere-estetica-v5` com pré-cache do shell e dos assets com hash, network-first para navegação, cache-first para estáticos e fallback offline.
- `public/icons/` — ícones 192, 512, maskable e apple-touch-icon.
- `src/lib/registerServiceWorker.js` — registra o service worker **somente em produção** (`npm run build`/`preview`); o dev com HMR não é afetado.

Como instalar:

- **Android/Chrome:** menu ⋮ → “Instalar app” (ou “Adicionar à tela inicial”).
- **Desktop Chrome/Edge:** ícone de instalação na barra de endereços ou menu → “Instalar Lumière”.
- **iPhone/iPad:** Safari → Compartilhar → “Adicionar à Tela de Início”.

Requisitos: HTTPS em produção (ou `localhost`) e deploy na raiz do domínio. No modo offline, landing, agendamento, login demo e painel semanal em demonstração funcionam; fontes externas e chamadas ao Supabase real continuam dependendo de rede.

## Variáveis de ambiente

Apenas os nomes são versionados, em `.env.example`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Preencha os valores em `.env.local` (ignorado pelo Git). Sem as variáveis, o app funciona em **modo demonstração**, com `supabase = null` e sem quebrar o build.

> Nunca exponha a chave `service_role` no frontend.

## Estrutura

```text
supabase/
└── schema.sql          # tabelas, índices, trigger, view e RLS
public/
├── manifest.webmanifest
├── sw.js
└── icons/              # ícones PWA e apple-touch-icon
src/
├── components/
│   ├── booking/        # fluxo de agendamento em 3 etapas
│   ├── dashboard/      # cards, status, métricas e faixa semanal
│   └── ...             # Header, Hero, Services, HowItWorks, About, CTA, Footer
├── context/            # AuthProvider e AuthContext
├── hooks/              # useAuth
├── pages/              # Home, OwnerLogin e OwnerDashboard
└── lib/                # appointments.js, booking.js, format.js e Supabase
```

## Deploy

```bash
npm run build
# publique o conteúdo de dist/ em Vercel, Netlify ou hosting estático
```

Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no provedor. O deploy deve ser servido por **HTTPS na raiz do domínio** para o PWA funcionar (paths absolutos e service worker). Nunca inclua `.env.local` no repositório e nunca exponha a `service_role` no frontend.

## Documentação

O escopo, o modelo de dados, as regras de disponibilidade, a matriz de RLS, a estratégia PWA e o histórico estão em [PROJECT.md](./PROJECT.md).
