-- Comprobaciones después de restaurar: psql "$TARGET_DB_URL" -f db/verify.sql
\echo '== Filas por tabla =='
select 'orders' as tabla, count(*) from public.orders
union all select 'products', count(*) from public.products
union all select 'toppings', count(*) from public.toppings
union all select 'catalogs', count(*) from public.catalogs
union all select 'site_settings', count(*) from public.site_settings
union all select 'profiles', count(*) from public.profiles
union all select 'user_roles', count(*) from public.user_roles
order by 1;

\echo '== RLS activo por tabla (todas deben ser true) =='
select c.relname as tabla, c.relrowsecurity as rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' order by 1;

\echo '== Políticas =='
select tablename, policyname, cmd from pg_policies where schemaname = 'public' order by 1, 2;

\echo '== Funciones esperadas (3) =='
select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('has_role', 'admin_exists', 'super_admin_exists') order by 1;

\echo '== Debe haber exactamente 1 super_admin =='
select count(*) as super_admins from public.user_roles where role = 'super_admin';

\echo '== Hosts de las URLs de imágenes (deben ser el del proyecto NUEVO) =='
select origen, substring(url from '^https?://[^/]+') as host, count(*)
from (
  select 'site_settings.logo_url' as origen, logo_url as url from public.site_settings
  union all select 'site_settings.background_url', background_url from public.site_settings
  union all select 'site_settings.drip_custom_url', drip_custom_url from public.site_settings
  union all select 'products.image_url', image_url from public.products
  union all select 'products.images', unnest(images) from public.products
) u
where url is not null
group by 1, 2 order by 1, 2;
