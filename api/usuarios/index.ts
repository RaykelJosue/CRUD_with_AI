import { json, leerCuerpoJson, respuestaError } from '../../lib/http.js';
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
  async function GET(): Promise<Response> {
    try {
      const usuarios = await servicio.listar();
      return json({ data: usuarios }, 200);
    } catch (error) {
      return respuestaError(error);
    }
  }

  async function POST(request: Request): Promise<Response> {
    try {
      const cuerpo = await leerCuerpoJson(request);
      const usuario = await servicio.crear(cuerpo);
      return json({ data: usuario }, 201);
    } catch (error) {
      return respuestaError(error);
    }
  }

  return { GET, POST };
}

export function GET(): Promise<Response> {
  return crearHandlersIndex(obtenerServicio()).GET();
}

export function POST(request: Request): Promise<Response> {
  return crearHandlersIndex(obtenerServicio()).POST(request);
}
