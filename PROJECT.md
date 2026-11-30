# PROJECT.md — Lumière Estética

> Documentação viva do projeto. Atualize este arquivo a cada mudança relevante de escopo, regra de negócio ou arquitetura.

**Última atualização:** 30/11/2026
**Versão:** 0.1.0 — base inicial (landing page de apresentação)
**Status:** interface pronta para demonstração; persistência e autenticação ainda não implementadas.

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
- Catálogo de serviços com duração e preço.
- Fluxo de agendamento do cliente (serviço → data → horário → confirmação).
- Autenticação de cliente e painel do dono com Supabase.
- Regras de disponibilidade e bloqueio de horários concorrentes.

**Fora do MVP:**
- Pagamento online e cobrança de sinal.
- Assinaturas/planos e programa de fidelidade.
- Múltiplas unidades e multi-tenant completo (o modelo já nasce com `clinic_id`).
- Aplicativo nativo e notificações por WhatsApp/SMS.
- Relatórios financeiros avançados.

---

## 2. Stack

| Camada | Tecnologia | Observação |
| --- | --- | --- |
| Frontend | React 19 | Componentes funcionais, JavaScript/JSX |
| Build/dev server | Vite 8 | HMR e build otimizado |
| Estilização | Tailwind CSS 4 | Plugin `@tailwindcss/vite`, tokens em `src/index.css` |
| Ícones | lucide-react | Traços finos, combinando com a identidade |
| Backend/Auth | Supabase (PostgreSQL, Auth, RLS) | Cliente instalado; integração na próxima etapa |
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
│   └── favicon.svg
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
│   ├── availability.js        # geração de slots e checagem de conflito
│   ├── format.js              # moeda, data e duração em pt-BR
│   └── supabase.js
├── data/
│   └── services.js            # catálogo transitório até o banco entrar
├── context/
│   └── AuthContext.jsx
└── hooks/
    └── useAvailability.js

supabase/
└── migrations/                # schema, políticas RLS e constraints
```

---

## 4. Regras de negócio iniciais

### 4.1 Serviços

- Cada serviço possui: `id`, `clinic_id`, `name`, `description`, `duration_min`, `price_cents`, `is_active`.
- `duration_min` é múltiplo de 15 minutos. `price_cents` é inteiro em centavos de BRL — **nunca** usar ponto flutuante para dinheiro.
- Serviço inativo não aparece no catálogo público nem aceita novas reservas; agendamentos antigos permanecem no histórico.
- Preços e durações exibidos com formatação `pt-BR` (ex.: `R$ 180`).

**Catálogo inicial (ilustrativo):**

| Serviço | Duração | Preço |
| --- | --- | --- |
| Limpeza de pele profunda | 60 min | R$ 180 |
| Peeling de diamante | 50 min | R$ 220 |
| Microagulhamento | 75 min | R$ 350 |
| Drenagem linfática | 60 min | R$ 160 |

### 4.2 Disponibilidade e bloqueio de horário

- **Funcionamento:** segunda a sexta, 09h–19h; sábado, 09h–14h; domingos e feriados fechados.
- **Fuso horário:** todas as regras usam `America/Sao_Paulo`. Datas são persistidas como `timestamptz`.
- **Grade:** slots a cada 30 minutos. Um serviço de 75 min ocupa 3 slots consecutivos (ex.: 10:00–11:15).
- **Conflito:** um horário está ocupado se o intervalo `[início, fim)` do novo agendamento intersectar qualquer agendamento com status `pending` ou `confirmed`, ou qualquer bloqueio manual ativo.
- **Buffer:** ao final de cada atendimento, reservar 10 min para preparação/limpeza da sala (configurável por clínica).
- **Bloqueios do dono:** almoço, folga, curso ou feriado tornam os slots indisponíveis sem criar um agendamento de cliente.
- **Antecedência:** não permitir reservas no passado, com menos de 4h de antecedência no mesmo dia, nem com mais de 60 dias.
- **Cancelamento:** libera o slot imediatamente. O cliente pode cancelar até 4h antes; depois disso, contatar a clínica.
- **Status:** `pending` → `confirmed` → `completed`; alternativas `cancelled` e `no_show`. Apenas `pending` e `confirmed` ocupam a agenda.
- **Concorrência:** a garantia final contra double booking é uma **constraint de exclusão no PostgreSQL** sobre o intervalo do atendimento; a UI não é a única defesa. Duas requisições simultâneas não podem confirmar o mesmo horário.

### 4.3 Fluxo do cliente

1. O cliente acessa a landing page e escolhe um serviço, vendo duração e preço.
2. Seleciona a data e um horário disponível para a duração completa do serviço.
3. Informa nome e telefone (e e-mail, se quiser receber confirmação).
4. Revisa o resumo e confirma a reserva.
5. O agendamento nasce `pending` e é confirmado pela clínica ou automaticamente, conforme configuração.
6. O cliente pode cancelar ou reagendar respeitando a antecedência mínima.

> **Nesta versão:** os CTAs são âncoras de navegação. Nenhum dado é coletado ou persistido ainda.

### 4.4 Painel do dono

- Login restrito via Supabase Auth, com perfil `owner` ou `staff`.
- Agenda diária e semanal com cliente, serviço, horário e status.
- Criação manual de agendamento, confirmação, conclusão e marcação de no-show.
- CRUD de serviços (duração e preço) e de bloqueios de horário.
- Lista de clientes e histórico recente.
- Indicadores iniciais: atendimentos da semana, taxa de ocupação, no-show e receita prevista.
- Acesso limitado aos dados da própria clínica, garantido por RLS com `clinic_id`.

### 4.5 Segurança e privacidade

- **RLS habilitado** em todas as tabelas expostas no schema público.
- Cliente autenticado acessa apenas os próprios agendamentos; `owner`/`staff` acessam apenas a própria clínica.
- A chave `service_role` **nunca** é usada no frontend, nem exposta em variáveis `VITE_*`.
- Dados pessoais mínimos (LGPD): coletar apenas o necessário, permitir exclusão e não registrar telefone/e-mail em logs.
- Segredos ficam fora do repositório em `.env.local` (ignorado pelo Git).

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

**Comportamento sem configuração:** `src/lib/supabase.js` exporta `isSupabaseConfigured = false`, `supabase = null` e `getSupabaseClient()`, que lança um erro descritivo apenas se chamado. A UI continua funcionando em modo demonstração, sem quebrar o build.

---

## 6. UI e identidade visual

- **Paleta:** fundo neutro claro (`cream #F8F6F1`), superfícies brancas (`ivory #FCFBF8`), textos verde-escuros (`ink #1B2B26`), destaque verde-esmeralda (`emerald-deep #0F4C42` / `emerald-mid #1E6F5C`) e dourado suave (`gold #C1A165`).
- **Tipografia:** títulos em Cormorant Garamond (serifada, elegante) e corpo em Inter.
- **Componentes:** navegação fixa com menu mobile, hero com prévia de agendamento, catálogo de serviços, passo a passo, apresentação da clínica, CTA e rodapé.
- **Responsividade:** layout de 1 coluna no mobile, 2–4 colunas a partir de `sm`/`lg`/`xl`.
- **Acessibilidade:** HTML semântico, `aria-label` em ícones e controles, foco visível, contraste adequado e menu com `aria-expanded`.
- **Estado atual:** dados de serviços, avaliações e contatos são **ilustrativos**. A integração real ainda não foi feita.
- **Componentes reutilizáveis nesta fase:** `Logo`, `Header`, `Hero`, `Services`, `HowItWorks`, `About`, `CallToAction`, `Footer`. Tokens de cor e tipografia centralizados em `src/index.css`.

---

## 7. Histórico inicial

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

## 8. Próximos passos

1. **Supabase:** criar o projeto, rodar migrations (`clinics`, `profiles`, `services`, `appointments`, `schedule_blocks`) e habilitar RLS.
2. **Constraint anti-overbooking:** `EXCLUDE USING gist` com `tstzrange(starts_at, ends_at + buffer)` por profissional.
3. **Autenticação:** magic link para clientes e login do dono com perfil.
4. **Fluxo de reserva:** conectar `pages/Booking.jsx` a uma função de disponibilidade que gere slots reais.
5. **Painel do dono:** agenda diária/semanal, CRUD de serviços e bloqueios.
6. **Testes:** regras de disponibilidade (unitários) e fluxo de reserva (integração).
7. **Deploy:** Vercel/Netlify com as variáveis configuradas no painel do provedor.
8. **Notificações:** e-mail transacional de confirmação e lembrete (pós-MVP).

---

## 9. Como rodar

```bash
npm install
cp .env.example .env.local   # opcional nesta fase de UI
npm run dev                  # http://localhost:5173
npm run build                # validação de produção
npm run lint
```

Requisitos: Node.js 20+ (recomendado 24) e npm.
