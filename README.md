# CRUD de Usuarios con IA (Oplesk)

- **Repositorio:** https://github.com/RaykelJosue/CRUD_with_AI
- **App en producción (Vercel):** https://crud-with-ai.vercel.app
- **Última ejecución CI/CD en verde:** https://github.com/RaykelJosue/CRUD_with_AI/actions/runs/51240094058


---

## 1. OpenRouter: Guardrail, Preset, Redacción `[EMAIL]` y Logs
![Guardrail configurado en OpenRouter](docs/evidencias/01-guardrail.png)
![Preset oplesk-crud en OpenRouter](docs/evidencias/02-preset.png)
![Bloqueo de modelo no permitido](docs/evidencias/03.1-bloqueo-modelo.png)
![Rechazo del Guardrail](docs/evidencias/03.2-rechazo.png)
![Redacción de correo como EMAIL](docs/evidencias/04-redaccion-email.png)
![Logs de OpenRouter con proveedor DeepInfra](docs/evidencias/06-logs-openrouter.png)

## 2. Proyecto conectado por CLI y variables en Vercel
![CLIs vinculados: GitHub, Supabase y Vercel](docs/evidencias/07-clis-vinculados.png)
![Variables de entorno en Vercel sin exponer secretos](docs/evidencias/08-vercel-env.png)

## 3. CRUD en Vercel y Soft Delete en Supabase
![Usuario no activo visible y error 409 por correo repetido](docs/evidencias/10-crud-no-activo-correo-409.png)
![Soft delete en web (204 No Content)](docs/evidencias/11-web-soft-delete-204.png)
![Soft delete en Supabase con eliminado_en lleno](docs/evidencias/12-supabase-eliminado-en.png)

## 4. CI/CD en GitHub Actions (Verde y Rojo)
### Tests locales (fase `feature/api-usuarios`, previo a la auditoría final)
> Los tests añadidos en la auditoría final (43 unitarios + 27 de API) se reflejan en la ejecución `#33` de GitHub Actions en verde.

![Lint, typecheck y tests unitarios en local](docs/evidencias/09.1-tests-locales-lint-typecheck.png)
![Tests unitarios y de API completos en local](docs/evidencias/09.2-tests-locales-unit-api.png)

### Ejecuciones en GitHub Actions
![Deploy bloqueado en rojo cuando falla un test](docs/evidencias/13-ci-rojo-deploy-bloqueado.png)
![Pipeline en verde - Run #33 en main](docs/evidencias/14-ci-verde-run-33.png)

## 5. GitFlow: Ramas, Pull Requests y Tags
![Ramas de GitFlow en GitHub](docs/evidencias/15-gitflow-ramas.png)
![Regla de protección de rama 1](docs/evidencias/16.1-branch-rules-1.png)
![Regla de protección de rama 2](docs/evidencias/16.2-branch-rules-2.png)
![Pull Request de release v1.0.0](docs/evidencias/17-pr-release-v1-0-0.png)
![Tags v1.0.0 y v1.0.1 en GitHub](docs/evidencias/18-gitflow-tags-v1-0-0-v1-0-1.png)

## 6. Memoria persistente con Engram
![Decisiones guardadas en engram tui](docs/evidencias/20-engram-tui.jpg)
![Llamadas a Engram al abrir sesión nueva](docs/evidencias/21.1-engram-recuperacion-llamadas.png)
![Resumen recuperado desde Engram](docs/evidencias/21.2-engram-recuperacion-resumen.png)

## 7. Observabilidad con Langfuse
![Langfuse Home - Trazas y sesiones](docs/evidencias/22.1-langfuse-home-trazas.png)
![Langfuse Home - Costos y tokens por modelo](docs/evidencias/22.2-langfuse-home-costos-tokens.png)
![Langfuse Home - Coste total](docs/evidencias/22.3-langfuse-home-costo-total.png)
![Langfuse Home - Latencia p95](docs/evidencias/22.4-langfuse-home-latencia-p95.png)

**Detalle de las sesiones iniciales (20 de diciembre):**
![Langfuse - Duración por sesión](docs/evidencias/05.1-observabilidad-langfuse-duracion.png)
![Langfuse - Costos por sesión](docs/evidencias/05.2-observabilidad-langfuse-costos.png)

| Pregunta | Respuesta |
| :--- | :--- |
| **¿Cuántas peticiones hiciste y con qué modelo?** | **114 peticiones** (`114 traces`, `343 observaciones` en `2 sesiones`) con **`deepseek/deepseek-v4.1-flash-1017`** vía OpenRouter. |
| **¿Cuántos tokens consumiste y cuál fue el coste total?** | Coste total de **`$0.087629` (~$0.09 USD)**, con picos de entrada de ~3.6M, ~2.5M y ~2.6M *input tokens* (una fracción mínima fue *output*). |
| **¿Cuál fue la petición más cara o más lenta? ¿Por qué?** | La más lenta alcanzó **`12.93s` en p95** (`~55s` en el pico inicial de la madrugada del 22 de dic.) y la más cara correspondió al bloque final (~`$0.04`), por acumulación de contexto (*input tokens*) y reintentos entre proveedores (`DeepInfra` / `Cohere`). |
| **¿Qué cambiarías para gastar menos?** | Acortar y limpiar el contexto en cada prompt, dividir tareas grandes en sesiones cortas y mantener un modelo económico tipo *flash* para ediciones mecánicas. |

## 8. Errores con Sentry y Hotfix (`v1.0.1`)
![Error 500 capturado en Sentry](docs/evidencias/19.1-sentry-error-500.png)
![Detalle del error en Sentry sin datos personales](docs/evidencias/19.2-sentry-error-500-detalle.png)

## 9. Herdr (Escritorio y Móvil)
![Herdr Desktop](docs/evidencias/23.1-herdr-desktop.png)
![Herdr Mobile](docs/evidencias/23.2-herdr-mobile.jpg)