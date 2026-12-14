#!/usr/bin/env bash
# Aplica una migración (.sql con __SCHEMA__) a cada cliente que aún no la tiene.
# Cada cliente va en su propia transacción: un fallo en uno no deja a medias a los demás.
# Rechaza cualquier migración que deje una tabla sin RLS. Sale con error si algún cliente falla.
# Uso: DB_URL="postgresql://..." ./migrate.sh migrations/002_orders_notes.sql
set -uo pipefail
: "${DB_URL:?Falta DB_URL}"
file="${1:?Indica el archivo de migración}"
[ -f "$file" ] || { echo "No existe $file" >&2; exit 1; }
version="$(basename "$file" .sql)"
[[ "$version" =~ ^[A-Za-z0-9_.-]+$ ]] || { echo "Nombre de migración no válido" >&2; exit 1; }

mapfile -t rows < <(psql "$DB_URL" -X -Aqt -F ' ' -v v="$version" -f - <<< "select c.id, c.code from platform.clients c where c.status <> 'deleted' and not exists (select 1 from platform.migrations_applied m where m.client_id = c.id and m.version = :'v') order by c.id")
if [ "${#rows[@]}" -eq 0 ]; then echo "Nada que aplicar: todos los clientes ya tienen $version"; exit 0; fi

ok=0; fail=0
for row in "${rows[@]}"; do
  read -r id code <<< "$row"
  if out=$( {
      sed "s/__SCHEMA__/$code/g" "$file"
      cat <<SQL
do \$\$ begin
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = '$code' and c.relkind = 'r' and not c.relrowsecurity) then
    raise exception 'La migración dejó tablas sin RLS en $code';
  end if;
end \$\$;
insert into platform.migrations_applied(client_id, version) values ($id, '$version');
SQL
    } | psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction -f - 2>&1 ); then
    echo "OK    $code  $version"; ok=$((ok + 1))
  else
    echo "FALLÓ $code  $version  -> $(echo "$out" | grep -m1 -E 'ERROR|exception' )"; fail=$((fail + 1))
  fi
done
echo "Resumen: $ok aplicados, $fail con error"
[ "$fail" -eq 0 ]
