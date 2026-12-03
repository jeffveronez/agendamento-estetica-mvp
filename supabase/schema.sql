-- =============================================================================
-- Lumière Estética — schema inicial (MVP)
-- =============================================================================
-- Como aplicar:
--   1. Abra o SQL Editor do projeto Supabase (role postgres).
--   2. Execute este arquivo inteiro.
--   3. Cadastre os serviços iniciais pelo painel/SQL (não há seed neste arquivo).
--
-- Convenções:
--   * appointment_date/block_date e start_time/end_time representam o horário
--     local da clínica (America/Sao_Paulo); created_at é timestamptz.
--   * Preços usam numeric(10,2), nunca ponto flutuante.
--   * As tabelas appointments e schedule_blocks NÃO são legíveis por anon.
--     A disponibilidade pública é exposta apenas pela view busy_slots
--     (data + horários, sem PII nem motivo do bloqueio).
-- =============================================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- -----------------------------------------------------------------------------
-- Tabelas
-- -----------------------------------------------------------------------------

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_minutes integer not null,
  price numeric(10, 2) not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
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
  service_id uuid not null
    references public.services (id) on update cascade on delete restrict,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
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
  constraint schedule_blocks_time_order
    check (end_time > start_time),
  constraint schedule_blocks_reason_length
    check (reason is null or char_length(reason) <= 200)
);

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
  v_start_minutes integer;
begin
  select s.duration_minutes
    into v_duration
    from public.services s
   where s.id = new.service_id;

  if v_duration is null then
    raise exception 'Serviço não encontrado.'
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
before insert or update of service_id, start_time, end_time
on public.appointments
for each row
execute function public.set_appointment_end_time();

-- -----------------------------------------------------------------------------
-- Garantia final contra double booking: intervalos [start, end) não podem
-- se sobrepor para agendamentos pending/confirmed. Cancelados liberam o slot.
-- -----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'appointments_no_overlap'
       and conrelid = 'public.appointments'::regclass
  ) then
    alter table public.appointments
      add constraint appointments_no_overlap
      exclude using gist (
        appointment_date with =,
        (tsrange(
          appointment_date + start_time,
          appointment_date + end_time,
          '[)'
        )) with &&
      )
      where (status in ('pending', 'confirmed'));
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Bloqueios vs. agendamentos e vice-versa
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
  -- Serializa, por data, a criação de reservas e bloqueios concorrentes.
  perform pg_advisory_xact_lock(
    hashtextextended(new.appointment_date::text, 0)
  );

  if new.status in ('pending', 'confirmed') and exists (
    select 1
      from public.schedule_blocks b
     where b.block_date = new.appointment_date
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
before insert or update of appointment_date, start_time, end_time, status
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
    hashtextextended(new.block_date::text, 0)
  );

  if exists (
    select 1
      from public.appointments a
     where a.appointment_date = new.block_date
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
before insert or update of block_date, start_time, end_time
on public.schedule_blocks
for each row
execute function public.prevent_block_on_appointment();

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'schedule_blocks_no_overlap'
       and conrelid = 'public.schedule_blocks'::regclass
  ) then
    alter table public.schedule_blocks
      add constraint schedule_blocks_no_overlap
      exclude using gist (
        block_date with =,
        (tsrange(
          block_date + start_time,
          block_date + end_time,
          '[)'
        )) with &&
      );
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Índices úteis
-- -----------------------------------------------------------------------------

create index if not exists services_active_name_idx
  on public.services (name)
  where active = true;

create index if not exists appointments_date_status_idx
  on public.appointments (appointment_date, start_time)
  where status in ('pending', 'confirmed');

create index if not exists appointments_service_id_idx
  on public.appointments (service_id);

create index if not exists appointments_customer_phone_idx
  on public.appointments (customer_phone);

create index if not exists appointments_created_at_idx
  on public.appointments (created_at desc);

create index if not exists schedule_blocks_date_idx
  on public.schedule_blocks (block_date, start_time);

-- -----------------------------------------------------------------------------
-- Disponibilidade pública sem PII
-- -----------------------------------------------------------------------------
-- A view é intencionalmente security definer: só projeta data e horários e
-- ignora a RLS da tabela base, que permanece sem SELECT para anon. Não inclua
-- customer_name, customer_phone, notes, service_id ou id nesta projeção.

create or replace view public.busy_slots
with (security_invoker = false, security_barrier = true)
as
select
  appointment_date,
  start_time,
  end_time
from public.appointments
where status in ('pending', 'confirmed')
union all
select
  block_date as appointment_date,
  start_time,
  end_time
from public.schedule_blocks;

comment on view public.busy_slots is
  'Horários ocupados por agendamentos ativos ou bloqueios, sem dados pessoais nem motivo.';

-- -----------------------------------------------------------------------------
-- Helper de staff: role definida em auth.users.raw_app_meta_data
-- (app_metadata.role), que não pode ser alterada pelo próprio usuário.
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

-- -----------------------------------------------------------------------------
-- Privilégios de tabela (a RLS restringe as linhas; grants restringem verbos)
-- -----------------------------------------------------------------------------

alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.schedule_blocks enable row level security;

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
-- Políticas RLS — services
-- -----------------------------------------------------------------------------

drop policy if exists "services_public_read_active" on public.services;
create policy "services_public_read_active"
  on public.services
  for select
  to anon, authenticated
  using (active = true);

drop policy if exists "services_staff_read_all" on public.services;
create policy "services_staff_read_all"
  on public.services
  for select
  to authenticated
  using (public.is_clinic_staff());

drop policy if exists "services_staff_insert" on public.services;
create policy "services_staff_insert"
  on public.services
  for insert
  to authenticated
  with check (public.is_clinic_staff());

drop policy if exists "services_staff_update" on public.services;
create policy "services_staff_update"
  on public.services
  for update
  to authenticated
  using (public.is_clinic_staff())
  with check (public.is_clinic_staff());

drop policy if exists "services_staff_delete" on public.services;
create policy "services_staff_delete"
  on public.services
  for delete
  to authenticated
  using (public.is_clinic_staff());

-- -----------------------------------------------------------------------------
-- Políticas RLS — appointments
-- -----------------------------------------------------------------------------

drop policy if exists "appointments_public_insert_pending" on public.appointments;
create policy "appointments_public_insert_pending"
  on public.appointments
  for insert
  to anon, authenticated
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
        from public.services s
       where s.id = appointments.service_id
         and s.active = true
    )
  );

drop policy if exists "appointments_staff_read" on public.appointments;
create policy "appointments_staff_read"
  on public.appointments
  for select
  to authenticated
  using (public.is_clinic_staff());

drop policy if exists "appointments_staff_insert" on public.appointments;
create policy "appointments_staff_insert"
  on public.appointments
  for insert
  to authenticated
  with check (public.is_clinic_staff());

drop policy if exists "appointments_staff_update" on public.appointments;
create policy "appointments_staff_update"
  on public.appointments
  for update
  to authenticated
  using (public.is_clinic_staff())
  with check (public.is_clinic_staff());

drop policy if exists "appointments_staff_delete" on public.appointments;
create policy "appointments_staff_delete"
  on public.appointments
  for delete
  to authenticated
  using (public.is_clinic_staff());


-- -----------------------------------------------------------------------------
-- Políticas RLS — schedule_blocks
-- -----------------------------------------------------------------------------

drop policy if exists "schedule_blocks_staff_read" on public.schedule_blocks;
create policy "schedule_blocks_staff_read"
  on public.schedule_blocks
  for select
  to authenticated
  using (public.is_clinic_staff());

drop policy if exists "schedule_blocks_staff_insert" on public.schedule_blocks;
create policy "schedule_blocks_staff_insert"
  on public.schedule_blocks
  for insert
  to authenticated
  with check (public.is_clinic_staff());

drop policy if exists "schedule_blocks_staff_update" on public.schedule_blocks;
create policy "schedule_blocks_staff_update"
  on public.schedule_blocks
  for update
  to authenticated
  using (public.is_clinic_staff())
  with check (public.is_clinic_staff());

drop policy if exists "schedule_blocks_staff_delete" on public.schedule_blocks;
create policy "schedule_blocks_staff_delete"
  on public.schedule_blocks
  for delete
  to authenticated
  using (public.is_clinic_staff());

commit;
