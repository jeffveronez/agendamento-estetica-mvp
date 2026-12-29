-- =============================================================================
-- Migration: Storage para logos das clínicas
-- =============================================================================
-- Aplicar na role postgres, depois da migration de onboarding.
-- Idempotente. Cria/ajusta o bucket público de leitura e restringe escrita,
-- atualização, remoção e listagem à pasta da própria clínica.
-- =============================================================================

begin;

-- Bucket público para leitura direta da imagem pela página pública.
-- A listagem continuará bloqueada para anon porque não há policy de SELECT
-- em storage.objects para esse papel.
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'clinic-logos',
  'clinic-logos',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Somente a dona autenticada pode listar/ler objetos da própria pasta.
drop policy if exists "clinic_logos_owner_select" on storage.objects;
create policy "clinic_logos_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'clinic-logos'
    and exists (
      select 1
        from public.clinics c
       where c.id::text = (storage.foldername(storage.objects.name))[1]
         and c.owner_id = auth.uid()
    )
  );

-- Escrita apenas na pasta da própria clínica.
drop policy if exists "clinic_logos_owner_insert" on storage.objects;
create policy "clinic_logos_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'clinic-logos'
    and exists (
      select 1
        from public.clinics c
       where c.id::text = (storage.foldername(storage.objects.name))[1]
         and c.owner_id = auth.uid()
    )
  );

-- Atualização (inclusive upsert) restrita à própria pasta, sem permitir
-- mover o objeto para a pasta de outra clínica.
drop policy if exists "clinic_logos_owner_update" on storage.objects;
create policy "clinic_logos_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'clinic-logos'
    and exists (
      select 1
        from public.clinics c
       where c.id::text = (storage.foldername(storage.objects.name))[1]
         and c.owner_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'clinic-logos'
    and exists (
      select 1
        from public.clinics c
       where c.id::text = (storage.foldername(storage.objects.name))[1]
         and c.owner_id = auth.uid()
    )
  );

-- Remoção restrita à própria pasta.
drop policy if exists "clinic_logos_owner_delete" on storage.objects;
create policy "clinic_logos_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'clinic-logos'
    and exists (
      select 1
        from public.clinics c
       where c.id::text = (storage.foldername(storage.objects.name))[1]
         and c.owner_id = auth.uid()
    )
  );

commit;
