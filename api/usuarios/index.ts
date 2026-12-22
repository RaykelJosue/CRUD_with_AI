import { json, leerCuerpoJson, respuestaError } from '../../lib/http.js';
import { ErrorDominio } from '../../lib/errores.js';
import { reportarErrorInesperado } from '../../lib/observabilidad/sentry.js';
import { crearRepositorioSupabase } from '../../lib/usuarios/repositorio.js';
import { crearServicioUsuarios, type ServicioUsuarios } from '../../lib/usuarios/servicio.js';
import { crearClienteSupabase } from '../../lib/supabase/cliente.js';

let servicioPorDefecto: ServicioUsuarios | null = null;

function obtenerServicio(): ServicioUsuarios {
  if (!servicioPorDefecto) {
    servicioPorDefecto = crearServicioUsuarios(crearRepositorioSupabase(crearClienteSupabase()));
  }
  return servicioPorDefecto;
}

export function crearHandlersIndex(servicio: ServicioUsuarios) {
  async function GET(request?: Request): Promise<Response> {
    try {
      if (request && new URL(request.url).searchParams.get('probarError500') === '1') {
        throw new Error('Error 500 controlado de prueba para Sentry v1.0.0');
      }
      const usuarios = await servicio.listar();
      return json({ data: usuarios }, 200);
    } catch (error) {
      if (!(error instanceof ErrorDominio)) {
        await reportarErrorInesperado(error, { metodo: 'GET', ruta: '/api/usuarios' });
      }
      return respuestaError(error);
    }
  }

  async function POST(request: Request): Promise<Response> {
    try {
      const cuerpo = await leerCuerpoJson(request);
      const usuario = await servicio.crear(cuerpo);
      return json({ data: usuario }, 201);
    } catch (error) {
      if (!(error instanceof ErrorDominio)) {
        await reportarErrorInesperado(error, { metodo: 'POST', ruta: '/api/usuarios' });
      }
      return respuestaError(error);
    }
  }

  return { GET, POST };
}

export function GET(request?: Request): Promise<Response> {
  return crearHandlersIndex(obtenerServicio()).GET(request);
}

export function POST(request: Request): Promise<Response> {
  return crearHandlersIndex(obtenerServicio()).POST(request);
}
