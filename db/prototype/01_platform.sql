-- Esquema de control (tuyo). NO debe estar en la lista de "Exposed schemas" de la API de Supabase.
create schema if not exists platform;
revoke all on schema platform from public;
grant usage on schema platform to anon, authenticated, service_role;

create table platform.clients (
  id         int generated always as identity (start with 101) primary key,
  code       text generated always as ('c' || id::text) stored not null unique,  -- nombre del esquema: c101, c102…
  name       text not null,
  status     text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  site_url   text,
  notes      text not null default '',
  created_at timestamptz not null default now()
);
create table platform.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
create table platform.client_members (
  user_id   uuid not null references auth.users (id) on delete cascade,
  client_id int  not null references platform.clients (id) on delete cascade,
  primary key (user_id, client_id)
);
create table platform.migrations_applied (
  client_id  int  not null references platform.clients (id) on delete cascade,
  version    text not null,
  applied_at timestamptz not null default now(),
  primary key (client_id, version)
);
create table platform.audit_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  actor     uuid,
  action    text not null,
  client_id int,
  detail    jsonb not null default '{}'
);

-- Las tablas de platform solo las toca el servidor (service_role). anon/authenticated no tienen permisos.
grant all on all tables in schema platform to service_role;

-- Funciones que usan las políticas RLS de cada cliente. SECURITY DEFINER: leen platform aunque el
-- usuario no tenga permisos sobre sus tablas. search_path vacío para evitar suplantación de objetos.
create or replace function platform.is_active(p_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from platform.clients c where c.code = p_code and c.status = 'active')
$$;
create or replace function platform.is_member(p_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from platform.client_members m
    join platform.clients c on c.id = m.client_id
    where m.user_id = auth.uid() and c.code = p_code and c.status = 'active')
$$;
revoke all on function platform.is_active(text), platform.is_member(text) from public;
grant execute on function platform.is_active(text), platform.is_member(text) to anon, authenticated, service_role;
