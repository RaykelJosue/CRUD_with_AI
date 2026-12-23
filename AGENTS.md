# AGENTS.md

Reglas y contexto para agentes de IA (y personas) que trabajen en este proyecto.

## Stack

- **Vercel Functions** (`/api`, TypeScript): backend serverless. Un archivo por recurso, un handler por método HTTP.
- **Supabase (Postgres)**: base de datos, migraciones, RLS.
- **Vitest**: pruebas unitarias y de API (`test:unit`, `test:api`).
- **ESLint**: estilo y calidad de código.
- **GitHub Actions**: CI/CD (tests y deploy).
- **Sentry**: reporte de errores en web y en `/api`.

## Comandos

```bash
npm run lint        # ESLint sobre todo el proyecto
npm run typecheck   # comprobación de tipos con tsc --noEmit
npm run test:unit   # pruebas unitarias (Vitest)
npm run test:api    # pruebas de endpoints (Vitest)
vercel dev          # servidor local con funciones de /api
```

## Skills disponibles

Antes de tocar una tarea, lee la skill correspondiente:

- `agents/skills/supabase-soft-delete/SKILL.md` — al crear o cambiar tablas y consultas de usuarios en Supabase.
- `agents/skills/vercel-functions/SKILL.md` — al crear o modificar endpoints en `/api`.
- `agents/skills/tests-y-ci/SKILL.md` — antes de terminar una tarea o al tocar el workflow de GitHub Actions.

## Reglas obligatorias

### Borrado lógico (soft delete)

- Eliminar es **soft delete**: se usa la columna `eliminado_en` (vacía = visible).
- **Nunca** usar `DELETE` ni `.delete()` sobre la tabla de usuarios.
- **No activo** (campo `estatus`) y **eliminado** (`eliminado_en`) son cosas distintas: no se mezclan.

### Secretos y Supabase

- La clave secreta de Supabase (`SUPABASE_SECRET_KEY`, formato `sb_secret_...`) se usa **solo en el servidor** desde variables de entorno.
- El navegador **nunca** habla directo con Supabase.
- **No leer ni imprimir** archivos `.env` ni `.env.*`.

### Datos

- Solo datos ficticios.
- Si ves `[EMAIL]`, **no lo copies** al código: es un dato redactado.
- Los correos de prueba en los tests se generan por partes (no como literal completo).

### Migraciones

- Todo cambio de esquema va en una **migración nueva**: `supabase migration new <nombre>`.
- No se editan migraciones ya aplicadas.

### Engram (memoria persistente) — obligatorio

- **Al abrir sesión**: llamar a `mem_context` (y `mem_search` si hace falta) antes de tocar código.
- **Durante la sesión**: guardar cada decisión con `mem_save`.
- **Antes de cerrar sesión**: llamar a `mem_session_summary` con objetivo, hallazgos, lo hecho y siguientes pasos.

### Sentry

- Reportar **solo errores inesperados (500)**; no validaciones (400/404).
- `sendDefaultPii` desactivado.
- `beforeSend` filtra correos y elimina cuerpos de petición.
- Marcar `environment` y `release` en los eventos.
- En serverless: `await Sentry.flush(2000)` antes de responder.
- Los tests **no** envían eventos a Sentry.

### GitFlow

- Trabajar en ramas `feature/*` creadas desde `develop`.
- **Nunca** hacer commit directo en `main` ni en `develop`.
- **No borrar** ramas al unir Pull Requests.

### Cierre de tareas

- Antes de dar una tarea por terminada: ejecutar `npm run lint`, `npm run typecheck`, `npm run test:unit` y `npm run test:api`, y mostrar el resultado.
- No desactivar ni borrar tests para que pase el CI.
- Preguntar antes de añadir dependencias.
