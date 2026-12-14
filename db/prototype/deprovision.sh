#!/usr/bin/env bash
# Da de baja un cliente: borra su esquema y marca el cliente como 'deleted' (la fila queda para auditoría).
# EXPORTA ANTES:  pg_dump "$DB_URL" --schema=c103 -Fc -f c103.dump   (las imágenes de Storage NO se borran aquí)
# Uso: DB_URL="postgresql://..." ./deprovision.sh c103
set -euo pipefail
: "${DB_URL:?Falta DB_URL}"
code="${1:?Indica el código del cliente, p. ej. c103}"
[[ "$code" =~ ^c[0-9]+$ ]] || { echo "Código no válido: $code" >&2; exit 1; }
psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction -f - <<SQL
drop schema $code cascade;
update platform.clients set status = 'deleted' where code = '$code';
SQL
echo "Cliente $code dado de baja"
