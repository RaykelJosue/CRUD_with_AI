import * as Sentry from '@sentry/node';
import type { Breadcrumb, ErrorEvent } from '@sentry/node';

/**
 * Observabilidad del servidor (funciones serverless de /api).
 * Reglas: solo errores inesperados, sin PII, deshabilitado en tests y sin DSN.
 */

const REGEX_CORREO = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const HEADERS_SENSIBLES = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
]);

type EstadoSentry = 'sin-iniciar' | 'activo' | 'deshabilitado';

let estado: EstadoSentry = 'sin-iniciar';

export function obtenerEnvironment(): string {
  return process.env.SENTRY_ENVIRONMENT || process.env.VERCEL_ENV || 'development';
}

export function obtenerRelease(): string {
  return process.env.APP_RELEASE || '1.0.0';
}

/** En tests o sin SENTRY_DSN no se inicializa ni se envía nada. */
export function sentryDeshabilitado(): boolean {
  return (
    process.env.NODE_ENV === 'test' ||
    'VITEST' in process.env ||
    !process.env.SENTRY_DSN
  );
}

function redactarCorreos(texto: string): string {
  return texto.replace(REGEX_CORREO, '[correo redactado]');
}

function redactarValor(valor: unknown, profundidad = 0): unknown {
  if (profundidad > 5) {
    return '[redactado]';
  }
  if (typeof valor === 'string') {
    return redactarCorreos(valor);
  }
  if (Array.isArray(valor)) {
    return valor.map((elemento) => redactarValor(elemento, profundidad + 1));
  }
  if (valor !== null && typeof valor === 'object') {
    const salida: Record<string, unknown> = {};
    for (const [clave, contenido] of Object.entries(valor as Record<string, unknown>)) {
      salida[clave] = redactarValor(contenido, profundidad + 1);
    }
    return salida;
  }
  return valor;
}

function redactarHeaders(headers: Record<string, string>): void {
  for (const clave of Object.keys(headers)) {
    if (HEADERS_SENSIBLES.has(clave.toLowerCase())) {
      delete headers[clave];
    }
  }
}

function redactarBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  if (breadcrumb.message) {
    breadcrumb.message = redactarCorreos(breadcrumb.message);
  }
  if (breadcrumb.data) {
    breadcrumb.data = redactarValor(breadcrumb.data) as Record<string, unknown>;
  }
  return breadcrumb;
}

/** Elimina/redacta correos, headers sensibles y cuerpos de petición. */
function redactarEvento(event: ErrorEvent): ErrorEvent {
  if (event.message) {
    event.message = redactarCorreos(event.message);
  }
  if (event.logentry?.message) {
    event.logentry.message = redactarCorreos(event.logentry.message);
  }
  if (event.transaction) {
    event.transaction = redactarCorreos(event.transaction);
  }
  if (event.exception?.values) {
    for (const excepcion of event.exception.values) {
      if (excepcion.value) {
        excepcion.value = redactarCorreos(excepcion.value);
      }
    }
  }
  if (event.request) {
    delete event.request.data;
    if (event.request.headers) {
      redactarHeaders(event.request.headers);
    }
    if (event.request.url) {
      event.request.url = redactarCorreos(event.request.url);
    }
    if (event.request.query_string) {
      event.request.query_string = redactarValor(
        event.request.query_string,
      ) as typeof event.request.query_string;
    }
    if (event.request.cookies) {
      delete event.request.cookies;
    }
  }
  if (event.user) {
    delete event.user.email;
    delete event.user.ip_address;
  }
  if (event.extra) {
    event.extra = redactarValor(event.extra) as typeof event.extra;
  }
  if (event.contexts) {
    event.contexts = redactarValor(event.contexts) as typeof event.contexts;
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map(redactarBreadcrumb);
  }
  return event;
}

/** Inicializa Sentry una sola vez. Devuelve true solo si quedó activo. */
export function iniciarSentry(): boolean {
  if (estado === 'activo') {
    return true;
  }
  if (estado === 'deshabilitado' || sentryDeshabilitado()) {
    estado = 'deshabilitado';
    return false;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: obtenerEnvironment(),
    release: obtenerRelease(),
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend(event) {
      return redactarEvento(event);
    },
  });

  estado = 'activo';
  return true;
}

/**
 * Reporta un fallo inesperado (500) y espera a que el evento salga antes de
 * responder: Vercel congela la función al devolver la respuesta.
 * Nunca lanza ni bloquea la respuesta si Sentry falla.
 */
export async function reportarErrorInesperado(
  error: unknown,
  contexto?: Record<string, unknown>,
): Promise<void> {
  if (!iniciarSentry()) {
    return;
  }
  try {
    Sentry.captureException(error, contexto ? { extra: contexto } : undefined);
    await Sentry.flush(2000);
  } catch {
    // La observabilidad nunca debe romper la respuesta HTTP.
  }
}
