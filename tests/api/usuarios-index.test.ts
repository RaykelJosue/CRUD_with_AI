import { describe, expect, it } from 'vitest';
import { crearHandlersIndex } from '../../api/usuarios/index';
import { crearServicioUsuarios } from '../../lib/usuarios/servicio';
import { crearRepoFake, type FilaFake } from '../helpers/repoFake';

const DOMINIO = 'example.com';
const correo = (usuario: string): string => `${usuario}@${DOMINIO}`;

function fila(over: Partial<FilaFake>): FilaFake {
  return {
    id: '11111111-1111-4111-8111-111111111111',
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
  return crearHandlersIndex(crearServicioUsuarios(repo));
}

function peticionPost(cuerpo: string, contentType = 'application/json'): Request {
  return new Request('http://localhost/api/usuarios', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: cuerpo,
  });
}

describe('GET /api/usuarios', () => {
  it('devuelve 200 con la lista (vacía si no hay usuarios)', async () => {
    const respuesta = await montar().GET();
    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo).toEqual({ data: [] });
  });

  it('devuelve solo usuarios visibles', async () => {
    const handlers = montar([
      fila({}),
      fila({ id: '22222222-2222-4222-8222-222222222222', correo: correo('b'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
    ]);
    const respuesta = await handlers.GET();
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.data).toHaveLength(1);
  });
});

describe('POST /api/usuarios', () => {
  it('crea un usuario y devuelve 201', async () => {
    const respuesta = await montar().POST(
      peticionPost(JSON.stringify({ correo: correo('nuevo'), nombre: 'Nuevo', pais: 'Perú' })),
    );
    expect(respuesta.status).toBe(201);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.data.correo).toBe(correo('nuevo'));
    expect(cuerpo.data.estatus).toBe('Activo');
  });

  it('devuelve 400 si el JSON es inválido', async () => {
    const respuesta = await montar().POST(peticionPost('{ no-json'));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CUERPO_INVALIDO');
  });

  it('devuelve 400 si el Content-Type no es application/json', async () => {
    const respuesta = await montar().POST(peticionPost('{}', 'text/plain'));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CUERPO_INVALIDO');
  });

  it('devuelve 400 si el cuerpo excede el límite de tamaño real', async () => {
    const grande = JSON.stringify({ correo: correo('x'), nombre: 'x'.repeat(20000), pais: 'Chile' });
    const respuesta = await montar().POST(peticionPost(grande));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CUERPO_INVALIDO');
  });

  it('devuelve 400 con campos cuando la validación falla', async () => {
    const respuesta = await montar().POST(peticionPost(JSON.stringify({ correo: 'malo' })));
    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('VALIDACION');
    expect(cuerpo.error.campos).toBeDefined();
  });

  it('devuelve 409 CORREO_YA_REGISTRADO si el correo ya está en un usuario visible', async () => {
    const respuesta = await montar([fila({ correo: correo('ana') })]).POST(
      peticionPost(JSON.stringify({ correo: correo('ana'), nombre: 'Ana', pais: 'Chile' })),
    );
    expect(respuesta.status).toBe(409);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CORREO_YA_REGISTRADO');
  });

  it('devuelve 409 CORREO_USUARIO_ELIMINADO si el correo pertenece a un eliminado', async () => {
    const respuesta = await montar([
      fila({ id: '33333333-3333-4333-8333-333333333333', correo: correo('borrado'), eliminado_en: '2026-02-01T00:00:00.000Z' }),
    ]).POST(peticionPost(JSON.stringify({ correo: correo('borrado'), nombre: 'X', pais: 'Chile' })));
    expect(respuesta.status).toBe(409);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CORREO_USUARIO_ELIMINADO');
  });
});
