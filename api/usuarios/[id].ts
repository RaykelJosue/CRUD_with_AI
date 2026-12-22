import { json, leerCuerpoJson, respuestaError, sinContenido } from '../../lib/http.js';
import { ErrorDominio } from '../../lib/errores.js';
import { reportarErrorInesperado } from '../../lib/observabilidad/sentry.js';
import { crearRepositorioSupabase } from '../../lib/usuarios/repositorio.js';
import { crearServicioUsuarios, type ServicioUsuarios } from '../../lib/usuarios/servicio.js';
import { validarId } from '../../lib/usuarios/validacion.js';
import { crearClienteSupabase } from '../../lib/supabase/cliente.js';

let servicioPorDefecto: ServicioUsuarios | null = null;

function obtenerServicio(): ServicioUsuarios {
  if (!servicioPorDefecto) {
    servicioPorDefecto = crearServicioUsuarios(crearRepositorioSupabase(crearClienteSupabase()));
  }
  return servicioPorDefecto;
}

/** Extrae el :id del pathname (Web API, fuera de Next.js) y lo valida como UUID. */
function extraerId(request: Request): string {
  const { pathname } = new URL(request.url);
  const segmentos = pathname.split('/').filter(Boolean);
  const id = segmentos[segmentos.length - 1] ?? '';
  return validarId(id);
}

export function crearHandlersUsuario(servicio: ServicioUsuarios) {
  async function GET(request: Request): Promise<Response> {
    try {
      const id = extraerId(request);
      return json({ data: await servicio.obtener(id) }, 200);
    } catch (error) {
      if (!(error instanceof ErrorDominio)) {
        await reportarErrorInesperado(error, { metodo: 'GET', ruta: '/api/usuarios/:id' });
      }
      return respuestaError(error);
    }
  }

  async function PATCH(request: Request): Promise<Response> {
    try {
      const id = extraerId(request);
      const cuerpo = await leerCuerpoJson(request);
      return json({ data: await servicio.actualizar(id, cuerpo) }, 200);
    } catch (error) {
      if (!(error instanceof ErrorDominio)) {
        await reportarErrorInesperado(error, { metodo: 'PATCH', ruta: '/api/usuarios/:id' });
      }
      return respuestaError(error);
    }
  }

  async function DELETE(request: Request): Promise<Response> {
    try {
      const id = extraerId(request);
      await servicio.eliminar(id);
      return sinContenido();
    } catch (error) {
      if (!(error instanceof ErrorDominio)) {
        await reportarErrorInesperado(error, { metodo: 'DELETE', ruta: '/api/usuarios/:id' });
      }
      return respuestaError(error);
    }
  }

  return { GET, PATCH, DELETE };
}

export function GET(request: Request): Promise<Response> {
  return crearHandlersUsuario(obtenerServicio()).GET(request);
}

export function PATCH(request: Request): Promise<Response> {
  return crearHandlersUsuario(obtenerServicio()).PATCH(request);
}

export function DELETE(request: Request): Promise<Response> {
  return crearHandlersUsuario(obtenerServicio()).DELETE(request);
}
