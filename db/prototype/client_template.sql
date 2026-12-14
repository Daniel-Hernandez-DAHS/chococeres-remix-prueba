-- Plantilla de un cliente (versión 001). __SCHEMA__ se reemplaza por c101, c102…
create schema __SCHEMA__;
grant usage on schema __SCHEMA__ to anon, authenticated, service_role;

create table __SCHEMA__.site_settings (
  id int primary key default 1 check (id = 1),
  whatsapp_number text not null default '',
  slogan text not null default '',
  logo_url text,
  bank_accounts text not null default ''
);
create table __SCHEMA__.catalogs (
  slug text primary key, menu_label text not null,
  active boolean not null default true, sort_order int not null default 0
);
create table __SCHEMA__.toppings (
  id text primary key, name text not null, price int not null default 0, active boolean not null default true
);
create table __SCHEMA__.products (
  id text primary key, name text not null, price int not null default 0,
  active boolean not null default true, catalogs text[] not null default '{}',
  topping_ids text[] not null default '{}', sort_order int not null default 0
);
create table __SCHEMA__.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default '', phone text not null, delivery_date date not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'delivered')),
  items jsonb not null default '[]', total int not null default 0, created_at timestamptz not null default now()
);

alter table __SCHEMA__.site_settings enable row level security;
alter table __SCHEMA__.catalogs      enable row level security;
alter table __SCHEMA__.toppings      enable row level security;
alter table __SCHEMA__.products      enable row level security;
alter table __SCHEMA__.orders        enable row level security;

-- Público (visitantes de la tienda): solo lectura del catálogo, y solo si el cliente está activo.
create policy public_read on __SCHEMA__.site_settings for select to anon, authenticated
  using ((select platform.is_active('__SCHEMA__')));
create policy public_read on __SCHEMA__.catalogs for select to anon, authenticated
  using (active and (select platform.is_active('__SCHEMA__')));
create policy public_read on __SCHEMA__.toppings for select to anon, authenticated
  using (active and (select platform.is_active('__SCHEMA__')));
create policy public_read on __SCHEMA__.products for select to anon, authenticated
  using (active and (select platform.is_active('__SCHEMA__')));
-- orders: sin política pública. Los pedidos los guarda el servidor (service_role).

-- Personal del cliente: acceso total a SU esquema, y a ninguno más.
create policy staff_all on __SCHEMA__.site_settings for all to authenticated
  using ((select platform.is_member('__SCHEMA__'))) with check ((select platform.is_member('__SCHEMA__')));
create policy staff_all on __SCHEMA__.catalogs for all to authenticated
  using ((select platform.is_member('__SCHEMA__'))) with check ((select platform.is_member('__SCHEMA__')));
create policy staff_all on __SCHEMA__.toppings for all to authenticated
  using ((select platform.is_member('__SCHEMA__'))) with check ((select platform.is_member('__SCHEMA__')));
create policy staff_all on __SCHEMA__.products for all to authenticated
  using ((select platform.is_member('__SCHEMA__'))) with check ((select platform.is_member('__SCHEMA__')));
create policy staff_all on __SCHEMA__.orders for all to authenticated
  using ((select platform.is_member('__SCHEMA__'))) with check ((select platform.is_member('__SCHEMA__')));

-- Permisos de tabla. RLS decide qué filas; el visitante (anon) solo puede leer el catálogo.
grant select on __SCHEMA__.site_settings, __SCHEMA__.catalogs, __SCHEMA__.toppings, __SCHEMA__.products to anon;
grant select, insert, update, delete on all tables in schema __SCHEMA__ to authenticated;
grant all on all tables in schema __SCHEMA__ to service_role;
alter default privileges in schema __SCHEMA__ grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema __SCHEMA__ grant all on tables to service_role;

insert into __SCHEMA__.site_settings (id) values (1);
