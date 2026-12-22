-- Migración: crear_usuarios
-- Tabla de usuarios con soft delete (eliminado_en), estatus y auditoría.
-- Borrado lógico: nunca se elimina físicamente; se marca eliminado_en.

create table public.usuarios (
  id             uuid        primary key default gen_random_uuid(),
  correo         text        not null,
  nombre         text        not null,
  pais           text        not null,
  estatus        text        not null default 'Activo',
  eliminado_en   timestamptz,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),

  constraint usuarios_estatus_check
    check (estatus in ('Activo', 'No activo')),
  constraint usuarios_correo_formato_check
    check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint usuarios_correo_normalizado_check
    check (correo = lower(btrim(correo))),
  constraint usuarios_correo_no_vacio_check
    check (length(btrim(correo)) > 0),
  constraint usuarios_nombre_check
    check (length(btrim(nombre)) > 0),
  constraint usuarios_pais_check
    check (length(btrim(pais)) > 0)
);

-- Unicidad de correo sobre TODAS las filas (incluye usuarios eliminados).
-- Crear con un correo de un usuario eliminado devuelve 409 (no se reutiliza).
create unique index usuarios_correo_uidx on public.usuarios (correo);

-- Índice para lecturas de usuarios visibles (eliminado_en IS NULL).
create index usuarios_visibles_idx on public.usuarios (creado_en) where eliminado_en is null;

-- Trigger de auditoría: actualiza actualizado_en en cada UPDATE.
create or replace function public.set_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en = pg_catalog.now();
  return new;
end;
$$;

create trigger usuarios_set_actualizado_en
  before update on public.usuarios
  for each row execute function public.set_actualizado_en();

-- Seguridad: RLS activado sin políticas para anon/authenticated (denegado por defecto).
alter table public.usuarios enable row level security;

-- Revocar privilegios por defecto a los roles de la Data API (incluido public).
revoke all on table public.usuarios from public, anon, authenticated, service_role;

-- Solo el rol de servidor, solo lo necesario, SIN DELETE físico.
grant select, insert, update on table public.usuarios to service_role;
