import type { SupabaseClient } from '@supabase/supabase-js';
import { ErrorConflictoUnico } from '../errores.js';
import type {
  EntradaActualizar,
  EntradaCrear,
  RepositorioUsuarios,
  Usuario,
  UsuarioExistente,
} from './tipos.js';

const COLUMNAS = 'id, correo, nombre, pais, estatus, creado_en, actualizado_en';

function esViolacionUnica(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  );
}

export function crearRepositorioSupabase(cliente: SupabaseClient): RepositorioUsuarios {
  return {
    async listarVisibles(): Promise<Usuario[]> {
      const { data, error } = await cliente
        .from('usuarios')
        .select(COLUMNAS)
        .is('eliminado_en', null)
        .order('creado_en', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Usuario[];
    },

    async obtenerVisiblePorId(id: string): Promise<Usuario | null> {
      const { data, error } = await cliente
        .from('usuarios')
        .select(COLUMNAS)
        .eq('id', id)
        .is('eliminado_en', null)
        .maybeSingle();
      if (error) throw error;
      return (data as Usuario | null) ?? null;
    },

    async buscarPorCorreo(correo: string): Promise<UsuarioExistente | null> {
      const { data, error } = await cliente
        .from('usuarios')
        .select('id, eliminado_en')
        .eq('correo', correo)
        .maybeSingle();
      if (error) throw error;
      return (data as UsuarioExistente | null) ?? null;
    },

    async crear(entrada: EntradaCrear): Promise<Usuario> {
      const { data, error } = await cliente
        .from('usuarios')
        .insert({
          correo: entrada.correo,
          nombre: entrada.nombre,
          pais: entrada.pais,
          estatus: entrada.estatus,
        })
        .select(COLUMNAS)
        .single();
      if (error) {
        if (esViolacionUnica(error)) throw new ErrorConflictoUnico('correo duplicado');
        throw error;
      }
      return data as Usuario;
    },

    async actualizar(id: string, cambios: EntradaActualizar): Promise<Usuario | null> {
      const { data, error } = await cliente
        .from('usuarios')
        .update(cambios)
        .eq('id', id)
        .is('eliminado_en', null)
        .select(COLUMNAS)
        .maybeSingle();
      if (error) {
        if (esViolacionUnica(error)) throw new ErrorConflictoUnico('correo duplicado');
        throw error;
      }
      return (data as Usuario | null) ?? null;
    },

    async marcarEliminado(id: string): Promise<boolean> {
      const { data, error } = await cliente
        .from('usuarios')
        .update({ eliminado_en: new Date().toISOString() })
        .eq('id', id)
        .is('eliminado_en', null)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
  };
}
