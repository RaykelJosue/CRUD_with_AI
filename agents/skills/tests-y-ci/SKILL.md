---
name: tests-y-ci
description: Usar antes de terminar una tarea o al tocar el workflow de GitHub Actions. Cubre los comandos de verificación, la cobertura de tests y las reglas de CI/CD y GitFlow.
---

# Skill: tests-y-ci

## Cuándo usar

- Antes de dar una tarea por terminada.
- Al modificar el workflow de GitHub Actions o las ramas de integración.

## Reglas

1. Ejecutar `npm run lint`, `npm run typecheck`, `npm run test:unit` y `npm run test:api` antes de dar una tarea por terminada.
2. Cubrir el caso correcto y los casos de error de cada endpoint, además de las validaciones y el soft delete.
3. Los tests no deben usar la base de datos real ni enviar eventos a Sentry.
4. En el workflow de GitHub Actions, el job `deploy` debe depender del job `test` (`needs: test`) y ejecutarse solo al hacer push en `main`.
5. Seguir GitFlow: los Pull Requests van hacia `develop`, salvo `release/*` y `hotfix/*` (que van a `main` y también se integran de vuelta en `develop`), sin borrar ramas.
