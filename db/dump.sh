#!/usr/bin/env bash
# Respaldo del esquema public (estructura + datos) de TU base de datos.
# Uso: DB_URL="postgresql://..." ./db/dump.sh
# Genera db/backup/<fecha>/{schema.sql,data.sql,full.dump}. db/backup está en .gitignore:
# los volcados contienen datos de clientes (nombres, teléfonos, direcciones). No los subas a git.
set -euo pipefail
: "${DB_URL:?Falta DB_URL (cadena de conexión de tu proyecto Supabase, modo directo o pooler session)}"
out="db/backup/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$out"
pg_dump "$DB_URL" --schema=public --schema-only --no-owner --no-privileges -f "$out/schema.sql"
pg_dump "$DB_URL" --schema=public --data-only --no-owner --no-privileges -f "$out/data.sql"
pg_dump "$DB_URL" --schema=public -Fc --no-owner --no-privileges -f "$out/full.dump"
echo "Respaldo listo en $out"
