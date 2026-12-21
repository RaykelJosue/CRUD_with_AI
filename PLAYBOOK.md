# PLAYBOOK.md

Guía por fases para construir el CRUD, indicando qué pedir a la IA y cuándo la fase está terminada.

| Fase | Pídele a la IA | Terminada cuando |
| --- | --- | --- |
| 0. Gobierno | «Responde con una frase de prueba» | Se ve una traza en Langfuse con Privacy Mode activo. |
| Al abrir sesión | «Consulta Engram antes de tocar código» | Recupera la sesión y las decisiones anteriores. |
| Al cerrar sesión | «Guarda el resumen en Engram» | El resumen se ve en `engram tui`. |
| 1. Plan | «Lee AGENTS.md y propón plan, estructura y ramas `feature/*` sin escribir código» | Plan aprobado. |
| 2. Datos | «Crea la migración de usuarios con soft delete, RLS y permisos mínimos» | `supabase db push` sin errores. |
| 3. API | «Escribe primero los tests de los endpoints y luego las funciones» | Tests en verde en local. |
| 4. Vista | «Crea una vista simple para el CRUD consumiendo `/api`» | CRUD probado en `vercel dev`. |
| 5. Errores | «Integra Sentry en web y `/api` sin datos personales» | Un error de prueba 500 aparece sin PII. |
| 6. CI/CD | «Configura el workflow: tests y, solo si pasan, deploy» | Deploy desde `main` en verde y bloqueo en rojo probado. |
| 7. Revisión | «Busca secretos expuestos, borrados físicos y casos sin test» | Hallazgos corregidos. |
