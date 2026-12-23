import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn().mockResolvedValue(true),
}));

vi.mock('@sentry/node', () => mocks);

const DSN_FALSO = 'https://dsn-falso.invalid/1';
const CORREO = ['ana', 'example.com'].join('@');
const VITEST_ORIGINAL = process.env.VITEST;

function habilitarEntorno(): void {
  delete process.env.VITEST;
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SENTRY_DSN', DSN_FALSO);
}

afterEach(() => {
  vi.unstubAllEnvs();
  if (VITEST_ORIGINAL === undefined) {
    delete process.env.VITEST;
  } else {
    process.env.VITEST = VITEST_ORIGINAL;
  }
  vi.resetModules();
  mocks.init.mockClear();
  mocks.captureException.mockClear();
  mocks.flush.mockClear();
});

describe('sentry: habilitación', () => {
  it('queda deshabilitado en tests aunque exista SENTRY_DSN', async () => {
    vi.stubEnv('SENTRY_DSN', DSN_FALSO);
    const sentry = await import('../../lib/observabilidad/sentry');

    expect(sentry.sentryDeshabilitado()).toBe(true);
    expect(sentry.iniciarSentry()).toBe(false);
    expect(mocks.init).not.toHaveBeenCalled();
  });

  it('queda deshabilitado si no hay SENTRY_DSN', async () => {
    habilitarEntorno();
    vi.stubEnv('SENTRY_DSN', undefined);
    const sentry = await import('../../lib/observabilidad/sentry');

    expect(sentry.sentryDeshabilitado()).toBe(true);
    expect(sentry.iniciarSentry()).toBe(false);
    expect(mocks.init).not.toHaveBeenCalled();
  });

  it('inicializa con environment y release configurados', async () => {
    habilitarEntorno();
    vi.stubEnv('SENTRY_ENVIRONMENT', 'staging');
    vi.stubEnv('APP_RELEASE', '2.3.4');
    const sentry = await import('../../lib/observabilidad/sentry');

    expect(sentry.iniciarSentry()).toBe(true);
    expect(mocks.init).toHaveBeenCalledTimes(1);
    expect(mocks.init.mock.calls[0][0]).toMatchObject({
      dsn: DSN_FALSO,
      environment: 'staging',
      release: '2.3.4',
      sendDefaultPii: false,
    });
  });

  it('usa los valores por defecto de environment y release', async () => {
    const sentry = await import('../../lib/observabilidad/sentry');

    vi.stubEnv('SENTRY_ENVIRONMENT', undefined);
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(sentry.obtenerEnvironment()).toBe('preview');

    vi.stubEnv('VERCEL_ENV', undefined);
    expect(sentry.obtenerEnvironment()).toBe('development');

    vi.stubEnv('APP_RELEASE', undefined);
    expect(sentry.obtenerRelease()).toBe('1.0.0');
  });

  it('no captura ni hace flush cuando está deshabilitado', async () => {
    vi.stubEnv('SENTRY_DSN', DSN_FALSO);
    const sentry = await import('../../lib/observabilidad/sentry');

    await sentry.reportarErrorInesperado(new Error('fallo de prueba'));

    expect(mocks.captureException).not.toHaveBeenCalled();
    expect(mocks.flush).not.toHaveBeenCalled();
  });

  it('captura y hace flush(2000) cuando está habilitado', async () => {
    habilitarEntorno();
    const sentry = await import('../../lib/observabilidad/sentry');

    const error = new Error('fallo de prueba');
    await sentry.reportarErrorInesperado(error, { ruta: '/api/usuarios' });

    expect(mocks.captureException).toHaveBeenCalledTimes(1);
    expect(mocks.captureException.mock.calls[0][0]).toBe(error);
    expect(mocks.flush).toHaveBeenCalledWith(2000);
  });
});

describe('sentry: beforeSend', () => {
  async function obtenerBeforeSend() {
    habilitarEntorno();
    const sentry = await import('../../lib/observabilidad/sentry');
    expect(sentry.iniciarSentry()).toBe(true);
    return mocks.init.mock.calls[0][0].beforeSend as (evento: any, hint?: any) => any;
  }

  it('redacta correos, headers sensibles y elimina request.data', async () => {
    const beforeSend = await obtenerBeforeSend();

    const evento = {
      message: `fallo con ${CORREO}`,
      exception: { values: [{ value: `duplicado ${CORREO}` }] },
      request: {
        data: `{"correo":"${CORREO}"}`,
        headers: {
          authorization: 'Bearer secreto',
          Cookie: 'sesion=secreto',
          'x-api-key': 'secreto',
          'content-type': 'application/json',
        },
        url: `https://api.example.com/usuarios?correo=${CORREO}`,
        query_string: CORREO,
      },
      user: { email: CORREO, ip_address: '10.0.0.1' },
      extra: { correo: CORREO },
      breadcrumbs: [{ message: `breadcrumb ${CORREO}` }],
    };

    const salida = beforeSend(evento, {});

    expect(salida.message).toContain('[correo redactado]');
    expect(salida.message).not.toContain(CORREO);
    expect(salida.exception.values[0].value).not.toContain(CORREO);
    expect(salida.request.data).toBeUndefined();
    expect(salida.request.headers.authorization).toBeUndefined();
    expect(salida.request.headers.Cookie).toBeUndefined();
    expect(salida.request.headers['x-api-key']).toBeUndefined();
    expect(salida.request.headers['content-type']).toBe('application/json');
    expect(salida.request.url).not.toContain(CORREO);
    expect(String(salida.request.query_string)).not.toContain(CORREO);
    expect(salida.user.email).toBeUndefined();
    expect(salida.user.ip_address).toBeUndefined();
    expect(JSON.stringify(salida.extra)).not.toContain(CORREO);
    expect(JSON.stringify(salida.breadcrumbs)).not.toContain(CORREO);
  });
});
