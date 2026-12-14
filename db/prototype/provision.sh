#!/usr/bin/env bash
# Crea un cliente: fila en platform.clients + esquema propio a partir de la plantilla.
# Uso: DB_URL="postgresql://..." ./provision.sh "Nombre del cliente"   (imprime el código, p. ej. c103)
# Si algo falla, no queda ni el esquema ni la fila del cliente.
set -euo pipefail
: "${DB_URL:?Falta DB_URL}"
name="${1:?Indica el nombre del cliente}"
dir="$(cd "$(dirname "$0")" && pwd)"
template="${TEMPLATE:-$dir/client_template.sql}"

read -r id code < <(psql "$DB_URL" -X -Aqt -F ' ' -v name="$name" -f - <<< "insert into platform.clients(name) values (:'name') returning id, code")

if ! sed "s/__SCHEMA__/$code/g" "$template" | psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction -f - >&2; then
  echo "Falló la plantilla: se revierte el alta de $code" >&2
  psql "$DB_URL" -X -Aq -v id="$id" -f - <<< "delete from platform.clients where id = :id" >/dev/null || true
  exit 1
fi
psql "$DB_URL" -X -Aq -v id="$id" -f - <<< "insert into platform.migrations_applied(client_id, version) values (:id, '001_client_template')" >/dev/null
echo "$code"
