# Lumière Estética — MVP de agendamento online

Base de um mini app SaaS de agendamento para clínica de estética, com landing page responsiva em React + Vite + Tailwind CSS e uma camada de dados inicial pronta para Supabase.

## Stack

- React 19 + Vite 8
- Tailwind CSS 4
- lucide-react
- @supabase/supabase-js
- Supabase (PostgreSQL + RLS) — schema inicial em `supabase/schema.sql`

## Como rodar

```bash
npm install
cp .env.example .env.local   # opcional: sem as variáveis, roda em modo demonstração
npm run dev
```

Build e lint:

```bash
npm run build
npm run lint
```

## Banco de dados

1. Crie um projeto no Supabase.
2. Execute `supabase/schema.sql` no SQL Editor.
3. Cadastre os serviços iniciais.
4. Para o dono, defina `app_metadata.role = 'owner'` (via Admin API/service role). `user_metadata` não concede acesso de staff.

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

Todas retornam `{ data, error }` e não lançam exceção. Sem Supabase configurado, a lib usa estado em memória (próximo dia útil, 10:00 confirmado e 11:30 cancelado); `resetMockAppointments()` restaura o seed.

## Variáveis de ambiente

Apenas os nomes são versionados, em `.env.example`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Preencha os valores em `.env.local` (ignorado pelo Git). Sem as variáveis, o app funciona em **modo demonstração**, com `supabase = null` e sem quebrar o build.

> Nunca exponha a chave `service_role` no frontend.

## Estrutura

```text
supabase/
└── schema.sql    # tabelas, índices, trigger, view e RLS
src/
├── components/   # Header, Hero, Services, HowItWorks, About, CTA, Footer
├── pages/        # Home
└── lib/          # appointments.js + cliente Supabase com fallback seguro
```

## Documentação

O escopo, o modelo de dados, as regras de disponibilidade, a matriz de RLS e o histórico estão em [PROJECT.md](./PROJECT.md).
