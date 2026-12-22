-- =============================================================================
-- Migration: fundação multi-tenant (clinics, clinic_id, constraints e RLS)
-- =============================================================================
-- Aplicar em banco existente do modelo single-clinic, na role postgres.
-- Idempotente e não destrutiva: não remove dados nem tabelas. A clínica
-- padrão (slug "lumiere") é criada e todos os registros existentes são
-- vinculados a ela. owner_id fica nulo nesta etapa; a conta owner/staff atual
-- continua operando a clínica padrão pelo fallback legado de can_manage_clinic.
-- =============================================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- -----------------------------------------------------------------------------
-- Tabela de clínicas
-- -----------------------------------------------------------------------------

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null default 'Lumière Estética',
  short_name text not null default 'Lumière',
  tagline text not null default 'Estética avançada',
  professional_name text not null default 'Marina Costa',
  professional_role text not null default 'Esteticista responsável',
  location text not null default 'no coração dos Jardins',
  address text not null default '',
  whatsapp text not null default '',
  phone text not null default '',
  instagram text not null default '',
  email text not null default '',
  logo_url text not null default '/images/logo.png',
  hero_image_url text not null default '/images/hero.jpg',
  about_image_url text not null default '/images/sobre.jpg',
  owner_id uuid
    references auth.users (id) on delete set null,
  status text not null default 'trial',
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clinics_status_valid
    check (status in ('trial', 'active', 'paused', 'cancelled'))
);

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
-- clinic_id nas tabelas existentes, backfill e obrigatoriedade
-- -----------------------------------------------------------------------------

alter table public.services
  add column if not exists clinic_id uuid;

alter table public.appointments
  add column if not exists clinic_id uuid;

alter table public.schedule_blocks
  add column if not exists clinic_id uuid;

update public.services
   set clinic_id = '00000000-0000-4000-8000-000000000001'
 where clinic_id is null;

update public.appointments
   set clinic_id = '00000000-0000-4000-8000-000000000001'
 where clinic_id is null;

update public.schedule_blocks
   set clinic_id = '00000000-0000-4000-8000-000000000001'
 where clinic_id is null;

alter table public.services
  alter column clinic_id set not null;

alter table public.appointments
  alter column clinic_id set not null;

alter table public.schedule_blocks
  alter column clinic_id set not null;

-- -----------------------------------------------------------------------------
-- Unicidade e FKs multi-tenant
-- -----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'services_clinic_id_id_key'
       and conrelid = 'public.services'::regclass
  ) then
    alter table public.services
      add constraint services_clinic_id_id_key unique (clinic_id, id);
  end if;

  if not exists (
    select 1
      from pg_constraint
     where conname = 'services_clinic_id_fkey'
       and conrelid = 'public.services'::regclass
  ) then
    alter table public.services
      add constraint services_clinic_id_fkey
      foreign key (clinic_id) references public.clinics (id)
      on delete restrict;
  end if;

  if not exists (
    select 1
      from pg_constraint
     where conname = 'appointments_clinic_id_fkey'
       and conrelid = 'public.appointments'::regclass
  ) then
    alter table public.appointments
      add constraint appointments_clinic_id_fkey
      foreign key (clinic_id) references public.clinics (id)
      on delete restrict;
  end if;

  if not exists (
    select 1
      from pg_constraint
     where conname = 'schedule_blocks_clinic_id_fkey'
       and conrelid = 'public.schedule_blocks'::regclass
  ) then
    alter table public.schedule_blocks
      add constraint schedule_blocks_clinic_id_fkey
      foreign key (clinic_id) references public.clinics (id)
      on delete restrict;
  end if;
end;
$$;

-- A FK antiga ligava appointments.service_id diretamente a services.id.
-- Trocamos pela FK composta (clinic_id, service_id), que garante que o serviço
-- pertence à mesma clínica do agendamento.
do $$
declare
  v_constraint name;
begin
  for v_constraint in
    select conname
      from pg_constraint
     where conrelid = 'public.appointments'::regclass
       and confrelid = 'public.services'::regclass
       and contype = 'f'
       and array_length(conkey, 1) = 1
  loop
    execute format(
      'alter table public.appointments drop constraint %I',
      v_constraint
    );
  end loop;

  if not exists (
    select 1
      from pg_constraint
     where conname = 'appointments_service_clinic_fkey'
       and conrelid = 'public.appointments'::regclass
  ) then
    alter table public.appointments
      add constraint appointments_service_clinic_fkey
      foreign key (clinic_id, service_id)
      references public.services (clinic_id, id)
      on update cascade on delete restrict;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Triggers e end_time / bloqueios, agora por clínica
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
-- Índices por clínica
-- -----------------------------------------------------------------------------

drop index if exists public.services_active_name_idx;
create index services_active_name_idx
  on public.services (clinic_id, name)
  where active = true;

create index if not exists services_clinic_id_name_idx
  on public.services (clinic_id, name);

drop index if exists public.appointments_date_status_idx;
create index appointments_date_status_idx
  on public.appointments (clinic_id, appointment_date, start_time)
  where status in ('pending', 'confirmed');

drop index if exists public.appointments_service_id_idx;
create index appointments_service_id_idx
  on public.appointments (clinic_id, service_id);

drop index if exists public.appointments_customer_phone_idx;
create index appointments_customer_phone_idx
  on public.appointments (clinic_id, customer_phone);

drop index if exists public.appointments_created_at_idx;
create index appointments_created_at_idx
  on public.appointments (clinic_id, created_at desc);

drop index if exists public.schedule_blocks_date_idx;
create index schedule_blocks_date_idx
  on public.schedule_blocks (clinic_id, block_date, start_time);

create index if not exists clinics_owner_id_idx
  on public.clinics (owner_id);

create index if not exists clinics_status_idx
  on public.clinics (status);

-- -----------------------------------------------------------------------------
-- View pública com clinic_id
-- -----------------------------------------------------------------------------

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
    and (
      exists (
        select 1
          from public.clinics c
         where c.id = target_clinic_id
           and c.owner_id = auth.uid()
      )
      or (
        public.is_clinic_staff()
        and exists (
          select 1
            from public.clinics c
           where c.id = target_clinic_id
             and c.id = '00000000-0000-4000-8000-000000000001'
             and c.owner_id is null
        )
        and not exists (
          select 1
            from public.clinics own
           where own.owner_id = auth.uid()
        )
      )
    );
$$;

revoke all on function public.can_manage_clinic(uuid) from public;
grant execute on function public.can_manage_clinic(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Privilégios e RLS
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

revoke all on table public.appointments from anon, authenticated;
grant insert on table public.appointments to anon;
grant select, insert, update, delete on table public.appointments to authenticated;

revoke all on table public.schedule_blocks from anon, authenticated;
grant select, insert, update, delete on table public.schedule_blocks to authenticated;

revoke all on table public.busy_slots from anon, authenticated;
grant select on table public.busy_slots to anon, authenticated;

-- clinics
drop policy if exists "clinics_public_read_active" on public.clinics;
create policy "clinics_public_read_active"
  on public.clinics
  for select
  to anon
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

-- services
drop policy if exists "services_public_read_active" on public.services;
create policy "services_public_read_active"
  on public.services
  for select
  to anon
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

-- appointments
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

-- schedule_blocks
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

commit;
