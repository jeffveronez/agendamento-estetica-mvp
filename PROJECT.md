# PROJECT.md — Lumière Estética

> Documentação viva do projeto. Atualize este arquivo a cada mudança relevante de escopo, regra de negócio ou arquitetura.

**Última atualização:** 05/12/2026
**Versão:** 0.10.0 — catálogo de serviços e agendamento manual
**Status:** landing, reserva, painel e PWA validados; catálogo editável, resumo esclarecido, proteção local contra abuso e resiliência de envio na reserva pública, criação manual, ação de no-show e recuperação completa de senha no login. Aplicação do schema no Supabase real e teste com uma conta staff real ainda pendentes.

---

## 1. Visão geral

### Objetivo

Criar um mini app SaaS de agendamento online para uma clínica de estética, no qual clientes reservam serviços com duração e preço definidos e o dono da clínica gerencia agenda, serviços, bloqueios e atendimentos em um painel próprio.

### Público-alvo

- **Clientes da clínica:** principalmente mulheres de 25 a 55 anos que valorizam autocuidado, praticidade e atendimento personalizado; homens também são bem-vindos.
- **Dono(a)/gestor(a) da clínica:** profissional que hoje controla a agenda por WhatsApp, caderno ou planilha e precisa de previsibilidade.
- **Esteticistas/profissionais:** usuários operacionais que consultam a agenda e realizam os atendimentos.

### Proposta de valor

> Agendar um ritual de beleza deve ser tão leve quanto vivê-lo.

- Reserva **24/7**, sem vai e vem de mensagens.
- Agenda **sem overbooking**: o horário é bloqueado pela duração real do serviço.
- **Clareza** de duração e preço antes de confirmar.
- Painel simples para o negócio acompanhar o dia sem planilhas paralelas.

### Escopo do MVP

**Incluído:**
- Landing page responsiva de apresentação da clínica.
- PWA instalável no celular e no desktop, com cache do app shell e funcionamento offline básico.
- Catálogo de serviços com duração, preço e gestão de disponibilidade pelo painel.
- Fluxo de agendamento do cliente implementado na seção `#agendar` (serviço → data → horário → dados → confirmação).
- Painel do dono com agenda por data, navegação diária, visão semanal, resumo do dia, alteração de status e gestão de bloqueios horários (base implementada em modo demonstração e via RLS).
- Regras de disponibilidade e bloqueio de horários concorrentes.
- Login do dono com e-mail/senha via Supabase Auth, sessão persistente, logout, guarda de rota e credenciais de teste controladas por ambiente.
- Autenticação de clientes ainda pendente.

**Fora do MVP:**
- Pagamento online e cobrança de sinal.
- Assinaturas/planos e programa de fidelidade.
- Múltiplas unidades e multi-tenant completo (o schema atual é single-clinic; `clinic_id` virá em uma etapa futura).
- Aplicativo nativo e notificações por WhatsApp/SMS.
- Relatórios financeiros avançados.

---

## 2. Stack

| Camada | Tecnologia | Observação |
| --- | --- | --- |
| Frontend | React 19 | Componentes funcionais, JavaScript/JSX |
| Build/dev server | Vite 8 | HMR e build otimizado |
| PWA | Web App Manifest + service worker próprio | Sem plugin adicional; `public/manifest.webmanifest` e `public/sw.js` |
| Estilização | Tailwind CSS 4 | Plugin `@tailwindcss/vite`, tokens em `src/index.css` |
| Ícones | lucide-react | Traços finos, combinando com a identidade |
| Backend/Auth | Supabase (PostgreSQL, Auth, RLS) | Schema/RLS, reserva, login e painel conectados; teste de escrita real com staff pendente |
| Lint | Oxlint | `npm run lint` |
| Runtime | Node.js 24 · npm | — |
| Tipografia | Cormorant Garamond + Inter | Carregadas via Google Fonts, com fallback local |

O projeto usa **JavaScript (JSX)** nesta fase. A camada de acesso ao Supabase fica isolada em `src/lib/supabase.js`, de modo que uma eventual migração para TypeScript seja incremental.

---

## 3. Estrutura de pastas

### Estrutura atual

```text
.
├── PROJECT.md
├── README.md
├── .env.example
├── .gitignore
├── index.html
├── vite.config.js
├── public/
│   ├── favicon.svg
│   ├── manifest.webmanifest   # nome, cores, ícones, shortcuts
│   ├── sw.js                  # cache do app shell + assets com hash
│   └── icons/
│       ├── apple-touch-icon.png
│       ├── icon-192.png
│       ├── icon-512.png
│       ├── icon-maskable-512.png
│       └── icon-source.svg
├── supabase/
│   └── schema.sql             # tabelas, índices, trigger, view e RLS
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css              # tokens de design + Tailwind
    ├── components/
    │   ├── booking/
    │   │   ├── BookingSection.jsx      # orquestra o fluxo e o estado
    │   │   ├── ServiceStep.jsx         # etapa 1
    │   │   ├── ScheduleStep.jsx        # etapa 2
    │   │   ├── DetailsStep.jsx         # etapa 3
    │   │   ├── BookingSummary.jsx
    │   │   ├── BookingConfirmation.jsx
    │   │   └── StepIndicator.jsx
    │   ├── dashboard/
    │   │   ├── AppointmentCard.jsx     # linha da agenda + ações de status
    │   │   ├── MetricCard.jsx
    │   │   ├── ScheduleBlockCard.jsx   # bloqueio com badge e desbloquear
    │   │   ├── ScheduleBlockForm.jsx   # formulário de bloqueio
    │   │   ├── ServiceCatalog.jsx       # catálogo e formulário de serviço
    │   │   ├── StatusBadge.jsx
    │   │   ├── WeekStrip.jsx           # faixa Seg–Dom + indicadores
    │   │   └── statusMeta.js
    │   ├── AuthLoadingScreen.jsx
    │   ├── StaffRoute.jsx     # guarda de #/painel
    │   ├── Logo.jsx
    │   ├── Header.jsx         # navegação fixa + menu mobile
    │   ├── Hero.jsx           # apresentação + prévia de agendamento
    │   ├── Services.jsx       # catálogo com duração e preço
    │   ├── HowItWorks.jsx     # fluxo em 3 passos + regra de bloqueio
    │   ├── About.jsx          # a clínica, horários e diferenciais
    │   ├── CallToAction.jsx
    │   └── Footer.jsx         # contato, horários e status da integração
    ├── pages/
    │   ├── Home.jsx
    │   ├── Login.jsx           # rota #/login
    │   └── OwnerDashboard.jsx  # rota #/painel
    ├── context/
    │   ├── authContext.js      # context + helpers puros
    │   └── AuthContext.jsx     # AuthProvider + sessão
    ├── hooks/
    │   └── useAuth.js
    └── lib/
        ├── appointments.js    # serviços, horários ocupados e reserva
        ├── booking.js         # geração de slots e regras de agenda
        ├── format.js          # BRL, data e duração em pt-BR
        ├── registerServiceWorker.js
        └── supabase.js        # cliente com fallback seguro
```

### Estrutura planejada (próximas etapas)

```text
src/
├── pages/
│   └── ForgotPassword.jsx     # recuperação de senha (futuro)
├── components/
│   └── dashboard/             # ServiceForm, BlockForm, agenda semanal
└── hooks/
    └── useOwnerAgenda.js

supabase/
├── schema.sql                 # versão atual
└── migrations/                # evolução do schema a partir daqui
```

---

## 4. Regras de negócio iniciais

### 4.1 Serviços

- Cada serviço possui: `id`, `name`, `duration_minutes`, `price`, `active`, `created_at`.
- `duration_minutes` é um inteiro entre 15 e 480, múltiplo de 5. A duração real pode ser 50, 60 ou 75 min, por exemplo.
- `price` usa `numeric(10,2)` no PostgreSQL — **nunca** ponto flutuante para dinheiro.
- Serviço inativo não aparece no catálogo público nem aceita novas reservas; agendamentos antigos permanecem no histórico.
- O staff pode cadastrar e editar serviços no painel. Não há hard delete na UI: para retirar um serviço do agendamento público, ele é desativado, preservando a FK e o histórico de atendimentos.
- Preços e durações exibidos com formatação `pt-BR` (ex.: `R$ 180`).

**Catálogo inicial (ilustrativo):**

| Serviço | Duração | Preço |
| --- | --- | --- |
| Limpeza de pele profunda | 60 min | R$ 180 |
| Peeling de diamante | 50 min | R$ 220 |
| Microagulhamento | 75 min | R$ 350 |
| Drenagem linfática | 60 min | R$ 160 |

### 4.2 Modelo de dados e RLS

O schema inicial está em `supabase/schema.sql` e deve ser executado no SQL Editor do Supabase (role `postgres`). Ele é **single-clinic**: não há `clinic_id` nesta etapa.

**Como aplicar no Supabase:**

1. Acesse o Dashboard do projeto → **SQL Editor** → **New query**.
2. Cole o conteúdo completo de `supabase/schema.sql` e clique em **Run**.
3. Confirme em **Table Editor** que `services`, `appointments` e `schedule_blocks` existem e, em **Database → Views**, que `busy_slots` foi criada.
4. Cadastre os serviços iniciais (pelo Table Editor ou por SQL). O script não insere seed.
5. Para o dono, defina `app_metadata` do usuário como `{"role":"owner"}` (Dashboard/Auth ou Admin API com service role no servidor). `user_metadata` não concede acesso.
6. O script é **idempotente**: pode ser reaplicado sem apagar dados; tabelas usam `IF NOT EXISTS`, políticas são recriadas e a constraint só é adicionada se ainda não existir. Mudanças estruturais futuras devem ser feitas em migrations versionadas.

> O RLS já é habilitado pelo próprio script. Não é necessário ativar nada manualmente no dashboard.

#### Tabela `services`

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `name` | `text` | Obrigatório, 2–120 caracteres |
| `duration_minutes` | `integer` | 15–480, múltiplo de 5 |
| `price` | `numeric(10,2)` | Obrigatório, `>= 0` |
| `active` | `boolean` | Default `true` |
| `created_at` | `timestamptz` | Default `now()` |

Índice: `services_active_name_idx` em `name` para serviços ativos.

#### Tabela `appointments`

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `uuid` | PK; nas reservas públicas é gerado no cliente para confirmar sem `SELECT` |
| `service_id` | `uuid` | FK para `services`, `ON DELETE RESTRICT` |
| `appointment_date` | `date` | Data local da clínica |
| `start_time` | `time` | Início do atendimento |
| `end_time` | `time` | Derivado da duração do serviço pelo trigger |
| `customer_name` | `text` | 2–120 caracteres |
| `customer_phone` | `text` | 8–30 caracteres |
| `notes` | `text` | Opcional, até 1000 caracteres |
| `status` | `text` | `pending`, `confirmed`, `completed`, `cancelled`, `no_show` |
| `created_at` | `timestamptz` | Default `now()` |

Proteções no banco:

- **Trigger `appointments_set_end_time`**: recalcula `end_time` a partir de `services.duration_minutes` no insert/update, impedindo que o cliente “estenda” o atendimento. Também rejeita atendimento que cruzaria a meia-noite.
- **Constraint `appointments_no_overlap`**: `EXCLUDE USING gist` sobre a data e o intervalo `[start_time, end_time)`, aplicada somente a `pending` e `confirmed`. É a garantia final contra duas reservas simultâneas no mesmo horário; cancelados não bloqueiam.
- **Trigger `appointments_validate_schedule_block`**: impede reserva ativa que intersecte um bloqueio. Roda depois de `appointments_set_end_time` (ordem alfabética dos triggers `BEFORE`) e é `security definer` para consultar `schedule_blocks`, que não tem leitura pública.
- **Índices**: `appointments_date_status_idx` (data/hora dos ativos), `appointments_service_id_idx`, `appointments_customer_phone_idx` e `appointments_created_at_idx`.

#### Tabela `schedule_blocks`

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `block_date` | `date` | Data local do bloqueio |
| `start_time` | `time` | Início |
| `end_time` | `time` | Fim; precisa ser maior que o início |
| `reason` | `text` | Opcional, até 200 caracteres; nunca exposto ao público |
| `created_at` | `timestamptz` | Default `now()` |

Proteções no banco:

- **Constraint `schedule_blocks_time_order`**: `end_time > start_time`.
- **Constraint `schedule_blocks_no_overlap`**: `EXCLUDE USING gist` sobre data + intervalo, impedindo dois bloqueios sobrepostos.
- **Trigger `schedule_blocks_validate_appointments`**: rejeita bloqueio que intersecte agendamento `pending`/`confirmed`; cancelados e no-show não impedem.
- **Trigger `prevent_appointment_on_block`**: rejeita reserva ativa sobre bloqueio, inclusive quando o insert público chega com `end_time` adulterado.
- **Locks transacionais por data** nos dois triggers (`pg_advisory_xact_lock`): serializam a criação concorrente de reserva e bloqueio, evitando corrida entre as tabelas.
- **Índice** `schedule_blocks_date_idx` em `block_date, start_time`.

#### View pública `busy_slots`

Expõe **apenas** `appointment_date`, `start_time` e `end_time` de agendamentos `pending`/`confirmed` **e** de `schedule_blocks`, via `UNION ALL`. É intencionalmente `security definer` com `security_barrier`: nem `appointments` nem `schedule_blocks` têm `SELECT` para `anon`, mas a view pode projetar somente os horários ocupados. Nunca adicionar nome, telefone, observações, motivo ou `id` a essa projeção.

#### Matriz de acesso inicial

| Recurso | `anon` | `authenticated` (não-staff) | staff (`owner`/`staff`) |
| --- | --- | --- | --- |
| `services` | Lê somente ativos | Lê somente ativos | Lê todos + CRUD |
| `appointments` | Sem `SELECT`; só `INSERT` pending | Sem `SELECT`; só `INSERT` pending | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `schedule_blocks` | Sem acesso | Sem acesso | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `busy_slots` | `SELECT` | `SELECT` | `SELECT` |

Regras da política pública de inserção:

- `status = 'pending'` e serviço ativo;
- data entre hoje e 60 dias à frente;
- pelo menos 4h de antecedência;
- dentro do funcionamento (seg–sex 09h–19h; sáb 09h–14h; domingo fechado);
- o trigger de bloqueio rejeita o insert se o intervalo intersectar um bloqueio da clínica.

O papel de staff é lido de `auth.jwt().app_metadata.role` (somente `owner`/`staff`). Esse campo não é editável pelo próprio usuário; `user_metadata` **não** concede acesso. A função `is_clinic_staff()` é `security definer`, com `search_path` fixo, e executável apenas por `authenticated`.

**Pendências de segurança/operação:** rate limit ou captcha na reserva pública, limite de tentativas, tabela de feriados, buffer entre atendimentos e auditoria de alterações.

### 4.3 Disponibilidade e bloqueio de horário

- **Funcionamento:** segunda a sexta, 09h–19h; sábado, 09h–14h; domingos fechados. Feriados ainda não têm tabela própria (pendência).
- **Fuso horário:** `appointment_date`, `start_time` e `end_time` são horários locais da clínica (`America/Sao_Paulo`). `created_at` é `timestamptz`.
- **Grade:** a UI oferece inícios a cada 30 minutos; a duração real do serviço prevalece. Um serviço de 75 min iniciado às 10:00 termina às 11:15. Inícios que não caberiam antes do fechamento não são exibidos.
- **Slots na UI:** horários que colidem com qualquer atendimento ativo são exibidos desabilitados e riscados; a checagem usa `[início, fim)` e a duração do serviço selecionado.
- **Antecedência na UI:** para o dia atual, horários com menos de 4h são omitidos; datas fora da janela de 60 dias não são aceitas.
- **Duração:** `end_time` é calculado pelo banco a partir de `services.duration_minutes`. O cliente não consegue inflar o intervalo.
- **Conflito:** um horário está ocupado se `[início, fim)` intersectar um agendamento `pending`/`confirmed` ou um `schedule_blocks`. Intervalos adjacentes (um termina 11:00, outro começa 11:00) são permitidos.
- **Cancelados:** `cancelled` não aparece em `busy_slots` nem na constraint de exclusão, liberando o slot imediatamente.
- **Antecedência:** reservas no passado, com menos de 4h ou com mais de 60 dias são rejeitadas tanto na lib quanto na RLS.
- **Disponibilidade pública:** consultada pela view `busy_slots`, que não expõe cliente, serviço, observações ou motivo do bloqueio.
- **Concorrência:** `appointments_no_overlap` cobre double booking entre reservas; triggers com advisory lock por data serializam reserva × bloqueio, e `schedule_blocks_no_overlap` cobre bloqueio × bloqueio. Duas requisições simultâneas não conseguem criar intervalos sobrepostos.
- **Buffer de 10 min:** previsto, mas **não implementado** nesta etapa; os intervalos bloqueados são exatamente `start_time`–`end_time`.
- **Bloqueios manuais do dono:** implementados em `schedule_blocks`; o dono cria data/início/fim/motivo no painel e o intervalo entra em `busy_slots`. Bloquear sobre agendamento ativo é rejeitado; cancelar/remover o bloqueio libera o slot.
- **Status:** `pending` → `confirmed` → `completed`; alternativas `cancelled` e `no_show`. Apenas `pending` e `confirmed` ocupam a agenda; o público só cria `pending`.

### 4.4 Fluxo do cliente

O fluxo está implementado na seção `#agendar` da landing, em `src/components/booking/`. Header, hero, cards de serviço e footer apontam para essa seção.

1. O cliente escolhe um serviço ativo, vendo nome, duração e preço em BRL.
2. Escolhe uma data entre hoje e 60 dias à frente e seleciona um horário livre.
3. Informa nome completo, telefone/WhatsApp e observações opcionais.
4. Confere o resumo e confirma.
5. O agendamento nasce `pending`; a clínica confirma pelo telefone/WhatsApp.
6. Cancelamento/reagendamento pelo cliente fica para uma etapa futura.

**Implementação atual:**

- **Serviços:** `listActiveServices()` popula cards com `duration_minutes` e `price` formatado com `Intl.NumberFormat('pt-BR', { currency: 'BRL' })`. Loading, erro com retry e estado vazio são tratados. Alterações feitas no catálogo do painel são lidas na próxima montagem de `#/agendar`: serviços inativos somem e nome/duração/preço atualizados prevalecem.
- **Data:** input nativo com `min = hoje` e `max = hoje + 60 dias`; a data inicial é o próximo dia útil. O formulário mostra a data por extenso em pt-BR.
- **Horários:** `buildTimeSlots()` gera inícios de 30 em 30 min, respeitando o fechamento (seg–sex até 19h, sábado até 14h), a duração do serviço, a janela de 60 dias e a antecedência de 4h para o dia atual. Domingos mostram aviso de clínica fechada.
- **Ocupados:** `getOccupiedSlots(date)` alimenta os slots; qualquer interseção com a duração escolhida aparece riscada, desabilitada e com rótulo “Ocupado”. A mesma regra é reforçada no banco pela constraint de exclusão.
- **Formulário:** valida nome (2–120), telefone (8–30) e observações (até 1000) no cliente; os campos têm labels, `aria-invalid` e mensagens associadas. O envio usa `createAppointment()` com estado “Confirmando...” e bloqueio de duplo clique.
- **Erros amigáveis:** `SLOT_CONFLICT` mostra “Esse horário acabou de ser reservado” e oferece “Escolher outro horário”, voltando à etapa 2 e recarregando a agenda. Erros de serviço, janela, antecedência, validação, permissão e rede também têm mensagens claras e ações de recuperação quando aplicável.
- **Proteção inicial contra abuso:** honeypot visualmente oculto (`website`) no formulário, cooldown local de 15 segundos entre reservas bem-sucedidas e limite de 3 reservas por 10 minutos (chave `lumiere:public-booking-submissions` no `localStorage`). As mensagens são em português e o primeiro agendamento/fluxo demo seguem normais. É uma proteção client-side/best-effort; rate limit/captcha no servidor permanecem pendentes.
- **Resiliência do envio:** `submitLockRef` bloqueia duplo envio imediatamente, antes do próximo render; `createAppointment` encapsula falhas lançadas e devolve `NETWORK_ERROR`/`SERVER_ERROR`. Erros de fetch também são mapeados para `NETWORK_ERROR`. Durante o envio, os campos ficam desabilitados e o formulário usa `aria-busy`, com títulos distintos **“Falha de conexão”** e **“Falha no servidor”**. Honeypot, cooldown e rate limit são preservados.
- **Confirmação:** exibe status “Aguardando confirmação”, resumo com serviço, data, horário, duração, total, cliente e observações, além de um código curto da solicitação. Permite fazer outro agendamento ou voltar ao início.
- **Acessibilidade:** stepper com `aria-current`, foco no título de cada etapa, `aria-live` para mudança de etapa/confirmação, slots com `aria-pressed` e `disabled`.
- **Responsividade:** uma coluna no mobile e duas na etapa 3 em desktop; sem overflow horizontal em 320, 390 e 1440 px. No mobile, o resumo da etapa 3 aparece antes do formulário.
- **Modo demonstração:** sem Supabase configurado, os serviços e reservas vêm do estado em memória de `appointments.js`. A confirmação avisa que a reserva existe apenas naquela sessão. Com Supabase configurado, o insert real é executado com a chave anon e RLS.

**Contrato da camada de dados** (todas as funções devolvem `{ data, error }` e não lançam exceção):

- `listActiveServices()`: serviços ativos, ordenados por nome, para o agendamento público.
- `listAllServices()`: todos os serviços, inclusive inativos, para o staff.
- `createService({ name, duration_minutes, price, active })`: cadastra um serviço (RLS de staff no Supabase).
- `updateService(id, input)`: edita campos ou apenas `active`; não apaga o registro.
- `getOccupiedSlots(date)`: intervalos ocupados da data, ignorando cancelados.
- `listAppointmentsByDateRange(startDate, endDate)`: agenda do período com serviço e cliente; usada pelo painel para carregar a semana em uma consulta. `listAppointmentsByDate(date)` delega para o mesmo intervalo de um dia.
- `listScheduleBlocksByDateRange(startDate, endDate)`: bloqueios do período, somente staff.
- `createScheduleBlock({ blockDate, startTime, endTime, reason })`: cria bloqueio com validação e conflito no banco; no demo valida contra o estado em memória.
- `deleteScheduleBlock(id)`: remove/desbloqueia; no demo libera o intervalo imediatamente.
- `updateAppointmentStatus(id, status)`: altera o status pelo painel, com RLS de staff.
- `createAppointment({ serviceId, appointmentDate, startTime, customerName, customerPhone, notes })`: valida serviço, janela, funcionamento, antecedência e conflito; cria `pending`.
- `createManualAppointment({ serviceId, appointmentDate, startTime, customerName, customerPhone, notes })`: cria um agendamento pelo painel como `confirmed`; exige staff, valida serviço ativo, data futura e funcionamento, e rejeita conflito com atendimentos ativos ou `schedule_blocks`. Não aplica a janela de 60 dias nem a antecedência mínima de 4h do fluxo público.
- Códigos de erro previstos: `VALIDATION_ERROR`, `INVALID_DATE`, `INVALID_TIME`, `DATE_OUT_OF_RANGE`, `MIN_ADVANCE`, `CLOSED_DAY`, `OUTSIDE_BUSINESS_HOURS`, `SERVICE_NOT_FOUND`, `SLOT_CONFLICT`, `BLOCK_CONFLICT`, `SCHEMA_NOT_READY`, `PERMISSION_DENIED` e `DATABASE_ERROR`.
- **Modo demonstração:** sem Supabase configurado, usa serviços, agendamentos e bloqueios em memória. O seed fica no próximo dia útil (10:00 confirmado; 11:30 cancelado; bloqueio 13:00–14:00 “Intervalo / Almoço”) e `resetMockAppointments()` restaura tudo. Nenhuma exceção é lançada por falta de credenciais.

### 4.5 Painel do dono

O painel base está disponível em **`#/painel`** (link “Painel do dono” no rodapé da landing). A página `src/pages/OwnerDashboard.jsx` mantém o mesmo visual da clínica e é um app shell separado da landing.

**Implementado:**

- **Seleção de data:** input nativo, setas “Dia anterior”/“Próximo dia” e atalhos “Hoje” e “Dia de exemplo” (este último apenas no modo demonstração). A data padrão é hoje no modo real e o próximo dia útil no modo demonstração.
- **Visão semanal:** faixa Seg–Dom da semana da data selecionada, com intervalo `dd/mm – dd/mm`. Destaca o dia selecionado (esmeralda), o dia atual (contorno dourado) e mostra um ponto nos dias com agendamentos ativos. Clicar em qualquer dia troca a data imediatamente.
- **Carregamento por semana:** `listAppointmentsByDateRange(weekStart, weekEnd)` e `listScheduleBlocksByDateRange(weekStart, weekEnd)` buscam a semana em paralelo. Ao navegar entre dias da semana já carregada, agenda, total, confirmados e receita são derivados no cliente sem novo request; ao cruzar a semana, os dados são recarregados.
- **Indicador semanal:** o ponto considera agendamentos `pending`, `confirmed` ou `completed`; cancelados e no-show não acendem o marcador (mas continuam na lista do dia).
- **Resumo do dia:** três indicadores — Agendamentos (total de registros do dia, com hint de ativos versus cancelados/no-show), Confirmados e Receita estimada.
  - `activeCount` considera `pending`, `confirmed` e `completed`; `excludedCount = totalCount - activeCount`. O hint do card Agendamentos explicita essa diferença.
  - Uma nota abaixo dos cards esclarece que bloqueios ocupam a disponibilidade mas não entram nos cards, e que cancelados/no-show permanecem na agenda para histórico mas não contam como ativos nem na receita.
  - Receita estimada soma os serviços com status `pending`, `confirmed` ou `completed`; `cancelled` e `no_show` ficam fora. Tudo é recalculado ao trocar de dia ou de status.
- **Lista do dia:** horário de início/fim, cliente, telefone, serviço, duração, preço, observações e badge de status.
- **Gestão de status:** ações contextuais:
  - `pending` → **Confirmar** (`confirmed`) ou **Cancelar** (`cancelled`);
  - `confirmed` → **Concluir** (`completed`), **Não compareceu** (`no_show`) ou **Cancelar**;
  - `completed`, `cancelled` e `no_show` são somente leitura nesta base.
  - O no-show usa o mesmo bloqueio de duplo clique dos demais status; `no_show` permanece fora da contagem ativa, da receita e do indicador semanal.
- **Feedback:** botão com spinner e bloqueio durante a atualização; mensagem de sucesso no card e erro amigável; indicadores são recalculados na hora.
- **Dados:** `listAppointmentsByDate(date)` e `updateAppointmentStatus(id, status)` em `src/lib/appointments.js` reutilizam o Supabase quando configurado e o estado em memória no modo demonstração.
- **Demonstração:** o seed do próximo dia útil aparece com 10:00 confirmado e 11:30 cancelado. Reservas feitas no fluxo do cliente nesta mesma sessão entram na agenda; alterações de status são simuladas.
- **Acesso real:** o painel é protegido por login. A leitura/escrita em `appointments` passa pela RLS de staff, e a sessão do Supabase Auth é recuperada ao carregar o app. Sem sessão, o usuário é levado a `#/login`; sem papel `owner`/`staff`, o acesso é negado.
- **Logout:** botão visível “Sair” no header do painel (ícone no mobile), com loading e erro amigável.
- **Responsividade:** cards de métricas em coluna no mobile e três colunas a partir de `sm`; faixa semanal em 7 colunas (30 px por dia em 320 px), setas de 40 px, formulário e blocos empilhados, sem overflow em 320, 390 e 1440 px.
- **Navegação:** rotas por hash com normalização de aliases (`#login`, `#/login/`, `#/painel/`) para `#/login`/`#/painel`; rotas desconhecidas caem na landing sem reload ou tela em branco. Funciona offline no modo demonstração e não exige rewrite no hosting.
- **Atualização:** o botão “Atualizar” recarrega a semana (agenda + bloqueios); alterações de status refletem na lista, no resumo e no ponto da faixa semanal. Bloqueios não entram nos cards de métricas nem no ponto semanal.
- **Bloqueios sem schema:** se a consulta a `schedule_blocks` falhar (ex.: schema antigo), a agenda continua carregando e exibe um aviso com a mensagem `SCHEMA_NOT_READY`.
- **Consulta de bloqueios:** usa `select('*')` e apenas `.order('block_date', { ascending: true })` no servidor; o desempate por `start_time` é feito no cliente. Isso evita projeções/ordenações frágeis que geravam HTTP 400 no PostgREST.

**Ainda pendente:** lista de clientes, no-show e relatórios. O schema é single-clinic; o acesso de staff é global nesta fase, não por `clinic_id`.

### 4.6 Autenticação e login

- **Contexto centralizado:** `AuthContext.jsx` contém o `AuthProvider`; `authContext.js` contém o `createContext`, os helpers puros e as constantes de teste. O `useAuth()` expõe `user`, `session`, `role`, `isLoading`, `isAuthenticated`, `isOwnerOrStaff`, `isStaff` (alias), `isDemoMode`, `accessNotice`, `clearAccessNotice`, `signIn`, `requestPasswordReset`, `completePasswordReset`, `cancelPasswordRecovery`, `isPasswordRecovery`, `recoveryError`, `signInDemo` e `signOut`.
- **Helpers de validação:** `isAuthenticated(session)` exige `session.user`; `isOwnerOrStaff(user)` lê **exclusivamente** `user.app_metadata.role` e aceita `owner`/`staff`. `user_metadata` não concede acesso.
- **Sessão:** no modo Supabase, o provider hidrata com `supabase.auth.getSession()` e acompanha `supabase.auth.onAuthStateChange` (login, logout, refresh/expiração). O `App` normaliza `#login`/`#/login/` para `#/login` e `#painel`/`#/painel/` para `#/painel` com `history.replaceState`, sem recarregar.
- **Papel inválido:** se a sessão existe mas o papel não é `owner`/`staff`, o provider descarta a sessão, executa logout local (mesmo sem rede), define `accessNotice` como **“Acesso restrito à equipe autorizada”** e redireciona a guarda para `#/login`. A mensagem exata é exibida na tela de login.
- **Guarda de rota:** `StaffRoute` envolve `#/painel`, não renderiza o painel sem sessão + papel exigido e redireciona para `#/login`; enquanto verifica, mostra `AuthLoadingScreen`. `#/login` com sessão staff redireciona ao painel.
- **Login real:** tela `Login.jsx` com e-mail/senha via `signInWithPassword`, mostrar/ocultar senha, loading e erros para credenciais inválidas, e-mail não confirmado, excesso de tentativas e rede.
- **Recuperação de senha completa:** link **“Esqueci minha senha”** abre o envio em `#/login`; `requestPasswordReset(email)` chama `supabase.auth.resetPasswordForEmail` com `redirectTo` para a raiz atual. O sucesso é genérico (“se existir uma conta…”) para não revelar cadastro; excesso de solicitações, rede, e-mail inválido e erro genérico têm mensagens em português.
  - O AuthProvider reconhece `PASSWORD_RECOVERY` via `onAuthStateChange`, aceita links com `token_hash`/`type=recovery` via `verifyOtp` e mantém um marcador de recuperação para reload.
  - O `App` encaminha a recuperação para `#/login`, onde `Login.jsx` mostra “Defina uma nova senha” com confirmação, mínimo de 8 caracteres e botões de mostrar/ocultar.
  - `completePasswordReset(password)` chama `supabase.auth.updateUser({ password })`, encerra a sessão local e exibe confirmação; erros de senha fraca/igual, rede e rate limit são traduzidos em português. `cancelPasswordRecovery()` encerra o fluxo com segurança.
  - No modo demonstração, a tela de envio informa que a recuperação exige Supabase e orienta usar as credenciais de teste.
  - **Teste real pendente:** enviar o e-mail e abrir o link em um projeto Supabase/staging, validando `PASSWORD_RECOVERY` e `token_hash` de ponta a ponta.
- **Credenciais de teste:** card “Credenciais de teste” com e-mail visível e botão **“Preencher credenciais de teste”**; a senha é preenchida pelo botão, sem ser exibida. Em demonstração, a conta ativa é `demo@lumiere.local`; em ambiente Supabase, o card só aparece se `VITE_TEST_OWNER_EMAIL` e `VITE_TEST_OWNER_PASSWORD` estiverem definidos. Sem eles, a tela informa que as credenciais não estão configuradas.
- **Fallback local:** botão secundário **“Entrar em modo demonstração local”** cria uma sessão em `sessionStorage` com papel owner simulado, sobrevive ao reload da aba e é apagada no logout.
- **Modo demonstração:** o formulário também aceita as credenciais de teste locais; credenciais diferentes orientam a usar o card ou o botão de demonstração.
- **Logout:** `signOut()` limpa a sessão Supabase (com fallback local) ou a demonstração, remove `accessNotice` e o botão “Sair” do painel leva ao login.
- **Segurança:** a senha é enviada diretamente ao Supabase Auth; o app não armazena senha, não registra credenciais em log e nunca usa `service_role`. As variáveis `VITE_TEST_OWNER_*` são públicas no bundle e devem existir apenas em staging/teste, nunca em produção.
- **Validação:** credenciais inválidas exibem “E-mail ou senha incorretos” sem abrir o painel. Sessões simuladas com papel `viewer` foram rejeitadas com logout local, aviso exato e remoção da chave do storage; uma sessão simulada `owner` acessou o painel. O teste com uma conta staff real depende de credenciais de staging.

### 4.7 Segurança e privacidade

- **RLS habilitado** em `services`, `appointments` e `schedule_blocks`; grants restringem os verbos por papel.
- `anon` lê apenas serviços ativos e a view `busy_slots`. **Não há `SELECT` público em `appointments`** — nome, telefone e observações ficam protegidos.
- A reserva pública insere somente com `status = 'pending'` e passa pelas validações de data, horário, serviço ativo e antecedência.
- O `id` da reserva é gerado no navegador para permitir a confirmação sem conceder leitura da tabela. A constraint de exclusão continua impedindo conflitos.
- Staff é identificado por `app_metadata.role` (`owner`/`staff`). Testado que `user_metadata` não concede acesso. Papéis inválidos são desconectados automaticamente e recebem “Acesso restrito à equipe autorizada”.
- `schedule_blocks` não tem acesso público; a view `busy_slots` expõe apenas os intervalos ocupados, sem motivo. Teste local confirmou `permission denied` para `anon` na tabela.
- A chave `service_role` **nunca** é usada no frontend, nem exposta em variáveis `VITE_*`.
- Dados pessoais mínimos (LGPD): coletar apenas o necessário, permitir exclusão e não registrar telefone/e-mail em logs.
- Na ausência de credenciais, `src/lib/appointments.js` usa somente estado em memória e não tenta conexão.
- Segredos ficam fora do repositório em `.env.local` (ignorado pelo Git).
- O painel do dono lê e atualiza `appointments` somente via RLS de staff; a chave anon sozinha não permite listar clientes nem alterar status. O teste sem sessão retornou “Acesso restrito” sem dados.
- A autenticação usa Supabase Auth com e-mail/senha; a sessão é persistida pelo SDK e validada por `getSession`/`onAuthStateChange`. A guarda `StaffRoute` só renderiza o painel com sessão e papel `owner`/`staff`.
- Credenciais de teste em `VITE_TEST_OWNER_EMAIL`/`VITE_TEST_OWNER_PASSWORD` são embutidas no bundle (variáveis `VITE_*` são públicas). Use somente conta de teste/staging e remova-as de produção.
- O modo demonstração simula a sessão em `sessionStorage` apenas quando não há Supabase configurado; não cria token nem acessa API.
- **Pendência:** a proteção atual contra abuso é client-side; ainda faltam rate limit/captcha no servidor antes de produção.

---

## 5. Variáveis de ambiente

Apenas os **nomes** são documentados aqui. Nenhum valor real deve ser commitado neste arquivo, no README ou no código.

| Nome | Exposição | Finalidade |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Pública no bundle | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Pública no bundle | Chave anon/publishable; acesso protegido por RLS |
| `VITE_TEST_OWNER_EMAIL` | Pública no bundle | Opcional: e-mail da conta de teste exibida em `#/login` |
| `VITE_TEST_OWNER_PASSWORD` | Pública no bundle | Opcional: senha da conta de teste; preenche o formulário |

> A chave anon é pública por design, mas ainda assim não deve ser versionada: o ambiente é configurado localmente e na plataforma de deploy. **Nunca** crie uma variável `VITE_SUPABASE_SERVICE_ROLE_KEY` — a service role ignora RLS e só pode existir no servidor.
>
> As variáveis `VITE_TEST_OWNER_*` são apenas para demonstração/staging. Qualquer valor `VITE_*` é embutido no JavaScript público; nunca use a senha de uma conta real de produção nesse card.

**Configuração local:**

```bash
cp .env.example .env.local
# preencha os dois valores com os dados do projeto Supabase
```

`.env`, `.env.local` e `.env.*.local` estão no `.gitignore`. O arquivo `.env.example` fica versionado, com valores vazios.

**Comportamento sem configuração:** `src/lib/supabase.js` exporta `isSupabaseConfigured = false`, `supabase = null` e `getSupabaseClient()`, que lança um erro descritivo apenas se chamado. A UI continua funcionando em modo demonstração e `src/lib/appointments.js` usa dados em memória, sem quebrar o build.

---

## 6. UI e identidade visual

- **Paleta:** fundo neutro claro (`cream #F8F6F1`), superfícies brancas (`ivory #FCFBF8`), textos verde-escuros (`ink #1B2B26`), destaque verde-esmeralda (`emerald-deep #0F4C42` / `emerald-mid #1E6F5C`) e dourado suave (`gold #C1A165`).
- **Tipografia:** títulos em Cormorant Garamond (serifada, elegante) e corpo em Inter.
- **Componentes:** navegação fixa com menu mobile, hero com prévia de agendamento, catálogo de serviços, passo a passo, apresentação da clínica, CTA e rodapé.
- **Agendamento:** seção com stepper (Serviço → Data e horário → Seus dados), cards de serviço, date picker, grade de slots, formulário, resumo lateral e confirmação. Estados de loading, vazio, erro e sucesso são visuais e acessíveis.
- **Login:** rota `#/login` com card em duas colunas no desktop, painel esmeralda decorativo, formulário acessível, mostrar/ocultar senha, loading, erros e acesso de demonstração em um clique.
- **Painel do dono:** rota `#/painel` com header próprio (incluindo Sair), resumo em cards, filtro por data com setas, faixa semanal Seg–Dom, formulário de bloqueio, linha do tempo de agendamentos/bloqueios e ações de status com loading/sucesso/erro. Link “Painel do dono” no rodapé da landing aponta para o login.
- **Responsividade:** layout de 1 coluna no mobile, 2–4 colunas a partir de `sm`/`lg`/`xl`. Landing, agendamento, login e painel sem overflow horizontal em 320, 390 e 1440 px (ajustes com `min-w-0`). No mobile, o resumo do agendamento precede o formulário, a semana cabe em 7 colunas, os headers usam ações compactas e o logo do painel oculta o subtítulo abaixo de 360 px.
- **PWA:** manifesto, ícones any/maskable, meta tags mobile/desktop e service worker de produção; a landing pode ser instalada e aberta offline após a primeira visita.
- **Acessibilidade:** HTML semântico, `aria-label` em ícones e controles, foco visível, contraste adequado e menu com `aria-expanded`.
- **Estado atual:** a landing mantém a identidade validada e o fluxo `#agendar` está funcional. Os cards estáticos de serviço continuam ilustrativos; o fluxo busca os serviços ativos da camada de dados (Supabase ou mock).
- **Componentes reutilizáveis nesta fase:** `Logo`, `Header`, `Hero`, `Services`, `HowItWorks`, `About`, `CallToAction`, `BookingSection`, `Footer`, `OwnerDashboard` e os componentes internos de `components/booking/` e `components/dashboard/`. Tokens de cor e tipografia centralizados em `src/index.css`.

---

## 7. PWA e instalação

- **Manifesto:** `public/manifest.webmanifest` com `id`, `start_url` e `scope` na raiz, `display: standalone`, cores da marca e idioma `pt-BR`.
- **Ícones:** 192×192 e 512×512 (`any`), 512×512 (`maskable`) e `apple-touch-icon` 180×180. O SVG-fonte fica em `public/icons/icon-source.svg`.
- **Meta tags mobile/desktop:** manifesto, apple-touch-icon, `mobile-web-app-capable`, `apple-mobile-web-app-*`, `msapplication-*`, `theme-color` e `color-scheme` em `index.html`.
- **Service worker (`public/sw.js`):**
  - no `install`, cacheia o app shell, manifesto, ícones e descobre os assets com hash (`/assets/index-*.js|css`) no HTML;
  - navegação usa **network-first** com fallback para o `index.html` em cache e página offline mínima;
  - assets estáticos utilizam **cache-first**;
  - requisições cross-origin e rotas `/rest/`, `/auth/` e `/storage/` não são interceptadas nem cacheadas;
  - no `activate`, versões antigas do cache são removidas.
- **Registro:** `src/lib/registerServiceWorker.js`, chamado em `main.jsx`, registra apenas em produção (`import.meta.env.PROD`). O modo dev com HMR não recebe service worker; falhas de registro são silenciosas.
- **Versão do cache:** `lumiere-estetica-v15`. Incremente ao mudar a estratégia de cache, os ícones ou o shell.
- **Instalação:** no Android/Chrome, menu → “Instalar app”; no desktop Chrome/Edge, ícone de instalação na barra de endereços; no iPhone/iPad, Safari → Compartilhar → “Adicionar à Tela de Início”. Requer HTTPS (ou `localhost`).
- **Offline:** depois da primeira visita, landing, agendamento, login, painel e assets ficam disponíveis. Em modo demonstração é possível autenticar com um clique e usar o painel offline; fontes do Google e APIs do Supabase continuam dependendo de rede.
- **Atalhos:** o manifesto oferece “Agendar horário” (`/#agendar`) e “Painel do dono” (`/#/painel`).
- **Limites desta etapa:** sem push notifications, background sync ou aviso de nova versão; deployments devem ser na raiz do domínio (paths absolutos).
- **Validação:** Chrome reportou `installabilityErrors: []`; manifest e ícones responderam 200; service worker ativado com cache v15; reload offline serviu login com card de credenciais, painel semanal, catálogo de serviços, bloqueio seed e criação de bloqueio no modo demonstração a partir do cache.

---

## 8. Histórico inicial

### 2026-12-05 — resiliência da reserva pública

- Adicionado `submitLockRef` para bloquear duplo envio antes do próximo render, com liberação no `finally`.
- `createAppointment` passou a capturar exceções e devolver `NETWORK_ERROR`/`SERVER_ERROR`; `mapDatabaseError` reconhece falhas de fetch/network.
- Campos de nome, telefone e observações ficam desabilitados durante o envio; formulário recebe `aria-busy`.
- Mensagens distintas para falha de conexão e falha no servidor; `SLOT_CONFLICT`, honeypot, cooldown e rate limit preservados.
- Validado com Supabase simulado: dois `requestSubmit()` geraram um único POST e erro de rede exibiu mensagem clara; fluxo demo normal confirmado em 1440 px e sem overflow em 320/390.
- PWA atualizado para cache v15.

### 2026-12-05 — redefinição de senha completa no login

- AuthProvider passou a reconhecer `PASSWORD_RECOVERY` e links com `token_hash`/`type=recovery` via `verifyOtp`, preservando a recuperação em reload.
- `App` redireciona a sessão de recuperação para `#/login` e suspende o redirecionamento automático ao painel.
- `Login.jsx` ganhou a tela “Defina uma nova senha”, com confirmação, mínimo de 8 caracteres, mostrar/ocultar, erro de senha igual/fraca/rede e confirmação de sucesso.
- `completePasswordReset` usa `supabase.auth.updateUser({ password })` e encerra a sessão local após salvar; `cancelPasswordRecovery` encerra o fluxo com segurança.
- Login padrão, modo demonstração, roles e guardas preservados.
- Validado com Supabase simulado: verify/token hash, updateUser, erro de mesma senha, sucesso e responsividade em 320/390/1440.
- PWA atualizado para cache v14.
- **Pendente:** teste ponta a ponta com e-mail real em staging.

### 2026-12-05 — recuperação de senha no login

- Adicionado o link “Esqueci minha senha” e o modo de recuperação em `#/login`.
- Criado `requestPasswordReset(email)` no AuthContext, usando `supabase.auth.resetPasswordForEmail` com redirecionamento para a raiz atual.
- Sucesso genérico para evitar enumeração de contas; tratamento de rate limit, rede e e-mail inválido em português.
- No modo demonstração, a recuperação informa que o envio exige Supabase e orienta usar as credenciais de teste.
- Login normal, credenciais de teste, roles e guarda de rota preservados; layout validado em 320/390/1440.
- PWA atualizado para cache v13.
- A definição da nova senha foi implementada na entrada seguinte.

### 2026-12-05 — ação de no-show no painel

- Habilitada a transição `confirmed → no_show` com o botão **“Não compareceu”** no card do agendamento.
- O status usa o mesmo bloqueio de duplo clique (`updatingId`) e exibe badge “Não compareceu”; depois da ação, o card fica somente leitura.
- `no_show` permanece fora de `activeCount`, da receita e do ponto semanal, e libera o horário em `busy_slots`.
- Nenhuma alteração de schema, cálculo de receita, contagem ativa, faixa semanal ou fluxo público.
- Validado em modo demonstração: cards, faixa semanal e slot público liberado; responsividade em 320/390/1440.
- PWA atualizado para cache v12.

### 2026-12-05 — agendamento manual no painel

- Adicionado o botão “Novo agendamento” e um formulário inline no painel para data, serviço, horário, cliente, telefone e observações.
- Criada `createManualAppointment` na camada de dados; o registro nasce `confirmed`, usa RLS de staff e valida serviço ativo, funcionamento, duração e conflitos via `busy_slots` (atendimentos e bloqueios).
- O dono pode encaixar horários do dia sem a janela de 60 dias/4h do fluxo público; conflitos continuam bloqueados pelas regras e constraints existentes.
- Agenda, resumo e disponibilidade pública são atualizados imediatamente no demo; no Supabase real, a criação usa a mesma RLS de staff.
- Validado em 320, 390 e 1440 px, com criação, conflito com atendimento, conflito com bloqueio e slot público ocupado.
- PWA atualizado para cache v11; documentação atualizada.

### 2026-12-05 — clareza do resumo e proteção da reserva

- O hint do card Agendamentos passou a mostrar `activeCount` e `excludedCount`; uma nota abaixo dos cards esclarece bloqueios, cancelados e no-show.
- Adicionada proteção inicial contra abuso no fluxo público: honeypot oculto, cooldown local de 15 s e limite de 3 reservas por 10 min via `localStorage`.
- O fluxo de 3 etapas, o tratamento de `SLOT_CONFLICT`, as regras de disponibilidade/overbooking e o modo demonstração foram preservados.
- PWA atualizado para cache v10.

### 2026-12-04 — v0.10.0 (catálogo de serviços)

- Criada a seção “Serviços da clínica” no painel, com lista de ativos/inativos, criação e edição de nome, duração, preço e status.
- O catálogo não apaga serviços fisicamente; a desativação oculta do agendamento público e preserva o histórico/FK.
- Adicionadas `listAllServices`, `createService` e `updateService` à camada de dados, com validação e RLS de staff no Supabase.
- O fallback demo passou a ter serviços mutáveis; o agendamento público lê apenas ativos e usa os valores atualizados de duração/preço.
- Catálogo integrado ao `#/painel` abaixo da agenda, com formulário acessível e responsivo em 320/390/1440.
- Validado: criação, edição, desativação de serviço com histórico, ocultação no fluxo público, novo serviço na etapa 1/2 e persistência demo.
- PWA atualizado para cache v9; documentação e versão 0.10.0.

### 2026-12-04 — v0.9.1 (rotas e consulta de bloqueios)

- `App.jsx` normaliza aliases de hash (`#login`, `#/login/`, `#painel`, `#/painel/`) para as rotas canônicas com `history.replaceState`, sem reload.
- Rotas desconhecidas agora caem na landing, sem tela em branco nem recarregamento forçado.
- Consulta de `schedule_blocks` simplificada para `select('*')` e uma única ordenação servidor (`block_date`); `start_time` é ordenado no cliente. Elimina a sintaxe que gerava HTTP 400 no PostgREST.
- PWA atualizado para cache v8; documentação e versão 0.9.1.

### 2026-12-03 — v0.9.0 (autenticação consolidada e credenciais de teste)

- `AuthProvider` e `AuthContext` consolidados em `src/context/AuthContext.jsx`; contexto e helpers puros ficam em `authContext.js`.
- Adicionados os helpers `isAuthenticated(session)` e `isOwnerOrStaff(user)`, com leitura de `app_metadata.role`.
- Sessão válida com papel inválido agora executa logout local automático, limpa o storage e exibe **“Acesso restrito à equipe autorizada”**.
- Criada a guarda `StaffRoute` para `#/painel`, com redirecionamento imediato para `#/login` sem sessão/papel.
- Tela `#/login` renomeada para `Login.jsx` e recebeu o card “Credenciais de teste” com botão de preenchimento e o fallback secundário “Entrar em modo demonstração local”.
- Credenciais de teste reais são opcionais via `VITE_TEST_OWNER_EMAIL`/`VITE_TEST_OWNER_PASSWORD`; no demo o card usa `demo@lumiere.local`.
- Testes com sessões simuladas: papel `viewer` foi desconectado, storage limpo e mensagem exata exibida; papel `owner` acessou o painel.
- Validado login demo por preenchimento e por um clique, logout, redirecionamento de rota e responsividade em 320/390 px.
- PWA atualizado para cache v7; documentação e versão 0.9.0.

### 2026-12-03 — v0.8.0 (gestão de bloqueios horários)

- Criada a tabela `schedule_blocks` (data, início, fim, motivo opcional) com constraints de ordem e sobreposição.
- `busy_slots` passou a unir agendamentos ativos e bloqueios, sem expor motivo ou PII.
- Triggers recíprocos impedem reserva × bloqueio e bloqueio × agendamento ativo; advisory locks por data serializam operações concorrentes.
- RLS: `schedule_blocks` é exclusivo do staff; anon só vê os intervalos ocupados pela view.
- Painel ganhou o botão “Bloquear horário”, formulário com motivo e atalhos, além do card “Bloqueado” com “Desbloquear”.
- Agenda do dia agora mistura agendamentos e bloqueios em ordem cronológica; métricas e faixa semanal continuam considerando apenas agendamentos.
- Fallback demo inclui bloqueio seed 13:00–14:00 e impede reservas públicas nesse intervalo.
- Validado em PostgreSQL local: RLS, conflitos, view pública, delete, schema reaplicado e lock transacional.
- Validado no browser: criação, erro de conflito, bloqueio em outra semana, remoção, slots públicos ocupados/liberados e responsividade em 320/390/1440.
- PWA atualizado para cache v6 e validado offline com bloqueios (inclusive criação); documentação e versão 0.8.0.

### 2026-12-03 — v0.7.0 (navegação de data e visão semanal)

- Adicionada faixa semanal Seg–Dom com destaque do dia selecionado, do dia atual e ponto em dias com agendamentos ativos.
- Adicionados botões “Dia anterior”/“Próximo dia” ao lado do seletor de data; “Hoje” continua disponível como atalho.
- Criado `WeekStrip` e helpers `getWeekStart`, `getWeekDates` e `formatWeekRange`.
- Adicionado `listAppointmentsByDateRange` à camada de dados; o painel carrega a semana em uma consulta e deriva o dia selecionado no cliente, tornando a troca de dia instantânea.
- Navegação por setas cruza semanas e recarrega o período; “Hoje” retorna à semana atual.
- Status e receita são recalculados imediatamente após trocar o dia ou cancelar/concluir um atendimento; o ponto semanal também é atualizado.
- Validado no modo demonstração: datas com múltiplos agendamentos, indicadores, setas, Hoje, cancelamento e recarga de semana.
- Validado em 320, 390 e 1440 px sem overflow; faixa semanal com sete colunas e legenda responsiva.
- PWA atualizado para cache v5 e validado offline com a faixa semanal; `installabilityErrors: []`.
- Documentação e versão atualizadas para 0.7.0.

### 2026-12-02 — v0.6.0 (autenticação e login do dono)

- Criados `AuthContext`, `AuthProvider` e `useAuth()` com `getSession`, `onAuthStateChange`, login, logout e estado de carregamento.
- Criada a tela `#/login` com e-mail/senha, mostrar/ocultar senha, loading, erros amigáveis e layout responsivo.
- Protegidas as rotas `#/login` e `#/painel`: sem sessão redireciona ao login; após login staff vai ao painel e recarrega via RLS.
- Adicionado login por convite à demonstração com um clique e persistência em `sessionStorage`; logout limpa a sessão.
- Adicionado botão “Sair” no header do painel e tratamento de erro de logout.
- Validado o modo demonstração: redirect, login, agenda com seed, persistência após reload, logout e login mobile em 320/390 px.
- Validado login real com credenciais inválidas: erro amigável, sem sessão e sem acesso ao painel. A escrita com sessão staff real fica para staging.
- PWA atualizado para cache v4 e validado offline (login demo + painel); `installabilityErrors: []`.
- Atualizados `Logo` compacto no mobile, documentação e versão 0.6.0.

### 2026-12-02 — v0.5.0 (base do painel do dono)

- Criada a rota `#/painel` com `OwnerDashboard`, header próprio e link no rodapé da landing.
- Implementados resumo por data (total, confirmados e receita estimada), lista com dados de cliente/serviço e gestão de status (`confirmado`, `concluído`, `cancelado`).
- Adicionados `listAppointmentsByDate` e `updateAppointmentStatus` à camada de dados, com fallback em memória e RLS de staff no Supabase.
- Adicionados loading por linha, feedback de sucesso/erro, bloqueio durante atualização e recálculo imediato dos indicadores.
- Criada mensagem específica de acesso restrito para o painel real sem sessão; teste anônimo não expôs nenhum agendamento.
- Validado o modo demonstração: seed com 2 agendamentos, inclusão de 2 pendentes, confirmação, conclusão e cancelamento com métricas e receita recalculadas.
- Validado mobile em 390 e 320 px sem overflow, navegação de ida/volta e PWA cache v3 com painel offline.
- Atualizados atalhos do PWA (`Agendar` e `Painel do dono`) e documentação; versão 0.5.0.

### 2026-12-01 — v0.4.0 (fluxo de agendamento do cliente)

- Criada a seção `#agendar` com fluxo em 3 etapas e integração com header, hero, cards de serviço, CTA e footer.
- Criados `ServiceStep`, `ScheduleStep`, `DetailsStep`, `BookingSummary`, `BookingConfirmation`, `StepIndicator` e `BookingSection`.
- Criados `src/lib/booking.js` (geração de slots, janela de datas, antecedência e conflito) e `src/lib/format.js` (BRL, datas e duração).
- Implementados loading, erros com retry, validação de formulário, estado de envio, confirmação com resumo e tratamento específico de `SLOT_CONFLICT`.
- Ajustado o resumo para aparecer antes do formulário no mobile e mantida a responsividade sem overflow em 320/390/1440 px.
- Cache PWA atualizado para `lumiere-estetica-v2`; fluxo funciona offline em modo demonstração.
- Testes no navegador: serviços com preço BRL, bloqueio de 4 slots por duração de 75 min, seleção de horário, validação de nome/telefone, confirmação e conflito simulado com retorno à agenda e slot atualizado.
- Teste de leitura contra o Supabase real: 4 serviços e 20 slots carregados, sem gravar reservas de teste.
- PWA revalidado: `installabilityErrors: []`, cache v2 com assets e offline servindo a landing.
- `npm run lint` e `npm run build` validados; versão atualizada para 0.4.0.

### 2026-11-30 — v0.3.0 (PWA instalável)

- Criado `public/manifest.webmanifest` com nome, idioma, escopo, cores, ícones any/maskable e atalho para agendamento.
- Criados ícones 192/512/maskable e apple-touch-icon em `public/icons/`.
- Adicionadas meta tags de PWA/iOS/Windows e vínculo do manifesto em `index.html`.
- Criado `public/sw.js` com pré-cache do shell e dos assets com hash, network-first para navegação, cache-first para estáticos e fallback offline.
- Criado `src/lib/registerServiceWorker.js`, registrado somente em produção e integrado em `main.jsx`.
- Corrigido overflow horizontal do CTA do hero em telas pequenas (320–414 px) com `min-w-0` no bloco de prévia.
- Documentado como executar o schema SQL no Supabase e como instalar/testar o PWA.
- Validado em Chrome: manifesto e ícones 200, `installabilityErrors: []`, service worker ativo, cache dos assets e recarga offline.
- `npm run lint` e `npm run build` validados; versão atualizada para 0.3.0.

### 2026-11-30 — v0.2.0 (camada de dados inicial)

- Criado `supabase/schema.sql` com `services`, `appointments`, índices, trigger de duração, view pública `busy_slots`, constraint anti-overbooking e políticas RLS.
- `end_time` passou a ser derivado da duração do serviço; preço usa `numeric(10,2)`.
- Criada a identificação de staff via `app_metadata.role` (`owner`/`staff`) e revogado o acesso público de leitura a `appointments`.
- Criado `src/lib/appointments.js` com `listActiveServices`, `getOccupiedSlots`, `createAppointment`, validações de janela/funcionamento/antecedência e estado mockado em memória para o modo demonstração.
- Adicionado `resetMockAppointments()` para restaurar o seed de demonstração (próximo dia útil).
- Schema aplicado e reaplicado com sucesso em PostgreSQL 16 descartável (idempotência validada).
- Testes SQL: leitura pública apenas de serviços ativos; insert anônimo pending; view sem PII; conflito bloqueado por `EXCLUDE`; cancelado libera o slot; domingo, >60 dias, <4h e serviço inativo rejeitados; staff por `app_metadata` funciona e `user_metadata` não escala privilégio.
- Testes de runtime no navegador/Vite: 4 serviços ativos, conflito `SLOT_CONFLICT`, serviço inativo, fora do horário, domingo, data inválida, criação bem-sucedida, ignore de cancelado e reset.
- Landing page preservada; `npm run lint` e `npm run build` validados.

### 2026-11-30 — v0.1.0 (base inicial)

- Criado o projeto com Vite + React (JavaScript/JSX).
- Instalados e configurados Tailwind CSS 4 (via `@tailwindcss/vite`), `lucide-react` e `@supabase/supabase-js`.
- Definidos tokens de identidade visual (paleta clara, verde-esmeralda e dourado suave) e tipografia.
- Criada a landing page responsiva com header, hero com prévia de agendamento, serviços, como funciona, sobre, CTA e rodapé.
- Criada a estrutura `src/components`, `src/pages` e `src/lib`.
- Criado `src/lib/supabase.js` com leitura de `import.meta.env` e fallback seguro.
- Criado `.env.example` com nomes das variáveis e valores vazios.
- Atualizado `.gitignore` para ignorar `.env`, `.env.local` e `.env.*.local`.
- Criados `PROJECT.md` (este documento) e `README.md`.
- Build de produção validado, lint sem avisos e interface verificada em desktop, tablet e mobile (sem overflow horizontal).
- Menu mobile e fallback de modo demonstração do Supabase testados em navegador.

---

## 9. Próximos passos

1. **Teste real de staff:** criar uma conta owner/staff em staging, validar login, leitura e atualização de status via RLS e o logout.
2. **Autenticação complementar:** recuperação de senha, convite/criação de usuários staff e proteção contra abuso no login.
3. **Painel:** no-show, lista de clientes e relatórios.
4. **Ambiente de staging:** reaplicar o schema atualizado no projeto Supabase (incluindo `schedule_blocks`), cadastrar os serviços definitivos e testar insert/update real antes de produção.
5. **Buffer e feriados:** buffer de 10 min entre atendimentos e tabela de feriados; os bloqueios manuais já estão implementados.
6. **Robustez:** rate limit/captcha no servidor para a reserva pública (o cooldown/honeypot atuais são client-side), testes unitários adicionais da disponibilidade e alerta de nova versão do PWA.
7. **Deploy:** Vercel/Netlify com as variáveis configuradas no painel do provedor.
8. **Notificações:** e-mail transacional de confirmação e lembrete (pós-MVP).
9. **PWA avançado:** screenshots para instalação mais rica e push notifications (pós-MVP).
10. **Performance:** avaliar code-splitting do bundle em modo Supabase (build atual ~619 kB minificado, ~165 kB gzip) para reduzir o tempo de primeira carga.

---

## 10. Como rodar

```bash
npm install
cp .env.example .env.local   # opcional para o modo demonstração
npm run dev                  # http://localhost:5173 (sem service worker)
npm run lint
npm run build
npm run preview              # http://localhost:4173 (testa PWA e offline)
```

A landing fica em `/`, o agendamento em `/#agendar`, o login do dono em `/#/login` e o painel em `/#/painel`. Sem Supabase configurado, use o card de credenciais de teste ou “Entrar em modo demonstração local” na tela de login.

Para usar o Supabase real: execute `supabase/schema.sql` no SQL Editor do projeto, preencha `.env.local` e cadastre os serviços iniciais. As reservas de demonstração continuam disponíveis quando as variáveis estão vazias.

O service worker só é registrado no build de produção; use `npm run preview` para testar instalação e cache offline. Em deploy, sirva o app por HTTPS na raiz do domínio.

Requisitos: Node.js 20+ (recomendado 24) e npm.
