---
name: vercel-functions
description: Usar al crear o modificar endpoints en /api. Define la estructura por recurso, la validación en servidor, los códigos HTTP correctos, la separación de lógica y el reporte seguro de errores en Sentry.
---

# Skill: vercel-functions

## Cuándo usar

- Al crear o modificar endpoints dentro de `/api`.
- Al integrar validación, manejo de errores o Sentry en las funciones.

## Reglas

1. Un archivo por recurso dentro de `/api` (por ejemplo `api/users/[id].ts`), exportando un handler por método HTTP (`GET`, `POST`, `PATCH`, `DELETE`) que reciba `Request` y devuelva `Response`.
2. Validar toda entrada en el servidor y devolver los códigos HTTP correctos (200, 201, 204, 400, 404, 409, 500).
3. Separar la lógica de negocio y el acceso a datos fuera de `/api` para poder probarlos sin tocar la base de datos real.
4. No devolver errores internos, trazas internas ni claves al cliente.
5. Capturar solo errores inesperados (500) en Sentry sin datos personales y ejecutar `await Sentry.flush(2000)` antes de responder.
