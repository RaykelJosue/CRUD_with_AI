import { errorCuerpoInvalido, ErrorDominio } from './errores.js';

/** Límite máximo del cuerpo (bytes reales leídos), independiente de Content-Length. */
export const LIMITE_CUERPO_BYTES = 16 * 1024;

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export function sinContenido(): Response {
  return new Response(null, { status: 204 });
}

export function respuestaError(error: unknown): Response {
  if (error instanceof ErrorDominio) {
    const cuerpo: { error: { codigo: string; mensaje: string; campos?: Record<string, string> } } = {
      error: { codigo: error.codigo, mensaje: error.message },
    };
    if (error.campos) {
      cuerpo.error.campos = error.campos;
    }
    return json(cuerpo, error.estado);
  }

  console.error('[api] Error inesperado:', error instanceof Error ? error.name : 'desconocido');
  return json(
    { error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor.' } },
    500,
  );
}

/**
 * Lee y valida el cuerpo JSON. Verifica el tamaño real en bytes del texto leído
 * (no se confía solo en Content-Length) y exige Content-Type application/json.
 */
export async function leerCuerpoJson(request: Request): Promise<unknown> {
  const tipo = request.headers.get('content-type') ?? '';
  if (!tipo.toLowerCase().includes('application/json')) {
    throw errorCuerpoInvalido('El Content-Type debe ser application/json.');
  }

  const texto = await request.text();
  const bytes = new TextEncoder().encode(texto).length;
  if (bytes > LIMITE_CUERPO_BYTES) {
    throw errorCuerpoInvalido('El cuerpo de la solicitud es demasiado grande.');
  }

  try {
    return JSON.parse(texto) as unknown;
  } catch {
    throw errorCuerpoInvalido('El cuerpo no es JSON válido.');
  }
}
