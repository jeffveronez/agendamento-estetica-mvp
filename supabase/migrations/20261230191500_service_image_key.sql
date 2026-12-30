-- =============================================================================
-- Migration: chave da imagem ilustrativa dos serviços
-- =============================================================================
-- Aplicar na role postgres. Idempotente.
--
-- Adiciona apenas uma coluna curta e opcional. Não há backfill: os serviços
-- existentes ficam com image_key nula e continuam sendo reconhecidos pelo
-- nome, sem mudança visual. A galeria de imagens vive em public/images/servicos
-- (site), nunca no Storage. Nenhuma policy nova é necessária: a coluna herda
-- os grants e as policies já existentes de public.services.
-- =============================================================================

begin;

alter table public.services
  add column if not exists image_key text;

comment on column public.services.image_key is
  'Chave curta da imagem ilustrativa escolhida (galeria fixa em public/images/servicos). Nula = imagem reconhecida pelo nome do serviço.';

commit;
