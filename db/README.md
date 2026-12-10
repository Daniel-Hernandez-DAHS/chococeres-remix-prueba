# Pasar a una base SQL propia (proyecto Supabase tuyo)

Objetivo: tener la base en un proyecto Supabase a tu nombre, con acceso SQL directo
(editor SQL, `psql`, respaldos), sin depender de Lovable para tocar datos o esquema.

## Qué hay hoy (revisado en el código)
- 7 tablas en `public`: `orders`, `products`, `toppings`, `catalogs`, `site_settings`, `profiles`, `user_roles`.
- 3 funciones (`has_role`, `admin_exists`, `super_admin_exists`) y el enum `app_role`.
- Login con Supabase Auth, imágenes en el bucket `product-images`, y RLS (varios paneles consultan desde el navegador).
- **El esquema real (índices, defaults, políticas RLS) no está en el repo.** Solo hay tipos TypeScript generados.
  Por eso el origen de verdad es el volcado de Lovable Cloud, no un esquema reconstruido a mano.

## Límites de Lovable Cloud a tener en cuenta
Según Supabase y documentación de terceros (no pude abrir lovable.dev desde la sesión; **confirma en la
documentación de Lovable** antes de actuar):
- Los proyectos de Lovable Cloud no aparecen en tu dashboard de Supabase ni dan acceso SQL directo.
- No hay transferencia automática del proyecto a tu cuenta de Supabase.
- Los usuarios se pueden exportar, pero **no sus contraseñas**: todos los admins tendrán que restablecerla
  (la pantalla «olvidé mi contraseña» ya existe).
- Los archivos de Storage **no viajan en un volcado SQL**; hay que copiarlos aparte.

## Pasos
1. **Crear el proyecto Supabase propio** (región cercana a Colombia). Guarda la contraseña de la base.
2. **Obtener una copia de Lovable Cloud.** Usa la opción de exportar datos de Lovable (o el método que confirmes
   en su documentación). Descarga el archivo y guárdalo fuera del repo. **No borres Lovable Cloud ni quites la
   integración hasta terminar el paso 8.**
3. **Usuarios (`auth.users`) primero.** `profiles` y `user_roles` apuntan a `auth.users` por id: los usuarios deben
   existir en el proyecto nuevo con **el mismo UUID** antes de cargar los datos. Si el export no los trae,
   crea la cuenta super admin y reasigna ids en `profiles`/`user_roles` antes de restaurar.
4. **Restaurar** esquema `public` + datos en el proyecto nuevo (base vacía):
   ```bash
   TARGET_DB_URL="postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres" ./db/restore.sh ruta/al/volcado.dump
   psql "$TARGET_DB_URL" -f db/verify.sql
   ```
   `restore.sh` acepta `.dump` (pg_dump -Fc) o `.sql`, y se niega a correr si `public` ya tiene tablas.
5. **Storage:** crea el bucket `product-images` (privado, como el original) y copia los archivos
   (carpeta `branding/` incluida). El logo, el fondo y el «drip» se guardan como **URLs firmadas a 10 años del
   proyecto viejo**: dejarán de funcionar. Vuelve a subir logo y fondo desde `/chocoadmin` → Configuración (genera URLs
   nuevas) y revisa en `verify.sql` que todos los hosts sean del proyecto nuevo.
6. **Variables de entorno** donde se publique la app: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
   La service role es secreta: nunca en el repo ni en código del navegador.
7. **Auth del proyecto nuevo:** registro público desactivado, «Site URL» y «Redirect URLs» con el dominio real
   (para `/reset-password`), y un SMTP propio si vas a enviar correos de recuperación.
8. **Cambio y respaldo del plan B:** pausa pedidos un rato, restaura, prueba (pedido de prueba, login de admin,
   reset de contraseña, subir imagen) y solo entonces apunta la app al proyecto nuevo. Conserva Lovable Cloud hasta
   confirmar que todo funciona.

## Cambios de código pendientes
- `src/lib/admin-rules.ts` (`safeOrigin`): los enlaces de recuperación solo permiten dominios de Lovable y localhost.
  Si publicas en otro dominio, agrégalo o los reset de contraseña redirigirán al sitio viejo.
- `AGENTS.md` dice que la base la gestiona Lovable. Cuando migres, actualiza esa regla: el esquema pasará a vivir
  en migraciones SQL tuyas.

## Respaldos (el control real que ganas)
```bash
DB_URL="postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres" ./db/dump.sh
```
Genera `db/backup/<fecha>/{schema.sql,data.sql,full.dump}`. Esa carpeta está en `.gitignore`: tiene datos de
clientes (nombres, teléfonos, direcciones).

## Qué está probado
`dump.sh`, `restore.sh` (rutas `.dump` y `.sql`, y el guard contra pisar datos) y `verify.sql` se ejecutaron contra
un Postgres 16 local con un esquema de muestra. **No** se han probado contra Lovable Cloud ni contra un proyecto
Supabase real: no hubo acceso a ninguno.

## Fuentes
- Supabase: [No puedo acceder a mi proyecto con Lovable Cloud](https://supabase.com/docs/guides/troubleshooting/cant-access-supabase-project-lovable-cloud)
- Lovable: [Exportar Cloud a Supabase](https://lovable.dev/faq/backend/supabase/export-cloud-to-supabase) (no verificada desde esta sesión)
