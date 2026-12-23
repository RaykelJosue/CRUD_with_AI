import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../api/observabilidad/config';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /api/observabilidad/config', () => {
  it('devuelve dsn null cuando SENTRY_DSN_PUBLICO no está definido', async () => {
    vi.stubEnv('SENTRY_DSN_PUBLICO', undefined);
    vi.stubEnv('SENTRY_ENVIRONMENT', 'staging');
    vi.stubEnv('APP_RELEASE', '2.3.4');

    const respuesta = GET();
    expect(respuesta.status).toBe(200);

    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo).toEqual({
      dsn: null,
      environment: 'staging',
      release: '2.3.4',
    });
  });

  it('expone el dsn y la versión cuando SENTRY_DSN_PUBLICO está definido', async () => {
    const dsn = 'https://dsn-publico-falso.invalid/2';
    vi.stubEnv('SENTRY_DSN_PUBLICO', dsn);
    vi.stubEnv('SENTRY_ENVIRONMENT', undefined);
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('APP_RELEASE', undefined);

    const respuesta = GET();
    expect(respuesta.status).toBe(200);

    const cuerpo = (await respuesta.json()) as any;
    expect(cuerpo).toEqual({
      dsn,
      environment: 'production',
      release: '1.0.0',
    });
  });
});
