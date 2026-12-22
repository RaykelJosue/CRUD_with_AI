import { describe, expect, it } from 'vitest';
import { ErrorDominio } from '../../lib/errores';
import { crearServicioUsuarios } from '../../lib/usuarios/servicio';
import { crearRepoFake, type FilaFake } from '../helpers/repoFake';

const DOMINIO = 'example.com';
const correo = (usuario: string): string => `${usuario}@${DOMINIO}`;

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';
const UUID_DEL = '33333333-3333-4333-8333-333333333333';
const UUID_INEXISTENTE = '99999999-9999-4999-8999-999999999999';

function fila(over: Partial<FilaFake>): FilaFake {
  return {
    id: UUID_A,
    correo: correo('ana'),
    nombre: 'Ana',
    pais: 'Chile',
    estatus: 'Activo',
    eliminado_en: null,
    creado_en: '2026-01-01T00:00:00.000Z',
    actualizado_en: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

async function capturar(promesa: Promise<unknown>): Promise<ErrorDominio> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ErrorDominio) return error;
    throw error;
  }
  throw new Error('Se esperaba un ErrorDominio');
}

describe('servicio.listar', () => {
  it('devuelve solo usuarios visibles (excluye eliminados)', async () => {
    const repo = crearRepoFake([
      fila({ id: UUID_A }),
      fila({ id: UUID_DEL, correo: correo('borrado'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
    ]);
    const servicio = crearServicioUsuarios(repo);

    const usuarios = await servicio.listar();

    expect(usuarios).toHaveLength(1);
    expect(usuarios[0]?.id).toBe(UUID_A);
  });
});

describe('servicio.obtener', () => {
  it('devuelve el usuario visible', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake([fila({ id: UUID_A })]));
    const usuario = await servicio.obtener(UUID_A);
    expect(usuario.id).toBe(UUID_A);
  });

  it('lanza NO_ENCONTRADO si no existe', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake([fila({ id: UUID_A })]));
    const error = await capturar(servicio.obtener(UUID_INEXISTENTE));
    expect(error.codigo).toBe('NO_ENCONTRADO');
    expect(error.estado).toBe(404);
  });

  it('lanza NO_ENCONTRADO si el usuario está eliminado', async () => {
    const servicio = crearServicioUsuarios(
      crearRepoFake([fila({ id: UUID_DEL, eliminado_en: '2026-02-01T00:00:00.000Z' })]),
    );
    const error = await capturar(servicio.obtener(UUID_DEL));
    expect(error.codigo).toBe('NO_ENCONTRADO');
  });

  it('lanza ID_INVALIDO si el id no es UUID', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake());
    const error = await capturar(servicio.obtener('no-es-uuid'));
    expect(error.codigo).toBe('ID_INVALIDO');
  });
});

describe('servicio.crear', () => {
  it('crea un usuario nuevo con estatus por defecto', async () => {
    const repo = crearRepoFake();
    const servicio = crearServicioUsuarios(repo);

    const usuario = await servicio.crear({ correo: correo('nuevo'), nombre: 'Nuevo', pais: 'Perú' });

    expect(usuario.correo).toBe(correo('nuevo'));
    expect(usuario.estatus).toBe('Activo');
    expect(repo.filas).toHaveLength(1);
  });

  it('lanza CORREO_YA_REGISTRADO si el correo pertenece a un usuario visible (activo o no activo)', async () => {
    const repo = crearRepoFake([fila({ id: UUID_B, correo: correo('beto'), estatus: 'No activo' })]);
    const servicio = crearServicioUsuarios(repo);

    const error = await capturar(
      servicio.crear({ correo: correo('beto'), nombre: 'Beto', pais: 'Chile' }),
    );

    expect(error.codigo).toBe('CORREO_YA_REGISTRADO');
    expect(error.estado).toBe(409);
  });

  it('lanza CORREO_USUARIO_ELIMINADO si el correo pertenece a un usuario eliminado', async () => {
    const repo = crearRepoFake([
      fila({ id: UUID_DEL, correo: correo('borrado'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
    ]);
    const servicio = crearServicioUsuarios(repo);

    const error = await capturar(
      servicio.crear({ correo: correo('borrado'), nombre: 'X', pais: 'Chile' }),
    );

    expect(error.codigo).toBe('CORREO_USUARIO_ELIMINADO');
    expect(error.estado).toBe(409);
  });

  it('lanza VALIDACION si los datos son inválidos', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake());
    const error = await capturar(servicio.crear({ correo: 'malo', nombre: '', pais: '' }));
    expect(error.codigo).toBe('VALIDACION');
  });
});

describe('servicio.actualizar', () => {
  it('lanza NO_ENCONTRADO antes de comprobar conflictos si el id no existe (no filtra correos)', async () => {
    const repo = crearRepoFake([fila({ id: UUID_B, correo: correo('beto') })]);
    const servicio = crearServicioUsuarios(repo);

    const error = await capturar(
      servicio.actualizar(UUID_INEXISTENTE, { correo: correo('beto') }),
    );

    expect(error.codigo).toBe('NO_ENCONTRADO');
    expect(error.estado).toBe(404);
  });

  it('actualiza campos parciales', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake([fila({ id: UUID_A })]));
    const usuario = await servicio.actualizar(UUID_A, { nombre: 'Ana María' });
    expect(usuario.nombre).toBe('Ana María');
  });

  it('permite cambiar el estatus a No activo sin eliminar', async () => {
    const repo = crearRepoFake([fila({ id: UUID_A })]);
    const servicio = crearServicioUsuarios(repo);

    const usuario = await servicio.actualizar(UUID_A, { estatus: 'No activo' });

    expect(usuario.estatus).toBe('No activo');
    expect(repo.filas[0]?.eliminado_en).toBeNull();
    expect(await servicio.listar()).toHaveLength(1);
  });

  it('lanza CORREO_YA_REGISTRADO si el nuevo correo pertenece a otro usuario visible', async () => {
    const repo = crearRepoFake([
      fila({ id: UUID_A, correo: correo('ana') }),
      fila({ id: UUID_B, correo: correo('beto') }),
    ]);
    const servicio = crearServicioUsuarios(repo);

    const error = await capturar(servicio.actualizar(UUID_A, { correo: correo('beto') }));

    expect(error.codigo).toBe('CORREO_YA_REGISTRADO');
  });

  it('lanza CORREO_USUARIO_ELIMINADO si el nuevo correo pertenece a un usuario eliminado', async () => {
    const repo = crearRepoFake([
      fila({ id: UUID_A, correo: correo('ana') }),
      fila({ id: UUID_DEL, correo: correo('borrado'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
    ]);
    const servicio = crearServicioUsuarios(repo);

    const error = await capturar(servicio.actualizar(UUID_A, { correo: correo('borrado') }));

    expect(error.codigo).toBe('CORREO_USUARIO_ELIMINADO');
  });

  it('permite mantener el mismo correo del propio usuario', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake([fila({ id: UUID_A, correo: correo('ana') })]));
    const usuario = await servicio.actualizar(UUID_A, { correo: correo('ana'), nombre: 'Ana' });
    expect(usuario.correo).toBe(correo('ana'));
  });
});

describe('servicio.eliminar (soft delete)', () => {
  it('marca eliminado_en y oculta al usuario', async () => {
    const repo = crearRepoFake([fila({ id: UUID_A })]);
    const servicio = crearServicioUsuarios(repo);

    await servicio.eliminar(UUID_A);

    expect(repo.filas[0]?.eliminado_en).not.toBeNull();
    expect(repo.filas[0]?.estatus).toBe('Activo');
    expect(await servicio.listar()).toHaveLength(0);
    const error = await capturar(servicio.obtener(UUID_A));
    expect(error.codigo).toBe('NO_ENCONTRADO');
  });

  it('lanza NO_ENCONTRADO si el usuario no existe o ya estaba eliminado', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake([fila({ id: UUID_A })]));
    const error = await capturar(servicio.eliminar(UUID_INEXISTENTE));
    expect(error.codigo).toBe('NO_ENCONTRADO');
  });

  it('lanza ID_INVALIDO si el id no es UUID', async () => {
    const servicio = crearServicioUsuarios(crearRepoFake());
    const error = await capturar(servicio.eliminar('no-es-uuid'));
    expect(error.codigo).toBe('ID_INVALIDO');
  });
});
