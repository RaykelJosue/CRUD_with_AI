import { describe, expect, it } from 'vitest';
import { crearHandlersUsuario } from '../../api/usuarios/[id]';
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

function montar(inicial: FilaFake[] = []) {
  const repo = crearRepoFake(inicial);
  return { repo, handlers: crearHandlersUsuario(crearServicioUsuarios(repo)) };
}

function url(id: string): string {
  return `http://localhost/api/usuarios/${id}`;
}

function peticion(id: string, method: string, cuerpo?: unknown): Request {
  return new Request(url(id), {
    method,
    headers: cuerpo === undefined ? undefined : { 'content-type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
}

const inicial = (): FilaFake[] => [
  fila({ id: UUID_A, correo: correo('ana') }),
  fila({ id: UUID_B, correo: correo('beto') }),
  fila({ id: UUID_DEL, correo: correo('borrado'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
];

describe('GET /api/usuarios/:id', () => {
  it('devuelve 200 con el usuario', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.GET(peticion(UUID_A, 'GET'));
    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.data.id).toBe(UUID_A);
  });

  it('devuelve 404 si no existe', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.GET(peticion(UUID_INEXISTENTE, 'GET'));
    expect(respuesta.status).toBe(404);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('NO_ENCONTRADO');
  });

  it('devuelve 404 si está eliminado', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.GET(peticion(UUID_DEL, 'GET'));
    expect(respuesta.status).toBe(404);
  });

  it('devuelve 400 si el id no es UUID', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.GET(peticion('no-es-uuid', 'GET'));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('ID_INVALIDO');
  });
});

describe('PATCH /api/usuarios/:id', () => {
  it('actualiza un campo y devuelve 200', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.PATCH(peticion(UUID_A, 'PATCH', { nombre: 'Ana María' }));
    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.data.nombre).toBe('Ana María');
  });

  it('devuelve 404 antes de evaluar conflictos si el id no existe (no filtra correos)', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.PATCH(peticion(UUID_INEXISTENTE, 'PATCH', { correo: correo('beto') }));
    expect(respuesta.status).toBe(404);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('NO_ENCONTRADO');
  });

  it('devuelve 409 CORREO_YA_REGISTRADO si el correo pertenece a otro usuario visible', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.PATCH(peticion(UUID_A, 'PATCH', { correo: correo('beto') }));
    expect(respuesta.status).toBe(409);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CORREO_YA_REGISTRADO');
  });

  it('devuelve 409 CORREO_USUARIO_ELIMINADO si el correo pertenece a un eliminado', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.PATCH(peticion(UUID_A, 'PATCH', { correo: correo('borrado') }));
    expect(respuesta.status).toBe(409);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CORREO_USUARIO_ELIMINADO');
  });

  it('cambia estatus a No activo y el usuario sigue visible', async () => {
    const { handlers } = montar(inicial());
    const patch = await handlers.PATCH(peticion(UUID_A, 'PATCH', { estatus: 'No activo' }));
    expect(patch.status).toBe(200);
    const cuerpo = (await patch.json()) as any;
    expect(cuerpo.data.estatus).toBe('No activo');
  });

  it('devuelve 400 si el cuerpo no es JSON válido', async () => {
    const { handlers } = montar(inicial());
    const request = new Request(url(UUID_A), {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: '{ no-json',
    });

    const respuesta = await handlers.PATCH(request);
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CUERPO_INVALIDO');
  });

  it('devuelve 400 con campos cuando la validación falla', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.PATCH(peticion(UUID_A, 'PATCH', { correo: 'malo' }));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('VALIDACION');
    expect(cuerpo.error.campos).toBeDefined();
  });
});

describe('DELETE /api/usuarios/:id (soft delete)', () => {
  it('devuelve 204 y oculta al usuario (soft delete)', async () => {
    const { repo, handlers } = montar(inicial());

    const respuesta = await handlers.DELETE(peticion(UUID_A, 'DELETE'));
    expect(respuesta.status).toBe(204);

    const filaA = repo.filas.find((f) => f.id === UUID_A);
    expect(filaA?.eliminado_en).not.toBeNull();
    expect(filaA?.estatus).toBe('Activo');

    const get = await handlers.GET(peticion(UUID_A, 'GET'));
    expect(get.status).toBe(404);
  });

  it('devuelve 404 si ya estaba eliminado', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.DELETE(peticion(UUID_DEL, 'DELETE'));
    expect(respuesta.status).toBe(404);
  });

  it('devuelve 400 si el id no es UUID', async () => {
    const { handlers } = montar(inicial());
    const respuesta = await handlers.DELETE(peticion('no-es-uuid', 'DELETE'));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('ID_INVALIDO');
  });
});
