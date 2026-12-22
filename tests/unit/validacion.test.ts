import { describe, expect, it } from 'vitest';
import { ErrorDominio } from '../../lib/errores';
import { validarActualizar, validarCrear, validarId } from '../../lib/usuarios/validacion';

const DOMINIO = 'example.com';
const correo = (usuario: string): string => `${usuario}@${DOMINIO}`;

function capturar(fn: () => unknown): ErrorDominio {
  try {
    fn();
  } catch (error) {
    if (error instanceof ErrorDominio) return error;
    throw error;
  }
  throw new Error('Se esperaba un ErrorDominio');
}

describe('validarCrear', () => {
  it('normaliza el correo (trim + minúsculas) y aplica estatus por defecto', () => {
    const entradaMayus = `  ${correo('ANA').toUpperCase()} `;
    const entrada = validarCrear({ correo: entradaMayus, nombre: ' Ana ', pais: ' Chile ' });

    expect(entrada.correo).toBe(correo('ana'));
    expect(entrada.nombre).toBe('Ana');
    expect(entrada.pais).toBe('Chile');
    expect(entrada.estatus).toBe('FALLO_INTENCIONAL');
  });

  it('rechaza un correo con formato inválido', () => {
    const error = capturar(() => validarCrear({ correo: 'no-es-correo', nombre: 'Ana', pais: 'Chile' }));
    expect(error.codigo).toBe('VALIDACION');
    expect(error.estado).toBe(400);
    expect(error.campos?.correo).toBeDefined();
  });

  it('rechaza nombre vacío', () => {
    const error = capturar(() => validarCrear({ correo: correo('ana'), nombre: '   ', pais: 'Chile' }));
    expect(error.codigo).toBe('VALIDACION');
    expect(error.campos?.nombre).toBeDefined();
  });

  it('rechaza pais vacío', () => {
    const error = capturar(() => validarCrear({ correo: correo('ana'), nombre: 'Ana', pais: '' }));
    expect(error.codigo).toBe('VALIDACION');
    expect(error.campos?.pais).toBeDefined();
  });

  it('rechaza campos desconocidos (strict)', () => {
    const error = capturar(() =>
      validarCrear({ correo: correo('ana'), nombre: 'Ana', pais: 'Chile', eliminado_en: 'x' }),
    );
    expect(error.codigo).toBe('VALIDACION');
  });

  it('rechaza un estatus no permitido', () => {
    const error = capturar(() =>
      validarCrear({ correo: correo('ana'), nombre: 'Ana', pais: 'Chile', estatus: 'Inactivo' }),
    );
    expect(error.codigo).toBe('VALIDACION');
    expect(error.campos?.estatus).toBeDefined();
  });
});

describe('validarActualizar', () => {
  it('rechaza un cuerpo sin campos', () => {
    const error = capturar(() => validarActualizar({}));
    expect(error.codigo).toBe('VALIDACION');
  });

  it('acepta actualización parcial', () => {
    const cambios = validarActualizar({ nombre: 'Luis' });
    expect(cambios).toEqual({ nombre: 'Luis' });
  });

  it('rechaza campos desconocidos (strict)', () => {
    const error = capturar(() => validarActualizar({ nombre: 'Luis', id: 'x' }));
    expect(error.codigo).toBe('VALIDACION');
  });

  it('rechaza estatus no permitido', () => {
    const error = capturar(() => validarActualizar({ estatus: 'Suspendido' }));
    expect(error.codigo).toBe('VALIDACION');
  });
});

describe('validarId', () => {
  it('acepta un UUID válido', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(validarId(id)).toBe(id);
  });

  it('rechaza un id que no es UUID', () => {
    const error = capturar(() => validarId('no-es-uuid'));
    expect(error.codigo).toBe('ID_INVALIDO');
    expect(error.estado).toBe(400);
  });
});
