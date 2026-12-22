import { json } from '../../lib/http.js';
import { obtenerEnvironment, obtenerRelease } from '../../lib/observabilidad/sentry.js';

/**
 * Configuración pública mínima para el cliente.
 * Solo expone el DSN si SENTRY_DSN_PUBLICO está definido (los DSN son públicos,
 * pero no se guardan en el repositorio). Sin DSN, el navegador no inicializa Sentry.
 */
export function GET(): Response {
  return json(
    {
      dsn: process.env.SENTRY_DSN_PUBLICO ?? null,
      environment: obtenerEnvironment(),
      release: obtenerRelease(),
    },
    200,
  );
}
