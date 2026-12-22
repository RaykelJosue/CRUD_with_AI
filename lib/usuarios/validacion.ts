import { z } from 'zod';
import { errorIdInvalido, errorValidacion } from '../errores.js';
import type { EntradaActualizar, EntradaCrear } from './tipos.js';

const correoSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Correo inválido.')
  .max(320, 'El correo es demasiado largo.');

const nombreSchema = z.string().trim().min(1, 'El nombre es obligatorio.').max(100);
const paisSchema = z.string().trim().min(1, 'El país es obligatorio.').max(100);
const estatusSchema = z.enum(['Activo', 'No activo'], {
  errorMap: () => ({ message: 'El estatus debe ser "Activo" o "No activo".' }),
});

const crearSchema = z
  .object({
    correo: correoSchema,
    nombre: nombreSchema,
    pais: paisSchema,
    estatus: estatusSchema.optional().default('Activo'),
  })
  .strict();

const actualizarSchema = z
  .object({
    correo: correoSchema.optional(),
    nombre: nombreSchema.optional(),
    pais: paisSchema.optional(),
    estatus: estatusSchema.optional(),
  })
  .strict();

const idSchema = z.string().uuid();

function camposDesdeZod(error: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const issue of error.issues) {
    const clave = issue.path.join('.') || '_';
    if (!(clave in campos)) {
      campos[clave] = issue.message;
    }
  }
  return campos;
}

export function validarCrear(datos: unknown): EntradaCrear {
  const resultado = crearSchema.safeParse(datos);
  if (!resultado.success) {
    throw errorValidacion(camposDesdeZod(resultado.error));
  }
  return resultado.data;
}

export function validarActualizar(datos: unknown): EntradaActualizar {
  const resultado = actualizarSchema.safeParse(datos);
  if (!resultado.success) {
    throw errorValidacion(camposDesdeZod(resultado.error));
  }
  if (Object.keys(resultado.data).length === 0) {
    throw errorValidacion({ _: 'Debe enviar al menos un campo para actualizar.' });
  }
  return resultado.data;
}

export function validarId(id: unknown): string {
  const resultado = idSchema.safeParse(id);
  if (!resultado.success) {
    throw errorIdInvalido();
  }
  return resultado.data;
}
