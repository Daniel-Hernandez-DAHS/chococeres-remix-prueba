create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

-- The very first account created becomes the store admin.
create or replace function public.grant_first_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users
for each row execute function public.grant_first_admin();

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where role = 'admin') $$;
grant execute on function public.admin_exists() to anon, authenticated;

create table public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  price integer not null default 0 check (price >= 0),
  image_url text,
  tag text,
  catalogs text[] not null default '{}',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public reads active products" on public.products for select to anon, authenticated using (active or public.has_role(auth.uid(), 'admin'));
create policy "admin inserts products" on public.products for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admin updates products" on public.products for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admin deletes products" on public.products for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

insert into public.products (id, name, description, price, tag, catalogs, sort_order) values
('chocolates-rellenos','Caja de chocolates rellenos','12 bombones artesanales rellenos de arequipe, maracuyá y frutos rojos.',30000,'El favorito','{general,navidad}',1),
('chocolate-frase','Chocolate con frase personalizada','Barra de chocolate con tu mensaje especial. Escríbelo en la nota del pedido.',18000,'Personalizado','{general,navidad,cumpleanos,madres}',2),
('frasco-dulce-momento','Frasco “Dulce momento”','Frasco lleno de chocolates especiales y rellenos para compartir.',25000,null,'{general,navidad}',3),
('fresas-chocolate','Fresas con chocolate','Caja de 7 fresas frescas bañadas en chocolate con decoración navideña.',28000,null,'{general,navidad,cumpleanos,madres}',4),
('ancheta-navidena','Ancheta navideña','Chocolates, frascos, bombones y vino en caja de regalo con moño rojo.',85000,'Para regalar','{navidad}',5),
('caja-cumpleanos','Caja de cumpleaños','Bombones rellenos con globo y mensaje de feliz cumpleaños.',35000,'Para celebrar','{cumpleanos}',6),
('torta-chocolate-mini','Mini torta de chocolate','Torta individual de chocolate con vela y decoración de colores.',22000,null,'{cumpleanos}',7),
('corazon-mama','Corazón de chocolate para mamá','Corazón relleno de bombones con la frase que quieras para ella.',40000,'Con amor','{madres}',8),
('ancheta-madres','Ancheta Día de la Madre','Chocolates, fresas con chocolate y flores en caja de regalo.',90000,null,'{madres}',9);

create policy "public reads product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "admin uploads product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));
create policy "admin updates product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));
create policy "admin deletes product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));