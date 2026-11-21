drop trigger if exists on_auth_user_created_admin on auth.users;
drop function if exists public.grant_first_admin();

-- Only one super admin may ever exist.
create unique index if not exists user_roles_single_super_admin on public.user_roles (role) where role = 'super_admin';

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "users read own profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'super_admin'));

create policy "super admin reads roles" on public.user_roles for select to authenticated
  using (public.has_role(auth.uid(), 'super_admin'));

create or replace function public.super_admin_exists()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where role = 'super_admin') $$;
grant execute on function public.super_admin_exists() to anon, authenticated;