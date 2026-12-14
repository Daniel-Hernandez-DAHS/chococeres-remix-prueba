#!/usr/bin/env python3
"""Fase 0: prueba el aislamiento entre clientes (un esquema de PostgreSQL por cliente).

Uso:  DB_URL="postgresql://..." REPORT_DIR=/ruta  python3 db/prototype/tests/run_tests.py

Cada prueba se ejecuta con el ROL real que usaría Supabase (anon, authenticated, service_role) y con el
claim 'sub' del usuario fijado en la sesión, dentro de una transacción que se revierte.
Genera REPORT_DIR/fase0-reporte.html y fase0-resultados.json. Sale con código 1 si algo falla.
NO prueba PostgREST (la API de Supabase): solo las reglas de la base de datos.
"""
import html
import json
import os
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

PROTO = Path(__file__).resolve().parent.parent
DB_URL = os.environ["DB_URL"]
OUT = Path(os.environ.get("REPORT_DIR", "."))
ENV = {**os.environ, "DB_URL": DB_URL}

ADMIN_A = "aaaaaaaa-0000-0000-0000-000000000001"   # administra la tienda c101
ADMIN_B = "bbbbbbbb-0000-0000-0000-000000000002"   # administra la tienda c102
PLATFORM = "cccccccc-0000-0000-0000-000000000003"  # administrador de la consola (no pertenece a ningún cliente)
OUTSIDER = "dddddddd-0000-0000-0000-000000000004"  # usuario registrado sin ningún cliente

results = []


def psql(sql, check=True):
    p = subprocess.run(["psql", DB_URL, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"],
                       input=sql, text=True, capture_output=True)
    if check and p.returncode != 0:
        sys.exit(f"psql falló:\n{sql}\n{p.stderr}")
    return p


def sh(cmd, check=False):
    p = subprocess.run(cmd, shell=True, text=True, capture_output=True, env=ENV, cwd=PROTO)
    if check and p.returncode != 0:
        sys.exit(f"Falló: {cmd}\n{p.stdout}\n{p.stderr}")
    return p


def record(group, name, shows, how, expected, got, ok):
    results.append(dict(group=group, name=name, shows=shows, how=how, expected=expected, got=got, ok=ok))


def test(group, name, shows, role, sub, stmt, expect, pre=""):
    """expect = ('value', '2') | ('error', 'texto que debe aparecer en el error')"""
    who = {"anon": "visitante sin sesión (anon)", "service_role": "servidor (service_role)",
           "authenticated": "usuario con sesión (authenticated)"}[role]
    sql = "begin;\n" + (pre.rstrip(";") + ";\n" if pre else "") + f"set local role {role};\n"
    if sub:
        sql += f"set local request.jwt.claim.sub = '{sub}';\n"
    sql += stmt.rstrip().rstrip(";") + ";\nrollback;\n"
    p = psql(sql, check=False)
    kind, want = expect
    if kind == "value":
        got = p.stdout.strip() if p.returncode == 0 else "ERROR: " + (p.stderr.strip().splitlines() or ["?"])[0]
        ok = p.returncode == 0 and p.stdout.strip() == want
        expected = f"resultado = {want}"
    else:
        err = p.stderr.strip()
        got = ("ERROR: " + err.splitlines()[0]) if p.returncode != 0 and err else f"sin error (resultado: {p.stdout.strip()})"
        ok = p.returncode != 0 and want in err
        expected = f"error que contenga «{want}»"
    record(group, name, shows, f"{who}\n{stmt.strip()}" + (f"\n(antes, como administrador: {pre.strip()})" if pre else ""),
           expected, got, ok)


def op(group, name, shows, how, expected, got, ok):
    record(group, name, shows, how, expected, got, ok)


# ----------------------------------------------------------------------------- preparación
t0 = time.time()
psql("drop schema if exists platform cascade; drop schema if exists auth cascade;"
     + "".join(f"drop schema if exists c{n} cascade;" for n in range(101, 110)))
psql((PROTO / "00_local_stub.sql").read_text())
psql((PROTO / "01_platform.sql").read_text())
c1 = sh('./provision.sh "Chococeres"', check=True).stdout.strip()
c2 = sh('./provision.sh "Tienda Ejemplo"', check=True).stdout.strip()
assert (c1, c2) == ("c101", "c102"), (c1, c2)
psql(f"""
insert into auth.users(id, email) values
  ('{ADMIN_A}', 'a@c101.test'), ('{ADMIN_B}', 'b@c102.test'), ('{PLATFORM}', 'yo@plataforma.test'), ('{OUTSIDER}', 'nadie@x.test');
insert into platform.platform_admins values ('{PLATFORM}');
insert into platform.client_members select '{ADMIN_A}', id from platform.clients where code = 'c101';
insert into platform.client_members select '{ADMIN_B}', id from platform.clients where code = 'c102';
insert into c101.products(id, name, active) values ('p1','Caja', true), ('p2','Frasco', true), ('p3','Descontinuado', false);
insert into c102.products(id, name, active) values ('q1','Torta', true), ('q2','Galleta', true), ('q3','Agotado', false);
insert into c101.orders(customer_name, phone, delivery_date) values ('Cliente A1','3001112222','2026-12-24'), ('Cliente A2','3003334444','2026-12-25');
insert into c102.orders(customer_name, phone, delivery_date) values ('Cliente B1','3005556666','2026-12-26');
""")

G1 = "A. Aislamiento entre clientes"
G2 = "B. Estado del cliente (suspender)"
G3 = "C. Operación: crear, migrar, exportar, borrar"

# ----------------------------------------------------------------------------- A. aislamiento
test(G1, "El visitante ve solo los productos activos de una tienda",
     "El catálogo público funciona sin sesión y no filtra productos inactivos.",
     "anon", None, "select count(*) from c101.products", ("value", "2"))
test(G1, "El visitante NO puede leer pedidos",
     "Los pedidos son privados: ni siquiera existe permiso de lectura para el público.",
     "anon", None, "select count(*) from c101.orders", ("error", "permission denied"))
test(G1, "El visitante NO puede insertar pedidos directamente",
     "Los pedidos solo los guarda el servidor, que valida y recalcula precios.",
     "anon", None, "insert into c101.orders(phone, delivery_date) values ('3000000000','2026-12-30')", ("error", "permission denied"))
test(G1, "Admin de c101 ve sus propios pedidos",
     "El personal de un cliente accede a lo suyo.",
     "authenticated", ADMIN_A, "select count(*) from c101.orders", ("value", "2"))
test(G1, "Admin de c101 NO ve pedidos de c102",
     "Aislamiento de lectura: las filas de otro cliente son invisibles (RLS).",
     "authenticated", ADMIN_A, "select count(*) from c102.orders", ("value", "0"))
test(G1, "Admin de c101 NO puede crear pedidos en c102",
     "Aislamiento de escritura (INSERT).",
     "authenticated", ADMIN_A, "insert into c102.orders(phone, delivery_date) values ('3000000000','2026-12-30')", ("error", "row-level security"))
test(G1, "Admin de c101 NO puede modificar pedidos de c102",
     "Aislamiento de escritura (UPDATE): 0 filas afectadas.",
     "authenticated", ADMIN_A, "with u as (update c102.orders set status='delivered' returning 1) select count(*) from u", ("value", "0"))
test(G1, "Admin de c101 NO puede borrar pedidos de c102",
     "Aislamiento de escritura (DELETE): 0 filas afectadas.",
     "authenticated", ADMIN_A, "with d as (delete from c102.orders returning 1) select count(*) from d", ("value", "0"))
test(G1, "Admin de c101 sí modifica la configuración de su tienda",
     "El personal puede editar lo suyo (1 fila).",
     "authenticated", ADMIN_A, "with u as (update c101.site_settings set slogan='Hola' returning 1) select count(*) from u", ("value", "1"))
test(G1, "Admin de c101 NO modifica la configuración de c102",
     "0 filas afectadas en la tienda ajena.",
     "authenticated", ADMIN_A, "with u as (update c102.site_settings set slogan='Hackeado' returning 1) select count(*) from u", ("value", "0"))
test(G1, "Lo público es público: admin de c101 ve el catálogo activo de c102",
     "Esperado y aceptable: es el mismo catálogo que ve cualquier visitante.",
     "authenticated", ADMIN_A, "select count(*) from c102.products", ("value", "2"))
test(G1, "…pero NO ve los productos inactivos de c102",
     "Lo no publicado de otro cliente sigue oculto.",
     "authenticated", ADMIN_A, "select count(*) from c102.products where not active", ("value", "0"))
test(G1, "Admin de c101 sí ve sus propios productos inactivos",
     "El personal ve su catálogo completo.",
     "authenticated", ADMIN_A, "select count(*) from c101.products where not active", ("value", "1"))
test(G1, "Admin de c102 ve sus pedidos (1) y no los de c101",
     "Simetría: el aislamiento funciona en ambos sentidos.",
     "authenticated", ADMIN_B, "select (select count(*) from c102.orders) || '/' || (select count(*) from c101.orders)", ("value", "1/0"))
test(G1, "Usuario registrado sin cliente no ve ningún pedido",
     "Tener cuenta no da acceso a nada.",
     "authenticated", OUTSIDER, "select (select count(*) from c101.orders) + (select count(*) from c102.orders)", ("value", "0"))
test(G1, "Admin de c101 NO puede leer el esquema platform",
     "Tu registro de clientes es invisible para los clientes.",
     "authenticated", ADMIN_A, "select count(*) from platform.clients", ("error", "permission denied"))
test(G1, "Admin de c101 NO es miembro de c102",
     "La función que usan las políticas responde correctamente.",
     "authenticated", ADMIN_A, "select platform.is_member('c102')", ("value", "f"))
test(G1, "Administrador de la plataforma, como usuario normal, NO ve datos de clientes",
     "La consola debe leer con la clave de servicio en el SERVIDOR, no con la sesión del navegador.",
     "authenticated", PLATFORM, "select count(*) from c101.orders", ("value", "0"))
test(G1, "⚠ El servidor (service_role) ve TODOS los clientes",
     "No es un fallo: ignora RLS por diseño. Por eso el servidor debe elegir el esquema solo desde su configuración, jamás desde datos del navegador.",
     "service_role", None, "select (select count(*) from c101.orders) || '/' || (select count(*) from c102.orders)", ("value", "2/1"))

# ----------------------------------------------------------------------------- B. suspender
susp = "update platform.clients set status = 'suspended' where code = 'c101'"
test(G2, "Cliente suspendido: la tienda pública deja de mostrar productos",
     "Suspender corta el catálogo público sin borrar nada.",
     "anon", None, "select count(*) from c101.products", ("value", "0"), pre=susp)
test(G2, "Cliente suspendido: su personal pierde el acceso",
     "Un cliente moroso no entra a su panel.",
     "authenticated", ADMIN_A, "select count(*) from c101.orders", ("value", "0"), pre=susp)
test(G2, "Cliente suspendido: el personal de otro cliente sigue igual",
     "La suspensión es por cliente. El personal de c102 sigue viendo sus 1 pedido y sus 3 productos (incluido el inactivo).",
     "authenticated", ADMIN_B, "select (select count(*) from c102.orders) || '/' || (select count(*) from c102.products)", ("value", "1/3"), pre=susp)
test(G2, "Cliente suspendido: la tienda pública de otro cliente sigue igual",
     "Los visitantes de c102 siguen viendo sus 2 productos activos.",
     "anon", None, "select count(*) from c102.products", ("value", "2"), pre=susp)
test(G2, "Al reactivar, todo vuelve (los datos nunca se tocaron)",
     "Suspender es reversible.",
     "authenticated", ADMIN_A, "select count(*) from c101.orders", ("value", "2"),
     pre=susp + ";\nupdate platform.clients set status = 'active' where code = 'c101'")

# ----------------------------------------------------------------------------- C. operación
p = sh('./provision.sh "Cliente Tres"')
code3 = p.stdout.strip()
chk = psql("select count(*) filter (where relrowsecurity) || '/' || count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'c103' and c.relkind = 'r'").stdout.strip()
op(G3, "Crear un cliente nuevo desde la plantilla",
   "Un comando crea el esquema con sus 5 tablas y RLS activo en todas.",
   './provision.sh "Cliente Tres"', "código c103 y RLS en 5 de 5 tablas",
   f"código {code3}, RLS en {chk.replace('/', ' de ')} tablas", code3 == "c103" and chk == "5/5")

codes = psql("select string_agg(code, ',' order by id) from platform.clients").stdout.strip()
op(G3, "Los identificadores empiezan en 101 y suben solos",
   "Cada cliente recibe su número y su esquema automáticamente.",
   "select string_agg(code) from platform.clients", "c101,c102,c103", codes, codes == "c101,c102,c103")

nors = psql("select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname ~ '^c[0-9]+$' and c.relkind = 'r' and not c.relrowsecurity").stdout.strip()
op(G3, "Ninguna tabla de ningún cliente está sin RLS",
   "Revisión de seguridad que puede correr cuando quieras.",
   "tablas con RLS desactivado en esquemas c###", "0", nors, nors == "0")

# fallo de aprovisionamiento: no deja residuos
bad = PROTO / "tests" / "plantilla_rota.sql"
bad.write_text("create schema __SCHEMA__;\ncreate table __SCHEMA__.x (id int);\nselect esto_no_existe();\n")
before = psql("select count(*) from platform.clients").stdout.strip()
p = sh(f'TEMPLATE="{bad}" ./provision.sh "Cliente Roto"')
after = psql("select count(*) from platform.clients").stdout.strip()
leftover = psql("select count(*) from information_schema.schemata where schema_name = 'c104'").stdout.strip()
op(G3, "Si el alta falla a medias, no quedan residuos",
   "Sin esquema huérfano ni cliente fantasma.",
   "provision.sh con una plantilla que falla en la 3.ª línea", "el comando falla; mismos clientes; sin esquema c104",
   f"código de salida {p.returncode}; clientes {before}→{after}; esquemas c104: {leftover}",
   p.returncode != 0 and before == after and leftover == "0")
bad.unlink()

p = sh("./migrate.sh migrations/002_orders_notes.sql")
cols = psql("select count(*) from information_schema.columns where table_name = 'orders' and column_name = 'notes' and table_schema ~ '^c[0-9]+$'").stdout.strip()
op(G3, "Migrar a todos los clientes con un solo comando",
   "Una columna nueva llega a c101, c102 y c103.",
   "./migrate.sh migrations/002_orders_notes.sql", "3 esquemas con la columna notes", f"{cols} esquemas\n{p.stdout.strip()}",
   p.returncode == 0 and cols == "3")
p = sh("./migrate.sh migrations/002_orders_notes.sql")
op(G3, "Repetir la migración no hace nada ni da error",
   "Es seguro volver a ejecutarla.", "./migrate.sh migrations/002_orders_notes.sql (otra vez)",
   "«Nada que aplicar»", p.stdout.strip(), p.returncode == 0 and "Nada que aplicar" in p.stdout)

conf = PROTO / "tests" / "003_conflicto.sql"
conf.write_text("alter table __SCHEMA__.orders add column referencia text;\n")
psql("alter table c102.orders add column referencia text")  # c102 ya la tiene: esa migración fallará solo allí
p = sh(f"./migrate.sh {conf}")
done = psql("select string_agg(c.code, ',' order by c.id) from platform.migrations_applied m join platform.clients c on c.id = m.client_id where m.version = '003_conflicto'").stdout.strip()
op(G3, "Si una migración falla en un cliente, los demás se aplican y el fallo se informa",
   "Cada cliente va en su propia transacción; el script termina con error para que lo notes.",
   "./migrate.sh 003_conflicto.sql (c102 ya tenía la columna)", "falla c102; quedan aplicados c101 y c103; código de salida ≠ 0",
   f"salida {p.returncode}; aplicada en: {done}\n{p.stdout.strip()}", p.returncode != 0 and done == "c101,c103" and "FALLÓ c102" in p.stdout)
conf.unlink()

norls = PROTO / "tests" / "004_sin_rls.sql"
norls.write_text("create table __SCHEMA__.secretos (id int, dato text);\n")
p = sh(f"./migrate.sh {norls}")
aplicadas = psql("select count(*) from platform.migrations_applied where version = '004_sin_rls'").stdout.strip()
exist = psql("select count(*) from information_schema.tables where table_name = 'secretos'").stdout.strip()
op(G3, "Una migración que crea una tabla SIN RLS es rechazada",
   "Evita el descuido más peligroso: una tabla nueva abierta a cualquier usuario con sesión.",
   "./migrate.sh 004_sin_rls.sql (create table sin enable row level security)", "se rechaza en todos; ninguna tabla creada",
   f"salida {p.returncode}; aplicadas {aplicadas}; tablas creadas {exist}", p.returncode != 0 and aplicadas == "0" and exist == "0")
norls.unlink()

dump = sh(f'pg_dump "{DB_URL}" --schema=c102 --data-only --no-owner -f /dev/stdout')
d = dump.stdout
op(G3, "Exportar un solo cliente",
   "Para entregarle sus datos o respaldarlo: contiene solo su esquema.",
   "pg_dump --schema=c102 --data-only", "incluye «Cliente B1» y NO «Cliente A1»",
   f"«Cliente B1»: {'sí' if 'Cliente B1' in d else 'no'}; «Cliente A1»: {'sí' if 'Cliente A1' in d else 'no'}; {len(d.splitlines())} líneas",
   "Cliente B1" in d and "Cliente A1" not in d)

p = sh("./deprovision.sh c103")
state = psql("select (select count(*) from information_schema.schemata where schema_name = 'c103') || '/' || (select status from platform.clients where code = 'c103') || '/' || (select count(*) from c101.orders) || '/' || (select count(*) from c102.orders)").stdout.strip()
op(G3, "Dar de baja un cliente no toca a los demás",
   "Se borra el esquema c103 y el cliente queda marcado como eliminado; c101 y c102 intactos.",
   "./deprovision.sh c103", "esquema c103: 0 / estado deleted / pedidos c101: 2 / pedidos c102: 1",
   state.replace("/", " / "), p.returncode == 0 and state == "0/deleted/2/1")

# ----------------------------------------------------------------------------- informe
total, passed = len(results), sum(r["ok"] for r in results)
json.dump(results, open(OUT / "fase0-resultados.json", "w"), ensure_ascii=False, indent=1)
esc = html.escape
groups = []
for r in results:
    if r["group"] not in groups:
        groups.append(r["group"])

body = []
for g in groups:
    rs = [r for r in results if r["group"] == g]
    body.append(f'<h2>{esc(g)} <span class="cnt">{sum(r["ok"] for r in rs)}/{len(rs)}</span></h2>')
    for r in rs:
        cls = "ok" if r["ok"] else "bad"
        body.append(f'''<details class="t {cls}"><summary><span class="badge {cls}">{"PASA" if r["ok"] else "FALLA"}</span> {esc(r["name"])}</summary>
<p class="shows">{esc(r["shows"])}</p>
<div class="grid"><div><b>Cómo se probó</b><pre>{esc(r["how"])}</pre></div>
<div><b>Se esperaba</b><pre>{esc(r["expected"])}</pre><b>Resultado real</b><pre class="{cls}">{esc(r["got"])}</pre></div></div></details>''')

page = f'''<!doctype html><html lang="es"><meta charset="utf-8"><title>Fase 0 — aislamiento por esquema</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{{font:15px/1.5 system-ui,sans-serif;max-width:980px;margin:24px auto;padding:0 16px;color:#3a2418;background:#fdf8f0}}
h1{{margin:0 0 4px}} h2{{margin-top:32px;border-bottom:2px solid #e6d3b8;padding-bottom:4px}} .cnt{{font-size:.75em;color:#8a6a4f;font-weight:400}}
.sum{{display:flex;gap:12px;margin:16px 0;flex-wrap:wrap}} .card{{background:#fff;border:1px solid #e6d3b8;border-radius:12px;padding:12px 18px}}
.card b{{display:block;font-size:1.8em}} .good b{{color:#1d7a46}} .badc b{{color:#b42318}}
details.t{{background:#fff;border:1px solid #e6d3b8;border-left:5px solid #1d7a46;border-radius:8px;margin:8px 0;padding:8px 12px}}
details.t.bad{{border-left-color:#b42318}} summary{{cursor:pointer;font-weight:600}}
.badge{{font-size:.72em;padding:2px 8px;border-radius:99px;color:#fff;margin-right:6px;vertical-align:1px}} .badge.ok{{background:#1d7a46}} .badge.bad{{background:#b42318}}
.shows{{color:#6b5444;margin:8px 0}} .grid{{display:grid;grid-template-columns:1fr 1fr;gap:12px}} @media(max-width:700px){{.grid{{grid-template-columns:1fr}}}}
pre{{background:#f6efe3;border-radius:6px;padding:8px;white-space:pre-wrap;word-break:break-word;margin:4px 0 10px;font-size:.85em}} pre.bad{{background:#fde8e6}}
.box{{background:#fff;border:1px solid #e6d3b8;border-radius:12px;padding:12px 18px;margin-top:24px}} code{{background:#f6efe3;padding:1px 5px;border-radius:4px}}
</style>
<h1>Fase 0 · un esquema por cliente</h1>
<div>Prototipo probado en PostgreSQL local · {datetime.now().strftime("%Y-%m-%d %H:%M")} · {time.time()-t0:.1f} s</div>
<div class="sum"><div class="card {"good" if passed == total else "badc"}"><b>{passed}/{total}</b>pruebas pasan</div>
<div class="card"><b>{len(groups)}</b>grupos</div><div class="card"><b>3</b>clientes simulados</div></div>
<p>Haz clic en cada prueba para ver el comando exacto, lo que se esperaba y lo que pasó de verdad.</p>
{"".join(body)}
<div class="box"><h3>Lo que esta fase NO prueba</h3><ul>
<li><b>La API de Supabase (PostgREST).</b> Aquí se prueban las reglas de la base con los mismos roles (<code>anon</code>, <code>authenticated</code>, <code>service_role</code>), pero falta comprobar en un proyecto real que cada esquema se pueda exponer y consultar con <code>Accept-Profile</code>.</li>
<li><b>Login y Storage reales.</b> Los usuarios se simulan con un <code>auth.users</code> mínimo y el claim <code>sub</code>. Las imágenes viven fuera de la base y no se tocan al borrar un esquema.</li>
<li><b>Rendimiento y muchos clientes.</b> Solo 3 esquemas.</li>
<li><b>El código de la tienda.</b> Aún no recibe el nombre del esquema por variable de entorno.</li></ul></div>
</html>'''
(OUT / "fase0-reporte.html").write_text(page)
print(f"{passed}/{total} pruebas pasan")
for r in results:
    if not r["ok"]:
        print("FALLA:", r["name"], "->", r["got"])
sys.exit(0 if passed == total else 1)
