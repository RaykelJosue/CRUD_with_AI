import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase de servidor. Usa SUPABASE_SECRET_KEY (nunca en el navegador).
 * Desactiva la persistencia de sesión y el refresco automático de tokens.
 */
export function crearClienteSupabase(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SECRET_KEY;

  if (!url || !clave) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY en el entorno del servidor.');
  }

  return createClient(url, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
