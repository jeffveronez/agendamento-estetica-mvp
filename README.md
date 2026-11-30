# Lumière Estética — MVP de agendamento online

Base inicial de um mini app SaaS de agendamento para clínica de estética, com landing page responsiva em React + Vite + Tailwind CSS e preparação para integração com Supabase.

## Stack

- React 19 + Vite 8
- Tailwind CSS 4
- lucide-react
- @supabase/supabase-js

## Como rodar

```bash
npm install
cp .env.example .env.local   # opcional nesta fase de UI
npm run dev
```

Build e lint:

```bash
npm run build
npm run lint
```

## Variáveis de ambiente

Apenas os nomes são versionados, em `.env.example`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Preencha os valores em `.env.local` (ignorado pelo Git). Sem as variáveis, o app funciona em **modo demonstração**, com `supabase = null` e sem quebrar o build.

> Nunca exponha a chave `service_role` no frontend.

## Estrutura

```text
src/
├── components/   # Header, Hero, Services, HowItWorks, About, CTA, Footer
├── pages/        # Home
└── lib/          # cliente Supabase com fallback seguro
```

## Documentação

O escopo, as regras de negócio (serviços, bloqueio de horários, fluxo do cliente e painel do dono), a paleta e o histórico do projeto estão em [PROJECT.md](./PROJECT.md).
