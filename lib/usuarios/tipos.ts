export type Estatus = 'Activo' | 'No activo';

export interface Usuario {
  id: string;
  correo: string;
  nombre: string;
  pais: string;
  estatus: Estatus;
  creado_en: string;
  actualizado_en: string;
}

export interface EntradaCrear {
  correo: string;
  nombre: string;
  pais: string;
  estatus: Estatus;
}

export interface EntradaActualizar {
  correo?: string;
  nombre?: string;
  pais?: string;
  estatus?: Estatus;
}

export interface UsuarioExistente {
  id: string;
  eliminado_en: string | null;
}

export interface RepositorioUsuarios {
  listarVisibles(): Promise<Usuario[]>;
  obtenerVisiblePorId(id: string): Promise<Usuario | null>;
  buscarPorCorreo(correo: string): Promise<UsuarioExistente | null>;
  crear(entrada: EntradaCrear): Promise<Usuario>;
  actualizar(id: string, cambios: EntradaActualizar): Promise<Usuario | null>;
  marcarEliminado(id: string): Promise<boolean>;
}
