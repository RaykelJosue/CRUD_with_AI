import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { ErrorConflictoUnico } from '../../lib/errores';
import { crearRepositorioSupabase } from '../../lib/usuarios/repositorio';

interface Resultado {
  data?: unknown;
  error?: unknown;
}

function crearCliente(resultado: Resultado) {
  const builder: any = {};
  for (const metodo of ['select', 'is', 'order', 'eq', 'insert', 'update']) {
    builder[metodo] = vi.fn(() => builder);
  }
  builder.single = vi.fn(async () => resultado);
  builder.maybeSingle = vi.fn(async () => resultado);
  builder.then = (ok: any, err: any) => Promise.resolve(resultado).then(ok, err);
  const from = vi.fn(() => builder);
  const cliente = { from } as unknown as SupabaseClient;
  return { cliente, from, builder };
}

const fila = {
  id: '11111111-1111-4111-8111-111111111111',
  correo: `ana@${'example.com'}`,
  nombre: 'Ana',
  pais: 'Chile',
  estatus: 'Activo' as const,
  creado_en: '2026-01-01T00:00:00.000Z',
  actualizado_en: '2026-01-01T00:00:00.000Z',
};

describe('repositorio.listarVisibles', () => {
  it('filtra por eliminado_en null y ordena por creado_en desc', async () => {
    const { cliente, from, builder } = crearCliente({ data: [fila], error: null });
    const repo = crearRepositorioSupabase(cliente);

    const resultado = await repo.listarVisibles();

    expect(from).toHaveBeenCalledWith('usuarios');
    expect(builder.is).toHaveBeenCalledWith('eliminado_en', null);
    expect(builder.order).toHaveBeenCalledWith('creado_en', { ascending: false });
    expect(resultado).toEqual([fila]);
  });

  it('propaga errores del cliente', async () => {
    const { cliente } = crearCliente({ data: null, error: { message: 'boom' } });
    const repo = crearRepositorioSupabase(cliente);
    await expect(repo.listarVisibles()).rejects.toEqual({ message: 'boom' });
  });
});

describe('repositorio.crear', () => {
  it('inserta y devuelve la fila creada', async () => {
    const { cliente, builder } = crearCliente({ data: fila, error: null });
    const repo = crearRepositorioSupabase(cliente);

    const creado = await repo.crear({
      correo: fila.correo,
      nombre: fila.nombre,
      pais: fila.pais,
      estatus: fila.estatus,
    });

    expect(builder.insert).toHaveBeenCalledWith({
      correo: fila.correo,
      nombre: fila.nombre,
      pais: fila.pais,
      estatus: fila.estatus,
    });
    expect(creado).toEqual(fila);
  });

  it('traduce la violación de unicidad (23505) a ErrorConflictoUnico', async () => {
    const { cliente } = crearCliente({ data: null, error: { code: '23505' } });
    const repo = crearRepositorioSupabase(cliente);

    await expect(
      repo.crear({ correo: fila.correo, nombre: 'Ana', pais: 'Chile', estatus: 'Activo' }),
    ).rejects.toBeInstanceOf(ErrorConflictoUnico);
  });
});

describe('repositorio.marcarEliminado (soft delete)', () => {
  it('hace UPDATE de eliminado_en (nunca DELETE) y devuelve true', async () => {
    const { cliente, builder } = crearCliente({ data: { id: fila.id }, error: null });
    const repo = crearRepositorioSupabase(cliente);

    const marcado = await repo.marcarEliminado(fila.id);

    expect(marcado).toBe(true);
    expect(builder.update).toHaveBeenCalledWith({
      eliminado_en: expect.any(String),
    });
    expect(builder.is).toHaveBeenCalledWith('eliminado_en', null);
  });

  it('devuelve false si no había fila visible que marcar', async () => {
    const { cliente } = crearCliente({ data: null, error: null });
    const repo = crearRepositorioSupabase(cliente);
    expect(await repo.marcarEliminado(fila.id)).toBe(false);
  });
});
