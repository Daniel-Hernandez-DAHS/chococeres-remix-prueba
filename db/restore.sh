#!/usr/bin/env bash
# Carga un volcado en una base NUEVA y vacía (tu proyecto Supabase propio).
# Uso: TARGET_DB_URL="postgresql://..." ./db/restore.sh ruta/al/volcado.{dump,sql}
# Se niega a continuar si en public ya hay tablas (para no pisar datos); FORCE=1 lo omite.
set -euo pipefail
: "${TARGET_DB_URL:?Falta TARGET_DB_URL}"
file="${1:?Indica el archivo de volcado (.dump de pg_dump -Fc, o .sql)}"
[ -f "$file" ] || { echo "No existe $file" >&2; exit 1; }

existing=$(psql "$TARGET_DB_URL" -Atc "select count(*) from information_schema.tables where table_schema='public'")
if [ "$existing" != "0" ] && [ "${FORCE:-0}" != "1" ]; then
  echo "public ya tiene $existing tablas en el destino. Usa una base vacía o FORCE=1 si sabes lo que haces." >&2
  exit 1
fi

case "$file" in
  # En Supabase el esquema public ya existe: se quitan las líneas que intentan crearlo.
  *.sql)  sed -e '/^CREATE SCHEMA public;$/d' -e '/^COMMENT ON SCHEMA public /d' "$file" \
            | psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f - ;;
  *)      pg_restore --no-owner --no-privileges --schema=public --single-transaction -d "$TARGET_DB_URL" "$file" ;;
esac
echo "Listo. Ahora ejecuta: psql \"\$TARGET_DB_URL\" -f db/verify.sql"
