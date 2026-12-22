import {
  ErrorConflictoUnico,
  errorCorreoEliminado,
  errorCorreoYaRegistrado,
  errorNoEncontrado,
} from '../errores.js';
import type { RepositorioUsuarios, Usuario } from './tipos.js';
import { validarActualizar, validarCrear, validarId } from './validacion.js';

export function crearServicioUsuarios(repo: RepositorioUsuarios) {
  return {
    async listar(): Promise<Usuario[]> {
      return repo.listarVisibles();
    },

    async obtener(id: string): Promise<Usuario> {
      const idValido = validarId(id);
      const usuario = await repo.obtenerVisiblePorId(idValido);
      if (!usuario) throw errorNoEncontrado();
      return usuario;
    },

    async crear(datos: unknown): Promise<Usuario> {
      const entrada = validarCrear(datos);

      const existente = await repo.buscarPorCorreo(entrada.correo);
      if (existente) {
        if (existente.eliminado_en === null) throw errorCorreoYaRegistrado();
        throw errorCorreoEliminado();
      }

      try {
        return await repo.crear(entrada);
      } catch (error) {
        if (error instanceof ErrorConflictoUnico) {
          const carrera = await repo.buscarPorCorreo(entrada.correo);
          if (carrera && carrera.eliminado_en !== null) throw errorCorreoEliminado();
          throw errorCorreoYaRegistrado();
        }
        throw error;
      }
    },

    async actualizar(id: string, datos: unknown): Promise<Usuario> {
      const idValido = validarId(id);

      // Existencia primero (404) para no filtrar información de correos.
      const actual = await repo.obtenerVisiblePorId(idValido);
      if (!actual) throw errorNoEncontrado();

      const cambios = validarActualizar(datos);

      if (cambios.correo && cambios.correo !== actual.correo) {
        const existente = await repo.buscarPorCorreo(cambios.correo);
        if (existente && existente.id !== idValido) {
          if (existente.eliminado_en === null) throw errorCorreoYaRegistrado();
          throw errorCorreoEliminado();
        }
      }

      try {
        const actualizado = await repo.actualizar(idValido, cambios);
        if (!actualizado) throw errorNoEncontrado();
        return actualizado;
      } catch (error) {
        if (error instanceof ErrorConflictoUnico) {
          const carrera = await repo.buscarPorCorreo(cambios.correo ?? actual.correo);
          if (carrera && carrera.eliminado_en !== null) throw errorCorreoEliminado();
          throw errorCorreoYaRegistrado();
        }
        throw error;
      }
    },

    async eliminar(id: string): Promise<void> {
      const idValido = validarId(id);
      const marcado = await repo.marcarEliminado(idValido);
      if (!marcado) throw errorNoEncontrado();
    },
  };
}

export type ServicioUsuarios = ReturnType<typeof crearServicioUsuarios>;
