# PROJECT.md — Lumière Estética

> Documentação viva do projeto. Atualize este arquivo a cada mudança relevante de escopo, regra de negócio ou arquitetura.

**Última atualização:** 30/11/2026
**Versão:** 0.3.0 — PWA instalável + camada de dados inicial
**Status:** landing page validada e instalável como PWA; schema/RLS prontos. UI de reserva e autenticação ainda não conectadas.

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
- Catálogo de serviços com duração e preço.
- Fluxo de agendamento do cliente (serviço → data → horário → confirmação).
- Autenticação de cliente e painel do dono com Supabase.
- Regras de disponibilidade e bloqueio de horários concorrentes.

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
| Backend/Auth | Supabase (PostgreSQL, Auth, RLS) | Schema e RLS iniciais em `supabase/schema.sql`; Auth e UI ainda não conectadas |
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
    │   ├── Logo.jsx
    │   ├── Header.jsx         # navegação fixa + menu mobile
    │   ├── Hero.jsx           # apresentação + prévia de agendamento
    │   ├── Services.jsx       # catálogo com duração e preço
    │   ├── HowItWorks.jsx     # fluxo em 3 passos + regra de bloqueio
    │   ├── About.jsx          # a clínica, horários e diferenciais
    │   ├── CallToAction.jsx
    │   └── Footer.jsx         # contato, horários e status da integração
    ├── pages/
    │   └── Home.jsx
    └── lib/
        ├── appointments.js    # serviços, horários ocupados e reserva
        ├── registerServiceWorker.js
        └── supabase.js        # cliente com fallback seguro
```

### Estrutura planejada (próximas etapas)

```text
src/
├── pages/
│   ├── Booking.jsx            # fluxo de reserva do cliente
│   ├── Login.jsx              # magic link / autenticação
│   └── OwnerDashboard.jsx     # agenda e gestão da clínica
├── components/
│   ├── booking/               # ServicePicker, DatePicker, TimeSlots, Summary
│   └── dashboard/             # AgendaView, ServiceForm, BlockForm, Metrics
├── lib/
│   ├── appointments.js
│   ├── format.js              # moeda, data e duração em pt-BR
│   └── supabase.js
├── context/
│   └── AuthContext.jsx
└── hooks/
    └── useBooking.js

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
3. Confirme em **Table Editor** que `services` e `appointments` existem e, em **Database → Views**, que `busy_slots` foi criada.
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
- **Índices**: `appointments_date_status_idx` (data/hora dos ativos), `appointments_service_id_idx`, `appointments_customer_phone_idx` e `appointments_created_at_idx`.

#### View pública `busy_slots`

Expõe **apenas** `appointment_date`, `start_time` e `end_time` de agendamentos `pending`/`confirmed`. É intencionalmente `security definer` com `security_barrier`: a tabela `appointments` não tem `SELECT` para `anon`, mas a view pode projetar somente os horários ocupados. Nunca adicionar nome, telefone, observações ou `id` a essa projeção.

#### Matriz de acesso inicial

| Recurso | `anon` | `authenticated` (não-staff) | staff (`owner`/`staff`) |
| --- | --- | --- | --- |
| `services` | Lê somente ativos | Lê somente ativos | Lê todos + CRUD |
| `appointments` | Sem `SELECT`; só `INSERT` pending | Sem `SELECT`; só `INSERT` pending | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `busy_slots` | `SELECT` | `SELECT` | `SELECT` |

Regras da política pública de inserção:

- `status = 'pending'` e serviço ativo;
- data entre hoje e 60 dias à frente;
- pelo menos 4h de antecedência;
- dentro do funcionamento (seg–sex 09h–19h; sáb 09h–14h; domingo fechado).

O papel de staff é lido de `auth.jwt().app_metadata.role` (somente `owner`/`staff`). Esse campo não é editável pelo próprio usuário; `user_metadata` **não** concede acesso. A função `is_clinic_staff()` é `security definer`, com `search_path` fixo, e executável apenas por `authenticated`.

**Pendências de segurança/operação:** rate limit ou captcha na reserva pública, limite de tentativas, tabela de feriados, buffer entre atendimentos e auditoria de alterações.

### 4.3 Disponibilidade e bloqueio de horário

- **Funcionamento:** segunda a sexta, 09h–19h; sábado, 09h–14h; domingos fechados. Feriados ainda não têm tabela própria (pendência).
- **Fuso horário:** `appointment_date`, `start_time` e `end_time` são horários locais da clínica (`America/Sao_Paulo`). `created_at` é `timestamptz`.
- **Grade:** a UI deve oferecer inícios a cada 30 minutos; a duração real do serviço prevalece. Um serviço de 75 min iniciado às 10:00 termina às 11:15.
- **Duração:** `end_time` é calculado pelo banco a partir de `services.duration_minutes`. O cliente não consegue inflar o intervalo.
- **Conflito:** um horário está ocupado se `[início, fim)` intersectar um agendamento `pending` ou `confirmed`. Intervalos adjacentes (um termina 11:00, outro começa 11:00) são permitidos.
- **Cancelados:** `cancelled` não aparece em `busy_slots` nem na constraint de exclusão, liberando o slot imediatamente.
- **Antecedência:** reservas no passado, com menos de 4h ou com mais de 60 dias são rejeitadas tanto na lib quanto na RLS.
- **Disponibilidade pública:** consultada pela view `busy_slots`, que não expõe cliente, serviço ou observações.
- **Concorrência:** a constraint `appointments_no_overlap` é a garantia final contra double booking. Duas requisições simultâneas não conseguem confirmar o mesmo horário, mesmo que passem pelo pré-check da lib.
- **Buffer de 10 min:** previsto, mas **não implementado** nesta etapa; os intervalos bloqueados são exatamente `start_time`–`end_time`.
- **Bloqueios manuais do dono:** almoço, folga e feriado ainda dependem de uma tabela futura (`schedule_blocks`); nesta etapa, apenas agendamentos ocupam a agenda.
- **Status:** `pending` → `confirmed` → `completed`; alternativas `cancelled` e `no_show`. Apenas `pending` e `confirmed` ocupam a agenda; o público só cria `pending`.

### 4.4 Fluxo do cliente

1. O cliente acessa a landing page e escolhe um serviço, vendo duração e preço.
2. Seleciona a data e um horário disponível para a duração completa do serviço.
3. Informa nome e telefone (e-mail ainda não é coletado).
4. Revisa o resumo e confirma a reserva.
5. O agendamento nasce `pending`; a confirmação será feita pelo painel da clínica.
6. O cliente poderá cancelar/reagendar em uma etapa futura, respeitando a antecedência mínima.

> **Nesta versão:** a landing continua apenas com âncoras de navegação. A camada `src/lib/appointments.js` já implementa `listActiveServices`, `getOccupiedSlots` e `createAppointment`; a página de reserva ainda não consome essas funções.

**Contrato da camada de dados** (todas as funções devolvem `{ data, error }` e não lançam exceção):

- `listActiveServices()`: serviços ativos, ordenados por nome.
- `getOccupiedSlots(date)`: intervalos ocupados da data, ignorando cancelados.
- `createAppointment({ serviceId, appointmentDate, startTime, customerName, customerPhone, notes })`: valida serviço, janela, funcionamento, antecedência e conflito; cria `pending`.
- Códigos de erro previstos: `VALIDATION_ERROR`, `INVALID_DATE`, `INVALID_TIME`, `DATE_OUT_OF_RANGE`, `MIN_ADVANCE`, `CLOSED_DAY`, `OUTSIDE_BUSINESS_HOURS`, `SERVICE_NOT_FOUND`, `SLOT_CONFLICT`, `PERMISSION_DENIED` e `DATABASE_ERROR`.
- **Modo demonstração:** sem Supabase configurado, usa serviços e agendamentos em memória. O seed fica no próximo dia útil (10:00 confirmado; 11:30 cancelado) e `resetMockAppointments()` restaura o estado. Nenhuma exceção é lançada por falta de credenciais.

### 4.5 Painel do dono

- Login via Supabase Auth e perfil `owner`/`staff` será implementado na próxima etapa; as políticas RLS já reconhecem esse papel.
- Agenda diária e semanal com cliente, serviço, horário e status.
- Criação manual de agendamento, confirmação, conclusão e marcação de no-show.
- CRUD de serviços (duração e preço) já tem políticas de staff no banco; a UI será criada depois.
- Bloqueios de horário, lista de clientes e histórico recente ainda pendentes.
- Indicadores iniciais (atendimentos da semana, ocupação, no-show e receita prevista) ainda pendentes.
- O schema é single-clinic; o acesso de staff é global nesta fase, não por `clinic_id`.

### 4.6 Segurança e privacidade

- **RLS habilitado** em `services` e `appointments`; grants restringem os verbos por papel.
- `anon` lê apenas serviços ativos e a view `busy_slots`. **Não há `SELECT` público em `appointments`** — nome, telefone e observações ficam protegidos.
- A reserva pública insere somente com `status = 'pending'` e passa pelas validações de data, horário, serviço ativo e antecedência.
- O `id` da reserva é gerado no navegador para permitir a confirmação sem conceder leitura da tabela. A constraint de exclusão continua impedindo conflitos.
- Staff é identificado por `app_metadata.role` (`owner`/`staff`). Testado que `user_metadata` não concede acesso.
- A chave `service_role` **nunca** é usada no frontend, nem exposta em variáveis `VITE_*`.
- Dados pessoais mínimos (LGPD): coletar apenas o necessário, permitir exclusão e não registrar telefone/e-mail em logs.
- Na ausência de credenciais, `src/lib/appointments.js` usa somente estado em memória e não tenta conexão.
- Segredos ficam fora do repositório em `.env.local` (ignorado pelo Git).
- **Pendência:** limitar abuso da reserva pública (rate limit/captcha) antes de produção.

---

## 5. Variáveis de ambiente

Apenas os **nomes** são documentados aqui. Nenhum valor real deve ser commitado neste arquivo, no README ou no código.

| Nome | Exposição | Finalidade |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Pública no bundle | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Pública no bundle | Chave anon/publishable; acesso protegido por RLS |

> A chave anon é pública por design, mas ainda assim não deve ser versionada: o ambiente é configurado localmente e na plataforma de deploy. **Nunca** crie uma variável `VITE_SUPABASE_SERVICE_ROLE_KEY` — a service role ignora RLS e só pode existir no servidor.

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
- **Responsividade:** layout de 1 coluna no mobile, 2–4 colunas a partir de `sm`/`lg`/`xl`. CTA do hero sem overflow entre 320 e 414 px (correção com `min-w-0`).
- **PWA:** manifesto, ícones any/maskable, meta tags mobile/desktop e service worker de produção; a landing pode ser instalada e aberta offline após a primeira visita.
- **Acessibilidade:** HTML semântico, `aria-label` em ícones e controles, foco visível, contraste adequado e menu com `aria-expanded`.
- **Estado atual:** a landing page permanece visualmente fiel ao design validado, agora com suporte a instalação. Os dados exibidos nela (serviços, avaliações e contatos) ainda são ilustrativos; a UI de reserva ainda não consome `appointments.js`.
- **Componentes reutilizáveis nesta fase:** `Logo`, `Header`, `Hero`, `Services`, `HowItWorks`, `About`, `CallToAction`, `Footer`. Tokens de cor e tipografia centralizados em `src/index.css`.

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
- **Versão do cache:** `lumiere-estetica-v1`. Incremente ao mudar a estratégia de cache ou os ícones.
- **Instalação:** no Android/Chrome, menu → “Instalar app”; no desktop Chrome/Edge, ícone de instalação na barra de endereços; no iPhone/iPad, Safari → Compartilhar → “Adicionar à Tela de Início”. Requer HTTPS (ou `localhost`).
- **Offline:** depois da primeira visita, a landing e os assets ficam disponíveis. Fontes do Google e APIs do Supabase continuam dependendo de rede; em modo demonstração o conteúdo estático funciona offline.
- **Limites desta etapa:** sem push notifications, background sync ou aviso de nova versão; deployments devem ser na raiz do domínio (paths absolutos).
- **Validação:** Chrome reportou `installabilityErrors: []`; manifest e ícones responderam 200; service worker ativado; reload offline serviu a landing com o bundle em cache.

---

## 8. Histórico inicial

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

1. **Supabase:** aplicar `supabase/schema.sql` no SQL Editor, cadastrar os serviços e definir `app_metadata.role = 'owner'` para o dono.
2. **Fluxo de reserva:** criar `pages/Booking.jsx` consumindo `listActiveServices` e `getOccupiedSlots`; conectar o formulário a `createAppointment`.
3. **Autenticação:** magic link para clientes e login do dono; tela de login e `AuthContext`.
4. **Painel do dono:** agenda diária/semanal, CRUD de serviços, confirmação e no-show.
5. **Bloqueios e buffer:** tabela `schedule_blocks`, buffer de 10 min e tabela de feriados.
6. **Robustez:** rate limit/captcha na reserva pública, testes unitários da disponibilidade e teste de integração com Supabase real.
7. **Deploy:** Vercel/Netlify com as variáveis configuradas no painel do provedor.
8. **Notificações:** e-mail transacional de confirmação e lembrete (pós-MVP).
9. **PWA avançado:** aviso de nova versão, screenshots para instalação mais rica e push notifications (pós-MVP).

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

Para usar o Supabase real: execute `supabase/schema.sql` no SQL Editor do projeto, preencha `.env.local` e cadastre os serviços iniciais. As reservas de demonstração continuam disponíveis quando as variáveis estão vazias.

O service worker só é registrado no build de produção; use `npm run preview` para testar instalação e cache offline. Em deploy, sirva o app por HTTPS na raiz do domínio.

Requisitos: Node.js 20+ (recomendado 24) e npm.
