-- =============================================================================
-- Migration: cadastro self-service, onboarding e leitura pública autenticada
-- =============================================================================
-- Aplicar em banco existente, na role postgres.
-- Idempotente e não destrutiva. A criação de clínica/serviços acontece por uma
-- única RPC transacional; não há INSERT direto liberado na tabela clinics.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Trava de segurança da clínica padrão
-- -----------------------------------------------------------------------------
-- A migration remove o fallback legado de app_metadata.role. Se a clínica
-- padrão ainda não tiver dona vinculada, abortar antes de alterar qualquer
-- coisa evita deixá-la sem nenhuma conta capaz de gerenciá-la.

do $$
begin
  if exists (
    select 1
      from public.clinics c
     where c.slug = 'lumiere'
       and c.owner_id is null
  ) then
    raise exception 'A clínica padrão "lumiere" precisa ter owner_id vinculado antes de aplicar esta migration; nada foi alterado.' using errcode = 'P0001';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Leitura pública também para usuárias autenticadas
-- -----------------------------------------------------------------------------
-- A página pública de clínica ativa/trial deve abrir igualmente para visitante
-- anônimo e para dona logada de outra clínica, sem expor agenda nem PII.
-- As policies de gestão continuam restritas à própria clínica.

drop policy if exists "clinics_public_read_active" on public.clinics;
create policy "clinics_public_read_active"
  on public.clinics
  for select
  to anon, authenticated
  using (status in ('trial', 'active'));

drop policy if exists "services_public_read_active" on public.services;
create policy "services_public_read_active"
  on public.services
  for select
  to anon, authenticated
  using (
    active = true
    and exists (
      select 1
        from public.clinics c
       where c.id = services.clinic_id
         and c.status in ('trial', 'active')
    )
  );

-- -----------------------------------------------------------------------------
-- Autorização por propriedade
-- -----------------------------------------------------------------------------
-- Conta sem clínica não acessa a clínica padrão. O fallback legado de
-- app_metadata.role deixa de conceder acesso a dados.

create or replace function public.can_manage_clinic(target_clinic_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and exists (
      select 1
        from public.clinics c
       where c.id = target_clinic_id
         and c.owner_id = auth.uid()
    );
$$;

revoke all on function public.can_manage_clinic(uuid) from public;
grant execute on function public.can_manage_clinic(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Uma conta tem no máximo uma clínica nesta etapa
-- -----------------------------------------------------------------------------

drop index if exists public.clinics_owner_id_idx;

create unique index if not exists clinics_owner_id_unique_idx
  on public.clinics (owner_id)
  where owner_id is not null;

-- -----------------------------------------------------------------------------
-- Defaults neutros para novas clínicas
-- -----------------------------------------------------------------------------
-- Não altera o registro existente da clínica padrão; apenas impede que uma
-- clínica nova herde nome, marca, profissional, localização ou imagens dela.

alter table public.clinics alter column name drop default;
alter table public.clinics alter column short_name set default '';
alter table public.clinics alter column tagline set default '';
alter table public.clinics alter column professional_name set default '';
alter table public.clinics alter column professional_role set default '';
alter table public.clinics alter column location set default '';
alter table public.clinics alter column address set default '';
alter table public.clinics alter column whatsapp set default '';
alter table public.clinics alter column phone set default '';
alter table public.clinics alter column instagram set default '';
alter table public.clinics alter column email set default '';
alter table public.clinics alter column logo_url set default '';
alter table public.clinics alter column hero_image_url set default '';
alter table public.clinics alter column about_image_url set default '';

-- -----------------------------------------------------------------------------
-- Validação e disponibilidade de slug
-- -----------------------------------------------------------------------------

create or replace function public.clinic_slug_is_valid(p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_slug is not null
    and char_length(p_slug) between 3 and 40
    and p_slug ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$'
    and p_slug not in ('login', 'painel', 'cadastro', 'admin', 'api');
$$;

-- Consulta o banco sem revelar dados de outras clínicas; devolve apenas se o
-- endereço está livre e é válido.
create or replace function public.clinic_slug_available(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.clinic_slug_is_valid(p_slug)
    and not exists (
      select 1
        from public.clinics c
       where c.slug = p_slug
    );
$$;

-- -----------------------------------------------------------------------------
-- Clínica da conta autenticada
-- -----------------------------------------------------------------------------

create or replace function public.get_owner_clinic()
returns setof public.clinics
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
    from public.clinics c
   where public.can_manage_clinic(c.id)
   limit 1;
$$;

-- -----------------------------------------------------------------------------
-- Conclusão atômica do onboarding
-- -----------------------------------------------------------------------------
-- Cria a clínica em trial de 14 dias e os serviços escolhidos na mesma
-- transação. Uma repetição retorna a clínica existente sem duplicar dados.
-- A clínica nova NÃO herda os dados específicos da Lumière:
--   * short_name é derivado do nome do salão;
--   * professional_name recebe o nome da dona;
--   * tagline, localização, endereço, imagens e demais campos não coletados
--     ficam vazios quando não informados;
--   * o WhatsApp é gravado com DDI 55 para o link wa.me funcionar.
-- -----------------------------------------------------------------------------

create or replace function public.complete_onboarding(
  p_owner_name text,
  p_salon_name text,
  p_slug text,
  p_whatsapp text,
  p_instagram text,
  p_location text,
  p_address text,
  p_logo_url text,
  p_services jsonb
)
returns public.clinics
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.clinics%rowtype;
  v_clinic public.clinics%rowtype;
  v_owner_name text;
  v_salon_name text := btrim(coalesce(p_salon_name, ''));
  v_short_name text;
  v_slug text := btrim(coalesce(p_slug, ''));
  v_whatsapp text := btrim(coalesce(p_whatsapp, ''));
  v_whatsapp_digits text;
  v_ddd integer;
  v_instagram text := btrim(coalesce(p_instagram, ''));
  v_location text := btrim(coalesce(p_location, ''));
  v_address text := btrim(coalesce(p_address, ''));
  v_logo text := btrim(coalesce(p_logo_url, ''));
  v_services jsonb := coalesce(p_services, '[]'::jsonb);
begin
  if v_uid is null then
    raise exception 'auth_required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('clinic-onboarding:' || v_uid::text, 0)
  );

  -- Retorno idempotente para quem já tem uma clínica.
  select c.* into v_existing
    from public.get_owner_clinic() c
   limit 1;
  if found then
    return v_existing;
  end if;

  v_owner_name := btrim(coalesce(p_owner_name, ''));
  if v_owner_name = '' then
    v_owner_name := btrim(
      coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name', '')
    );
  end if;

  if char_length(v_owner_name) < 2 or char_length(v_owner_name) > 120 then
    raise exception 'invalid_owner_name' using errcode = '22023';
  end if;

  if char_length(v_salon_name) < 2 or char_length(v_salon_name) > 120 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;

  if not public.clinic_slug_is_valid(v_slug) then
    raise exception 'invalid_slug' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.clinics c where c.slug = v_slug
  ) then
    raise exception 'slug_taken' using errcode = '23505';
  end if;

  v_whatsapp_digits := regexp_replace(v_whatsapp, '\D', '', 'g');
  if char_length(v_whatsapp_digits) not in (10, 11) then
    raise exception 'invalid_whatsapp' using errcode = '22023';
  end if;

  v_ddd := substring(v_whatsapp_digits from 1 for 2)::integer;
  if v_ddd < 11 or v_ddd > 99 then
    raise exception 'invalid_whatsapp' using errcode = '22023';
  end if;

  if v_logo <> '' and v_logo !~* '^https://[^[:space:]]+$' then
    raise exception 'invalid_logo_url' using errcode = '22023';
  end if;

  if jsonb_typeof(v_services) <> 'array' then
    raise exception 'invalid_services' using errcode = '22023';
  end if;

  if jsonb_array_length(v_services) > 50 then
    raise exception 'invalid_services' using errcode = '22023';
  end if;

  if exists (
    select 1
      from jsonb_to_recordset(v_services)
        as s(name text, duration_minutes integer, price numeric)
     where s.name is null
        or char_length(btrim(s.name)) < 2
        or char_length(btrim(s.name)) > 120
        or s.duration_minutes is null
        or s.duration_minutes < 15
        or s.duration_minutes > 480
        or s.duration_minutes % 5 <> 0
        or s.price is null
        or s.price <= 0
  ) then
    raise exception 'invalid_services' using errcode = '22023';
  end if;

  v_short_name := btrim(
    regexp_replace(v_salon_name, '\s+Estética$', '', 'i')
  );
  if v_short_name = '' then
    v_short_name := v_salon_name;
  end if;

  insert into public.clinics (
    slug,
    name,
    short_name,
    tagline,
    professional_name,
    professional_role,
    location,
    address,
    whatsapp,
    phone,
    instagram,
    email,
    logo_url,
    hero_image_url,
    about_image_url,
    owner_id,
    status,
    trial_ends_at
  )
  values (
    v_slug,
    v_salon_name,
    v_short_name,
    '',
    v_owner_name,
    '',
    v_location,
    v_address,
    '55 ' || v_whatsapp,
    '',
    v_instagram,
    '',
    v_logo,
    '',
    '',
    v_uid,
    'trial',
    now() + interval '14 days'
  )
  returning * into v_clinic;

  insert into public.services (
    clinic_id,
    name,
    duration_minutes,
    price,
    active
  )
  select
    v_clinic.id,
    btrim(s.name),
    s.duration_minutes,
    s.price,
    true
  from jsonb_to_recordset(v_services)
    as s(name text, duration_minutes integer, price numeric);

  return v_clinic;
exception
  when unique_violation then
    raise exception 'slug_taken' using errcode = '23505';
end;
$$;

-- -----------------------------------------------------------------------------
-- Privilégios das funções
-- -----------------------------------------------------------------------------

revoke all on function public.clinic_slug_is_valid(text) from public;
revoke all on function public.clinic_slug_available(text) from public;
revoke all on function public.get_owner_clinic() from public;
revoke all on function public.complete_onboarding(
  text, text, text, text, text, text, text, text, jsonb
) from public;

grant execute on function public.clinic_slug_available(text) to authenticated;
grant execute on function public.get_owner_clinic() to authenticated;
grant execute on function public.complete_onboarding(
  text, text, text, text, text, text, text, text, jsonb
) to authenticated;

commit;
