import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { checkSupabaseConnection, supabase } from '../lib/supabase';

const DEMO_STORAGE_KEY = 'futstats_demo_v1';

export type DbStatus = 'checking' | 'connected' | 'offline';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoMode: boolean;
  dbStatus: DbStatus;
  dbLatencyMs: number | null;
  signInWithPassword: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signInWithMagicLink: (email: string) => Promise<{ error: string | null }>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readDemoMode(): boolean {
  try {
    return window.localStorage.getItem(DEMO_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeDemoMode(enabled: boolean): void {
  try {
    if (enabled) {
      window.localStorage.setItem(DEMO_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function resolveFullName(user: User): string {
  const metaName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '';
  if (metaName) return metaName;

  const emailPrefix = user.email?.split('@')[0]?.trim() ?? '';
  if (emailPrefix) return emailPrefix;

  return 'Jugador';
}

function mapAuthError(err: { message?: string; status?: number; code?: string }): string {
  const code = (err.code ?? '').toLowerCase();
  const msg = (err.message ?? '').toLowerCase();

  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || err.status === 429) {
    return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  }
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'Confirma tu correo electrónico antes de iniciar sesión.';
  }
  if (code === 'weak_password' || msg.includes('password should be at least')) {
    return 'La contraseña no cumple los requisitos mínimos de seguridad.';
  }
  if (code === 'validation_failed' || msg.includes('unable to validate email')) {
    return 'Revisa el formato del correo electrónico.';
  }
  if (code === 'user_already_exists' || msg.includes('already registered')) {
    return 'No se pudo completar el registro. Prueba a iniciar sesión o recuperar el acceso.';
  }
  return 'No se pudo completar la autenticación. Inténtalo de nuevo más tarde.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => readDemoMode());
  const [dbStatus, setDbStatus] = useState<DbStatus>('checking');
  const [dbLatencyMs, setDbLatencyMs] = useState<number | null>(null);
  const ensuredProfileIdsRef = useRef<Set<string>>(new Set());

  const ensureUserProfile = useCallback(async (targetUser: User): Promise<void> => {
    if (!supabase) return;
    if (ensuredProfileIdsRef.current.has(targetUser.id)) return;
    ensuredProfileIdsRef.current.add(targetUser.id);
    try {
      const { error } = await supabase.from('profiles').upsert(
        {
          id: targetUser.id,
          full_name: resolveFullName(targetUser),
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (error) {
        ensuredProfileIdsRef.current.delete(targetUser.id);
        console.warn('No se pudo asegurar el perfil de usuario.');
      }
    } catch {
      ensuredProfileIdsRef.current.delete(targetUser.id);
      console.warn('Error de red al asegurar el perfil de usuario.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const health = await checkSupabaseConnection();
      if (!active) return;

      setDbStatus(health.ok ? 'connected' : 'offline');
      setDbLatencyMs(health.ok ? health.latencyMs : null);

      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!active) return;

      const currentSession = data.session ?? null;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        writeDemoMode(false);
        setIsDemoMode(false);
        void ensureUserProfile(currentSession.user);
      }

      setLoading(false);
    }

    void bootstrap();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        writeDemoMode(false);
        setIsDemoMode(false);
        void ensureUserProfile(nextSession.user);
      }

      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [ensureUserProfile]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en este entorno.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) return { error: mapAuthError(error) };

      if (data.user) {
        writeDemoMode(false);
        setIsDemoMode(false);
        void ensureUserProfile(data.user);
      }

      return { error: null };
    },
    [ensureUserProfile],
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
    ): Promise<{ error: string | null; needsEmailConfirmation?: boolean }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en este entorno.' };
      }

      const cleanName = fullName.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: cleanName },
        },
      });

      if (error) return { error: mapAuthError(error) };

      if (data.session?.user) {
        writeDemoMode(false);
        setIsDemoMode(false);
        void ensureUserProfile(data.session.user);
        return { error: null, needsEmailConfirmation: false };
      }

      return { error: null, needsEmailConfirmation: true };
    },
    [ensureUserProfile],
  );

  const signInWithMagicLink = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en este entorno.' };
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) return { error: mapAuthError(error) };
      return { error: null };
    },
    [],
  );

  const enterDemoMode = useCallback(() => {
    writeDemoMode(true);
    setIsDemoMode(true);
  }, []);

  const signOut = useCallback(async () => {
    writeDemoMode(false);
    setIsDemoMode(false);

    if (supabase) {
      await supabase.auth.signOut();
    }

    setSession(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      isDemoMode,
      dbStatus,
      dbLatencyMs,
      signInWithPassword,
      signUp,
      signInWithMagicLink,
      enterDemoMode,
      signOut,
    }),
    [
      user,
      session,
      loading,
      isDemoMode,
      dbStatus,
      dbLatencyMs,
      signInWithPassword,
      signUp,
      signInWithMagicLink,
      enterDemoMode,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider.');
  }
  return ctx;
}
