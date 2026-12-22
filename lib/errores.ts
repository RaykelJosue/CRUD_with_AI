export type CodigoError =
  | 'VALIDACION'
  | 'CUERPO_INVALIDO'
  | 'ID_INVALIDO'
  | 'NO_ENCONTRADO'
  | 'CORREO_YA_REGISTRADO'
  | 'CORREO_USUARIO_ELIMINADO'
  | 'ERROR_INTERNO';

export class ErrorDominio extends Error {
  readonly codigo: CodigoError;
  readonly estado: number;
  readonly campos?: Record<string, string>;

  constructor(codigo: CodigoError, estado: number, mensaje: string, campos?: Record<string, string>) {
    super(mensaje);
    this.name = 'ErrorDominio';
    this.codigo = codigo;
    this.estado = estado;
    this.campos = campos;
  }
}

/**
 * Error interno del repositorio ante una violación del índice único (23505).
 * El servicio lo traduce a un conflicto de dominio con el mensaje correcto.
 */
export class ErrorConflictoUnico extends Error {
  constructor(mensaje = 'Conflicto de unicidad') {
    super(mensaje);
    this.name = 'ErrorConflictoUnico';
  }
}

export function errorValidacion(campos: Record<string, string>): ErrorDominio {
  return new ErrorDominio('VALIDACION', 400, 'Datos inválidos.', campos);
}

export function errorCuerpoInvalido(mensaje = 'Cuerpo de la solicitud inválido.'): ErrorDominio {
  return new ErrorDominio('CUERPO_INVALIDO', 400, mensaje);
}

export function errorIdInvalido(): ErrorDominio {
  return new ErrorDominio('ID_INVALIDO', 400, 'Identificador inválido.');
}

export function errorNoEncontrado(): ErrorDominio {
  return new ErrorDominio('NO_ENCONTRADO', 404, 'Usuario no encontrado.');
}

export function errorCorreoYaRegistrado(): ErrorDominio {
  return new ErrorDominio('CORREO_YA_REGISTRADO', 409, 'El correo ya está registrado.');
}

export function errorCorreoEliminado(): ErrorDominio {
  return new ErrorDominio(
    'CORREO_USUARIO_ELIMINADO',
    409,
    'El correo pertenece a un usuario eliminado.',
  );
}
