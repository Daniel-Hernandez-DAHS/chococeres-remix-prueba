# Fase 0 · un esquema de PostgreSQL por cliente

Prototipo para validar el modelo "una base, un esquema por cliente" (`c101`, `c102`…) con un esquema
`platform` de control. Es SQL y scripts: **todavía no toca el código de la tienda**.

## Archivos
| Archivo | Qué hace |
|---|---|
| `00_local_stub.sql` | Solo para pruebas locales: crea los roles y `auth.uid()` que Supabase ya trae |
| `01_platform.sql` | Esquema `platform`: clientes (ids desde 101), admins de la consola, miembros, migraciones, auditoría |
| `client_template.sql` | Plantilla de un cliente: 5 tablas, RLS y permisos. `__SCHEMA__` → `c101`… |
| `provision.sh` | Crea un cliente (fila + esquema). Si falla, no deja residuos |
| `migrate.sh` | Aplica una migración a cada cliente, una transacción por cliente, y rechaza tablas sin RLS |
| `deprovision.sh` | Borra el esquema de un cliente y lo marca `deleted` |
| `tests/run_tests.py` | 34 pruebas con los roles reales + informe HTML |

## Cómo correrlo
Necesita un PostgreSQL local con `psql` y `pg_dump` (no usa Supabase):
```bash
DB_URL="postgresql://usuario@localhost/fase0" REPORT_DIR=/tmp python3 db/prototype/tests/run_tests.py
```
Genera `fase0-reporte.html` y `fase0-resultados.json`. **Borra y recrea** los esquemas `platform`, `auth` y `c101`–`c109`
de esa base: usa una base desechable.

## Resultado
- **34/34 pruebas pasan.**
- Control negativo: al sabotear a propósito la política de `orders` (`using (true)`), **fallan 8**; las pruebas sí detectan una fuga.

## Decisiones de diseño que importan
- `platform` **no debe aparecer en «Exposed schemas»** de la API. Solo el servidor lo lee, con `service_role`.
- Las políticas usan funciones `SECURITY DEFINER` con `search_path = ''` (`platform.is_member`, `platform.is_active`).
- **`service_role` ignora RLS.** El servidor debe elegir el esquema desde su configuración, nunca desde datos del navegador.
- Los visitantes (`anon`) solo leen catálogo; los pedidos los guarda el servidor, no el navegador.
- `migrate.sh` revisa que ninguna tabla quede sin RLS. Los privilegios por defecto dan acceso a `authenticated`,
  así que una tabla nueva sin RLS quedaría abierta a cualquier usuario con sesión.
- `alter default privileges` aplica al rol que ejecuta las migraciones (en Supabase, `postgres`).
- Suspender (`status = 'suspended'`) corta tienda pública y panel sin borrar datos.

## Lo que NO está probado (Fase 0b, con un proyecto real de Supabase)
- Exponer cada esquema en la API y consultarlo con `.schema('c101')` / `Accept-Profile`.
- Que un usuario de `c101` no pueda leer `c102` cambiando esa cabecera con un token real.
- Login y Storage reales; rendimiento con muchos esquemas.
- Cómo se genera el JWT de cada tienda y cómo el servidor elige su esquema.
