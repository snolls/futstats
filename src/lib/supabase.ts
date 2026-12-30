import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
).trim();

export const isSupabaseConfigured: boolean = Boolean(
  supabaseUrl && supabasePublishableKey,
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function checkSupabaseConnection(): Promise<{
  ok: boolean;
  latencyMs: number;
  error?: string;
}> {
  if (!supabase || !supabaseUrl || !supabasePublishableKey) {
    return {
      ok: false,
      latencyMs: 0,
      error: 'Variables VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY no configuradas.',
    };
  }

  const startedAt = performance.now();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/health`, {
      method: 'GET',
      headers: {
        apikey: supabasePublishableKey,
      },
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    if (!response.ok) {
      return {
        ok: false,
        latencyMs,
        error: `Supabase health check respondió con HTTP ${response.status}.`,
      };
    }
    return { ok: true, latencyMs };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo de espera agotado al conectar con Supabase.'
        : err instanceof Error
          ? err.message
          : 'Error de red al conectar con Supabase.';
    return { ok: false, latencyMs, error: message };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
