import { ErrorConflictoUnico } from '../../lib/errores';
import type {
  EntradaActualizar,
  EntradaCrear,
  RepositorioUsuarios,
  Usuario,
  UsuarioExistente,
} from '../../lib/usuarios/tipos';

export interface FilaFake extends Usuario {
  eliminado_en: string | null;
}

export interface RepoFake extends RepositorioUsuarios {
  filas: FilaFake[];
}

function aUsuario(fila: FilaFake): Usuario {
  return {
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    pais: fila.pais,
    estatus: fila.estatus,
    creado_en: fila.creado_en,
    actualizado_en: fila.actualizado_en,
  };
}

export function crearRepoFake(inicial: FilaFake[] = []): RepoFake {
  const filas: FilaFake[] = inicial.map((f) => ({ ...f }));
  let secuencia = filas.length;

  function nuevoId(): string {
    secuencia += 1;
    return `00000000-0000-4000-8000-${String(secuencia).padStart(12, '0')}`;
  }

  return {
    filas,
    async listarVisibles() {
      return filas
        .filter((f) => f.eliminado_en === null)
        .sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1))
        .map(aUsuario);
    },
    async obtenerVisiblePorId(id: string) {
      const fila = filas.find((f) => f.id === id && f.eliminado_en === null);
      return fila ? aUsuario(fila) : null;
    },
    async buscarPorCorreo(correo: string): Promise<UsuarioExistente | null> {
      const fila = filas.find((f) => f.correo === correo);
      return fila ? { id: fila.id, eliminado_en: fila.eliminado_en } : null;
    },
    async crear(entrada: EntradaCrear) {
      if (filas.some((f) => f.correo === entrada.correo)) {
        throw new ErrorConflictoUnico('correo duplicado');
      }
      const ahora = new Date().toISOString();
      const fila: FilaFake = {
        id: nuevoId(),
        correo: entrada.correo,
        nombre: entrada.nombre,
        pais: entrada.pais,
        estatus: entrada.estatus,
        eliminado_en: null,
        creado_en: ahora,
        actualizado_en: ahora,
      };
      filas.push(fila);
      return aUsuario(fila);
    },
    async actualizar(id: string, cambios: EntradaActualizar) {
      const fila = filas.find((f) => f.id === id && f.eliminado_en === null);
      if (!fila) return null;
      if (cambios.correo && filas.some((f) => f.id !== id && f.correo === cambios.correo)) {
        throw new ErrorConflictoUnico('correo duplicado');
      }
      if (cambios.correo !== undefined) fila.correo = cambios.correo;
      if (cambios.nombre !== undefined) fila.nombre = cambios.nombre;
      if (cambios.pais !== undefined) fila.pais = cambios.pais;
      if (cambios.estatus !== undefined) fila.estatus = cambios.estatus;
      fila.actualizado_en = new Date().toISOString();
      return aUsuario(fila);
    },
    async marcarEliminado(id: string) {
      const fila = filas.find((f) => f.id === id && f.eliminado_en === null);
      if (!fila) return false;
      fila.eliminado_en = new Date().toISOString();
      fila.actualizado_en = fila.eliminado_en;
      return true;
    },
  };
}
