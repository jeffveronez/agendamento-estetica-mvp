-- =============================================================================
-- Lumière Estética — schema multi-tenant (MVP)
-- =============================================================================
-- Como aplicar em um projeto vazio:
--   1. Abra o SQL Editor do projeto Supabase (role postgres).
--   2. Execute este arquivo inteiro.
--   3. Cadastre os serviços iniciais pelo painel/SQL (não há seed de serviços).
--
-- Para um banco já existente no modelo single-clinic, aplique a migration
-- versionada em supabase/migrations/20261222230500_multi_tenant_clinics.sql.
--
-- Convenções:
--   * appointment_date/block_date e start_time/end_time representam o horário
--     local da clínica (America/Sao_Paulo); created_at é timestamptz.
--   * Preços usam numeric(10,2), nunca ponto flutuante.
--   * A clínica padrão é a de slug "lumiere". A página pública opera pela
--     clínica definida na rota (#/ ou #/s/<slug>).
--   * As tabelas appointments e schedule_blocks NÃO são legíveis por anon.
--     A disponibilidade pública é exposta apenas pela view busy_slots
--     (clinic_id + data + horários, sem PII nem motivo do bloqueio).
-- =============================================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- -----------------------------------------------------------------------------
-- Tabelas
-- -----------------------------------------------------------------------------

-- O cadastro self-service informa explicitamente os dados do próprio salão.
-- Os defaults de apresentação ficam neutros para não herdar a marca padrão.
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_name text not null default '',
  tagline text not null default '',
  professional_name text not null default '',
  professional_role text not null default '',
  location text not null default '',
  address text not null default '',
  whatsapp text not null default '',
  phone text not null default '',
  instagram text not null default '',
  email text not null default '',
  logo_url text not null default '',
  hero_image_url text not null default '',
  about_image_url text not null default '',
  owner_id uuid
    references auth.users (id) on delete set null,
  status text not null default 'trial',
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clinics_status_valid
    check (status in ('trial', 'active', 'paused', 'cancelled'))
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_minutes integer not null,
  price numeric(10, 2) not null,
  active boolean not null default true,
  image_key text,
  created_at timestamptz not null default now(),
  clinic_id uuid not null
    references public.clinics (id) on delete restrict,
  constraint services_clinic_id_id_key
    unique (clinic_id, id),
  constraint services_name_length
    check (char_length(btrim(name)) between 2 and 120),
  constraint services_duration_range
    check (duration_minutes between 15 and 480),
  constraint services_duration_step
    check (duration_minutes % 5 = 0),
  constraint services_price_nonnegative
    check (price >= 0)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  clinic_id uuid not null
    references public.clinics (id) on delete restrict,
  constraint appointments_service_clinic_fkey
    foreign key (clinic_id, service_id)
    references public.services (clinic_id, id)
    on update cascade on delete restrict,
  constraint appointments_status_valid
    check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  constraint appointments_time_order
    check (end_time > start_time),
  constraint appointments_customer_name_length
    check (char_length(btrim(customer_name)) between 2 and 120),
  constraint appointments_customer_phone_length
    check (char_length(btrim(customer_phone)) between 8 and 30),
  constraint appointments_notes_length
    check (notes is null or char_length(notes) <= 1000)
);

create table if not exists public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  block_date date not null,
  start_time time not null,
  end_time time not null,
  reason text,
  created_at timestamptz not null default now(),
  clinic_id uuid not null
    references public.clinics (id) on delete restrict,
  constraint schedule_blocks_time_order
    check (end_time > start_time),
  constraint schedule_blocks_reason_length
    check (reason is null or char_length(reason) <= 200)
);

-- Clínica padrão da etapa single-tenant. O UUID é fixo para ser o mesmo
-- referenciado por CURRENT_CLINIC.id na camada de dados.
-- owner_id fica nulo de propósito neste seed: instalações novas precisam
-- vincular a dona a esta clínica antes de aplicar a migration de onboarding,
-- que remove o fallback legado de acesso. Não grave UUID de produção aqui.
insert into public.clinics (
  id,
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
  '00000000-0000-4000-8000-000000000001',
  'lumiere',
  'Lumière Estética',
  'Lumière',
  'Estética avançada',
  'Marina Costa',
  'Esteticista responsável',
  'no coração dos Jardins',
  '',
  '',
  '',
  '',
  '',
  '/images/logo.png',
  '/images/hero.jpg',
  '/images/sobre.jpg',
  null,
  'active',
  null
)
on conflict do nothing;

do $$
begin
  if not exists (
    select 1
      from public.clinics
     where id = '00000000-0000-4000-8000-000000000001'
  ) then
    raise exception 'A clínica padrão (id 00000000-0000-4000-8000-000000000001) não pôde ser criada: o slug "lumiere" já pertence a outra clínica.';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- updated_at da clínica
-- -----------------------------------------------------------------------------

create or replace function public.set_clinic_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists clinics_set_updated_at on public.clinics;

create trigger clinics_set_updated_at
before update on public.clinics
for each row
execute function public.set_clinic_updated_at();

-- -----------------------------------------------------------------------------
-- end_time é derivado da duração do serviço (ignora valores adulterados)
-- -----------------------------------------------------------------------------

create or replace function public.set_appointment_end_time()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_duration integer;
  v_service_clinic_id uuid;
  v_start_minutes integer;
begin
  select s.duration_minutes, s.clinic_id
    into v_duration, v_service_clinic_id
    from public.services s
   where s.id = new.service_id;

  if v_duration is null then
    raise exception 'Serviço não encontrado.'
      using errcode = '23503';
  end if;

  if v_service_clinic_id is distinct from new.clinic_id then
    raise exception 'O serviço não pertence à clínica informada.'
      using errcode = '23503';
  end if;

  v_start_minutes := extract(hour from new.start_time)::integer * 60
                   + extract(minute from new.start_time)::integer;

  if v_start_minutes + v_duration >= 24 * 60 then
    raise exception 'O atendimento não pode terminar após a meia-noite.'
      using errcode = '22007';
  end if;

  new.end_time := new.start_time + make_interval(mins => v_duration);
  return new;
end;
$$;

drop trigger if exists appointments_set_end_time on public.appointments;

create trigger appointments_set_end_time
before insert or update of clinic_id, service_id, start_time, end_time
on public.appointments
for each row
execute function public.set_appointment_end_time();

-- -----------------------------------------------------------------------------
-- Garantia final contra double booking: intervalos [start, end) não podem
-- se sobrepor para agendamentos pending/confirmed da mesma clínica. Salões
-- diferentes podem ter horários simultâneos. Cancelados liberam o slot.
-- -----------------------------------------------------------------------------

alter table public.appointments
  drop constraint if exists appointments_no_overlap;

alter table public.appointments
  add constraint appointments_no_overlap
  exclude using gist (
    clinic_id with =,
    appointment_date with =,
    (tsrange(
      appointment_date + start_time,
      appointment_date + end_time,
      '[)'
    )) with &&
  )
  where (status in ('pending', 'confirmed'));

-- -----------------------------------------------------------------------------
-- Bloqueios vs. agendamentos e vice-versa, sempre dentro da mesma clínica
-- -----------------------------------------------------------------------------
-- Os triggers são SECURITY DEFINER para que o anon que insere um agendamento
-- consiga consultar schedule_blocks (que não tem SELECT público) e para que o
-- staff consiga validar appointments. O trigger de bloqueio de agendamento é
-- executado depois de appointments_set_end_time (ordem alfabética dos triggers
-- BEFORE), portanto enxerga o end_time já calculado pela duração do serviço.

create or replace function public.prevent_appointment_on_block()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Serializa, por clínica e data, a criação de reservas e bloqueios concorrentes.
  perform pg_advisory_xact_lock(
    hashtextextended(new.clinic_id::text || ':' || new.appointment_date::text, 0)
  );

  if new.status in ('pending', 'confirmed') and exists (
    select 1
      from public.schedule_blocks b
     where b.clinic_id = new.clinic_id
       and b.block_date = new.appointment_date
       and new.start_time < b.end_time
       and b.start_time < new.end_time
  ) then
    raise exception 'O horário selecionado está bloqueado pela clínica.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists appointments_validate_schedule_block on public.appointments;

create trigger appointments_validate_schedule_block
before insert or update of clinic_id, appointment_date, start_time, end_time, status
on public.appointments
for each row
execute function public.prevent_appointment_on_block();

create or replace function public.prevent_block_on_appointment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Mesmo lock da trigger de agendamentos: evita corrida entre as duas tabelas.
  perform pg_advisory_xact_lock(
    hashtextextended(new.clinic_id::text || ':' || new.block_date::text, 0)
  );

  if exists (
    select 1
      from public.appointments a
     where a.clinic_id = new.clinic_id
       and a.appointment_date = new.block_date
       and a.status in ('pending', 'confirmed')
       and new.start_time < a.end_time
       and a.start_time < new.end_time
  ) then
    raise exception 'Já existe um agendamento neste intervalo.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists schedule_blocks_validate_appointments on public.schedule_blocks;

create trigger schedule_blocks_validate_appointments
before insert or update of clinic_id, block_date, start_time, end_time
on public.schedule_blocks
for each row
execute function public.prevent_block_on_appointment();

alter table public.schedule_blocks
  drop constraint if exists schedule_blocks_no_overlap;

alter table public.schedule_blocks
  add constraint schedule_blocks_no_overlap
  exclude using gist (
    clinic_id with =,
    block_date with =,
    (tsrange(
      block_date + start_time,
      block_date + end_time,
      '[)'
    )) with &&
  );

-- -----------------------------------------------------------------------------
-- Índices úteis
-- -----------------------------------------------------------------------------

create index if not exists services_active_name_idx
  on public.services (clinic_id, name)
  where active = true;

create index if not exists services_clinic_id_name_idx
  on public.services (clinic_id, name);

create index if not exists appointments_date_status_idx
  on public.appointments (clinic_id, appointment_date, start_time)
  where status in ('pending', 'confirmed');

create index if not exists appointments_service_id_idx
  on public.appointments (clinic_id, service_id);

create index if not exists appointments_customer_phone_idx
  on public.appointments (clinic_id, customer_phone);

create index if not exists appointments_created_at_idx
  on public.appointments (clinic_id, created_at desc);

create index if not exists schedule_blocks_date_idx
  on public.schedule_blocks (clinic_id, block_date, start_time);

drop index if exists public.clinics_owner_id_idx;

create unique index if not exists clinics_owner_id_unique_idx
  on public.clinics (owner_id)
  where owner_id is not null;

create index if not exists clinics_status_idx
  on public.clinics (status);

-- -----------------------------------------------------------------------------
-- Disponibilidade pública sem PII
-- -----------------------------------------------------------------------------
-- A view é intencionalmente security definer: só projeta clinic_id + data e
-- horários e ignora a RLS da tabela base, que permanece sem SELECT para anon.
-- Não inclua customer_name, customer_phone, notes, service_id ou id nesta
-- projeção.

create or replace view public.busy_slots
with (security_invoker = false, security_barrier = true)
as
select
  appointment_date,
  start_time,
  end_time,
  clinic_id
from public.appointments
where status in ('pending', 'confirmed')
union all
select
  block_date as appointment_date,
  start_time,
  end_time,
  clinic_id
from public.schedule_blocks;

comment on view public.busy_slots is
  'Horários ocupados por clínica, sem dados pessoais nem motivo do bloqueio.';

-- -----------------------------------------------------------------------------
-- Helpers de acesso
-- -----------------------------------------------------------------------------
-- A autorização de dados é exclusivamente por propriedade:
-- owner_id = auth.uid(). O papel legado de app_metadata.role não concede mais
-- acesso a dados nem fallback para a clínica padrão. is_clinic_staff() fica
-- apenas como referência de compatibilidade de papel para leituras futuras.
-- -----------------------------------------------------------------------------

create or replace function public.is_clinic_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') in ('owner', 'staff'),
    false
  );
$$;

revoke all on function public.is_clinic_staff() from public;
grant execute on function public.is_clinic_staff() to authenticated;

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
-- Onboarding self-service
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

-- Clínica gerida pela conta autenticada (somente por propriedade).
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

-- Cria a clínica em trial de 14 dias e os serviços escolhidos na mesma
-- transação. Uma repetição retorna a clínica existente sem duplicar dados.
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

-- -----------------------------------------------------------------------------
-- Privilégios de tabela (a RLS restringe as linhas; grants restringem verbos)
-- -----------------------------------------------------------------------------

alter table public.clinics enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.schedule_blocks enable row level security;

revoke all on table public.clinics from anon, authenticated;
grant select on table public.clinics to anon, authenticated;
grant update on table public.clinics to authenticated;

revoke all on table public.services from anon, authenticated;
grant select on table public.services to anon, authenticated;
grant insert, update, delete on table public.services to authenticated;

-- anon pode solicitar uma reserva pending, mas nunca ler/alterar agendamentos.
revoke all on table public.appointments from anon, authenticated;
grant insert on table public.appointments to anon;
grant select, insert, update, delete on table public.appointments to authenticated;

-- Bloqueios são exclusivos do staff; anon nunca lê motivo/data de bloqueio direto.
revoke all on table public.schedule_blocks from anon, authenticated;
grant select, insert, update, delete on table public.schedule_blocks to authenticated;

revoke all on table public.busy_slots from anon, authenticated;
grant select on table public.busy_slots to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Políticas RLS — clinics
-- -----------------------------------------------------------------------------
-- Leitura pública de clínicas ativas/trial vale para visitante anônimo e para
-- usuária autenticada, inclusive de outra clínica (visualização como visitante).
-- A gestão continua restrita à própria dona por public.can_manage_clinic(id).

drop policy if exists "clinics_public_read_active" on public.clinics;
create policy "clinics_public_read_active"
  on public.clinics
  for select
  to anon, authenticated
  using (status in ('trial', 'active'));

drop policy if exists "clinics_clinic_read" on public.clinics;
create policy "clinics_clinic_read"
  on public.clinics
  for select
  to authenticated
  using (public.can_manage_clinic(id));

drop policy if exists "clinics_clinic_update" on public.clinics;
create policy "clinics_clinic_update"
  on public.clinics
  for update
  to authenticated
  using (public.can_manage_clinic(id))
  with check (public.can_manage_clinic(id));

-- -----------------------------------------------------------------------------
-- Políticas RLS — services
-- -----------------------------------------------------------------------------
-- Visitante anônimo e usuária autenticada leem os serviços ativos de clínicas
-- ativas/trial. A gestão lê o catálogo inteiro (inclusive inativos) apenas da
-- própria clínica.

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

drop policy if exists "services_staff_read_all" on public.services;
drop policy if exists "services_staff_insert" on public.services;
drop policy if exists "services_staff_update" on public.services;
drop policy if exists "services_staff_delete" on public.services;
drop policy if exists "services_clinic_read_all" on public.services;
drop policy if exists "services_clinic_insert" on public.services;
drop policy if exists "services_clinic_update" on public.services;
drop policy if exists "services_clinic_delete" on public.services;

create policy "services_clinic_read_all"
  on public.services
  for select
  to authenticated
  using (public.can_manage_clinic(clinic_id));

create policy "services_clinic_insert"
  on public.services
  for insert
  to authenticated
  with check (public.can_manage_clinic(clinic_id));

create policy "services_clinic_update"
  on public.services
  for update
  to authenticated
  using (public.can_manage_clinic(clinic_id))
  with check (public.can_manage_clinic(clinic_id));

create policy "services_clinic_delete"
  on public.services
  for delete
  to authenticated
  using (public.can_manage_clinic(clinic_id));

-- -----------------------------------------------------------------------------
-- Políticas RLS — appointments
-- -----------------------------------------------------------------------------
-- A reserva pública é exclusiva do anon e continua limitada a status pending,
-- janela/antecedência/horário atuais, serviço ativo da mesma clínica e clínica
-- existente com status trial/active. O painel autenticado só gerencia a própria
-- clínica.

drop policy if exists "appointments_public_insert_pending" on public.appointments;
create policy "appointments_public_insert_pending"
  on public.appointments
  for insert
  to anon
  with check (
    status = 'pending'
    and appointment_date <=
        ((now() at time zone 'America/Sao_Paulo')::date + 60)
    and appointment_date >= (now() at time zone 'America/Sao_Paulo')::date
    and (appointment_date + start_time) >=
        ((now() at time zone 'America/Sao_Paulo') + interval '4 hours')
    and (
      (
        extract(isodow from appointment_date) between 1 and 5
        and start_time >= time '09:00'
        and end_time <= time '19:00'
      )
      or (
        extract(isodow from appointment_date) = 6
        and start_time >= time '09:00'
        and end_time <= time '14:00'
      )
    )
    and exists (
      select 1
        from public.clinics c
       where c.id = appointments.clinic_id
         and c.status in ('trial', 'active')
    )
    and exists (
      select 1
        from public.services s
       where s.id = appointments.service_id
         and s.clinic_id = appointments.clinic_id
         and s.active = true
    )
  );

drop policy if exists "appointments_staff_read" on public.appointments;
drop policy if exists "appointments_staff_insert" on public.appointments;
drop policy if exists "appointments_staff_update" on public.appointments;
drop policy if exists "appointments_staff_delete" on public.appointments;
drop policy if exists "appointments_clinic_read" on public.appointments;
drop policy if exists "appointments_clinic_insert" on public.appointments;
drop policy if exists "appointments_clinic_update" on public.appointments;
drop policy if exists "appointments_clinic_delete" on public.appointments;

create policy "appointments_clinic_read"
  on public.appointments
  for select
  to authenticated
  using (public.can_manage_clinic(clinic_id));

create policy "appointments_clinic_insert"
  on public.appointments
  for insert
  to authenticated
  with check (public.can_manage_clinic(clinic_id));

create policy "appointments_clinic_update"
  on public.appointments
  for update
  to authenticated
  using (public.can_manage_clinic(clinic_id))
  with check (public.can_manage_clinic(clinic_id));

create policy "appointments_clinic_delete"
  on public.appointments
  for delete
  to authenticated
  using (public.can_manage_clinic(clinic_id));

-- -----------------------------------------------------------------------------
-- Políticas RLS — schedule_blocks
-- -----------------------------------------------------------------------------

drop policy if exists "schedule_blocks_staff_read" on public.schedule_blocks;
drop policy if exists "schedule_blocks_staff_insert" on public.schedule_blocks;
drop policy if exists "schedule_blocks_staff_update" on public.schedule_blocks;
drop policy if exists "schedule_blocks_staff_delete" on public.schedule_blocks;
drop policy if exists "schedule_blocks_clinic_read" on public.schedule_blocks;
drop policy if exists "schedule_blocks_clinic_insert" on public.schedule_blocks;
drop policy if exists "schedule_blocks_clinic_update" on public.schedule_blocks;
drop policy if exists "schedule_blocks_clinic_delete" on public.schedule_blocks;

create policy "schedule_blocks_clinic_read"
  on public.schedule_blocks
  for select
  to authenticated
  using (public.can_manage_clinic(clinic_id));

create policy "schedule_blocks_clinic_insert"
  on public.schedule_blocks
  for insert
  to authenticated
  with check (public.can_manage_clinic(clinic_id));

create policy "schedule_blocks_clinic_update"
  on public.schedule_blocks
  for update
  to authenticated
  using (public.can_manage_clinic(clinic_id))
  with check (public.can_manage_clinic(clinic_id));


create policy "schedule_blocks_clinic_delete"
  on public.schedule_blocks
  for delete
  to authenticated
  using (public.can_manage_clinic(clinic_id));

-- -----------------------------------------------------------------------------
-- Storage — logos das clínicas
-- -----------------------------------------------------------------------------
-- Bucket público apenas para leitura direta da imagem. A listagem fica sem
-- policy para anon; escrita, atualização, remoção e listagem autenticada são
-- restritas à pasta <clinic_id>/ da própria dona.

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
