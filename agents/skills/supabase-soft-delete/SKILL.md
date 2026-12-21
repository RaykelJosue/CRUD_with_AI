---
name: supabase-soft-delete
description: Usar al crear o cambiar tablas y consultas de usuarios en Supabase. Garantiza borrado lógico con la columna eliminado_en, RLS y permisos mínimos, sin borrados físicos.
---

# Skill: supabase-soft-delete

## Cuándo usar

- Al crear o modificar la tabla de usuarios y sus consultas en Supabase.
- Al escribir migraciones, políticas RLS o GRANTs para usuarios.

## Reglas

1. Todo cambio de esquema se crea con `supabase migration new <nombre>`.
2. Activar RLS y conceder con `GRANT` explícito solo los permisos que la API necesita, sin permiso de `DELETE` físico.
3. Toda lectura de usuarios excluye los registros donde `eliminado_en` tenga valor.
4. Eliminar solo actualiza `eliminado_en` con la fecha actual; nunca borrar filas físicamente.
5. Mantener separados `estatus` (activo / no activo) y `eliminado_en`.
6. Aplicar los cambios con `supabase db push` y confirmar el resultado.
