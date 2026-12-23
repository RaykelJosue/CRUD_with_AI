import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearServicioUsuarios } from '../../lib/usuarios/servicio';
import { crearRepoFake } from '../helpers/repoFake';

const mocks = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn().mockResolvedValue(true),
}));

vi.mock('@sentry/node', () => mocks);

const VITEST_ORIGINAL = process.env.VITEST;

beforeAll(() => {
  delete process.env.VITEST;
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SENTRY_DSN', 'https://dsn-falso.invalid/3');
  vi.stubEnv('SENTRY_ENVIRONMENT', 'test-500');
  vi.stubEnv('APP_RELEASE', '1.0.0');
});

afterAll(() => {
  vi.unstubAllEnvs();
  if (VITEST_ORIGINAL === undefined) {
    delete process.env.VITEST;
  } else {
    process.env.VITEST = VITEST_ORIGINAL;
  }
});

beforeEach(() => {
  vi.resetModules();
  mocks.init.mockClear();
  mocks.captureException.mockClear();
  mocks.flush.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function handlersConFallo() {
  const { crearHandlersIndex } = await import('../../api/usuarios/index');
  const repo = crearRepoFake([]);
  repo.listarVisibles = async () => {
    throw new Error('fallo inesperado de prueba');
  };
  return crearHandlersIndex(crearServicioUsuarios(repo));
}

describe('errores 500 y Sentry', () => {
  it('responde 500, reporta el error y hace flush(2000) antes de responder', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const respuesta = await (await handlersConFallo()).GET();

    expect(respuesta.status).toBe(500);
    const texto = await respuesta.text();
    expect(JSON.parse(texto)).toEqual({
      error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor.' },
    });
    expect(texto).not.toContain('fallo inesperado de prueba');

    expect(mocks.captureException).toHaveBeenCalledTimes(1);
    expect(mocks.captureException.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(mocks.flush).toHaveBeenCalledTimes(1);
    expect(mocks.flush).toHaveBeenCalledWith(2000);
  });

  it('no reporta a Sentry las validaciones (400)', async () => {
    const { crearHandlersIndex } = await import('../../api/usuarios/index');
    const handlers = crearHandlersIndex(crearServicioUsuarios(crearRepoFake([])));
    const request = new Request('http://localhost/api/usuarios', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ no-json',
    });

    const respuesta = await handlers.POST(request);

    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo.error.codigo).toBe('CUERPO_INVALIDO');
    expect(mocks.captureException).not.toHaveBeenCalled();
    expect(mocks.flush).not.toHaveBeenCalled();
  });
});
