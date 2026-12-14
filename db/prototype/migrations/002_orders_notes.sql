-- Migración de ejemplo: nota interna en los pedidos.
alter table __SCHEMA__.orders add column notes text not null default '';
