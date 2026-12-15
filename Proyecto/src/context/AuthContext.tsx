import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { FunctionsHttpError } from '@supabase/supabase-js';
import type { RolUsuario } from '../types/camino';
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigurationError,
} from '../lib/supabase';
import { isNetworkFailure } from '../lib/offlineProgress';

export interface AuthProfile {
  id: string;
  role: RolUsuario;
  displayName: string | null;
}

interface StudentLoginSession {
  access_token: string;
  refresh_token: string;
}

interface AuthContextValue {
  configured: boolean;
  configurationError: string | null;
  loading: boolean;
  session: Session | null;
  profile: AuthProfile | null;
  profileError: string | null;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInStudent: (classCode: string, pin: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isRole(value: unknown): value is RolUsuario {
  return (
    value === 'docente' ||
    value === 'acompanante' ||
    value === 'estudiante'
  );
}

function cachedProfileKey(userId: string): string {
  return `ct-auth-profile:${userId}`;
}

function readCachedProfile(userId: string): AuthProfile | null {
  try {
    const stored = localStorage.getItem(cachedProfileKey(userId));
    if (!stored) return null;

    const value: unknown = JSON.parse(stored);
    if (!value || typeof value !== 'object') return null;
    const cached = value as Partial<AuthProfile>;
    if (
      cached.id !== userId ||
      !isRole(cached.role) ||
      (cached.displayName !== null &&
        typeof cached.displayName !== 'string')
    ) {
      return null;
    }

    return {
      id: cached.id,
      role: cached.role,
      displayName: cached.displayName,
    };
  } catch (error) {
    console.error('Could not read the cached authentication profile:', error);
    return null;
  }
}

function cacheProfile(profile: AuthProfile): void {
  try {
    localStorage.setItem(
      cachedProfileKey(profile.id),
      JSON.stringify(profile)
    );
  } catch (error) {
    console.error('Could not cache the authentication profile:', error);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const signingOutRef = useRef(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;

    const loadProfile = async (nextSession: Session | null) => {
      const requestId = ++requestIdRef.current;
      setSession(nextSession);
      setProfile(null);
      setProfileError(null);

      if (!nextSession) {
        setLoading(false);
        return;
      }

      setLoading(true);
      if (!navigator.onLine) {
        const cached = readCachedProfile(nextSession.user.id);
        if (cached) {
          setProfile(cached);
          setLoading(false);
          return;
        }
        setProfileError(
          'No hay Internet y este dispositivo no tiene un perfil guardado. Conéctate una vez para habilitar el acceso offline.'
        );
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await client
          .from('profiles')
          .select('id, role, display_name')
          .eq('id', nextSession.user.id)
          .maybeSingle();

        if (!active || requestId !== requestIdRef.current) return;

        if (error) {
          const cached = isNetworkFailure(error)
            ? readCachedProfile(nextSession.user.id)
            : null;
          if (cached) setProfile(cached);
          else {
            setProfileError(
              'No se pudo cargar tu rol. Verifica que la migración de Supabase esté aplicada y vuelve a iniciar sesión.'
            );
          }
        } else if (!data) {
          setProfileError(
            'Tu cuenta todavía no tiene un rol asignado. Pídele al administrador que configure tu perfil.'
          );
        } else if (!isRole(data.role)) {
          setProfileError(
            'El rol de esta cuenta no es válido. Pídele al administrador que lo revise.'
          );
        } else {
          const nextProfile = {
            id: data.id,
            role: data.role,
            displayName: data.display_name,
          };
          setProfile(nextProfile);
          cacheProfile(nextProfile);
        }
        setLoading(false);
      } catch (error) {
        if (!active || requestId !== requestIdRef.current) return;
        const cached = isNetworkFailure(error)
          ? readCachedProfile(nextSession.user.id)
          : null;
        if (cached) setProfile(cached);
        else
          setProfileError(
            'No se pudo cargar el perfil por un error de conexión.'
          );
        setLoading(false);
      }
    };

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (signingOutRef.current && nextSession) return;
      void loadProfile(nextSession);
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (signingOutRef.current && data.session) return;
        if (error) {
          if (data.session && isNetworkFailure(error)) {
            void loadProfile(data.session);
            return;
          }
          setProfileError('No se pudo restaurar la sesión. Inicia sesión otra vez.');
          setLoading(false);
          return;
        }
        void loadProfile(data.session);
      })
      .catch(() => {
        if (!active) return;
        setProfileError('No se pudo restaurar la sesión. Inicia sesión otra vez.');
        setLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return;
      signingOutRef.current = false;
      setAuthError(null);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError(
            error.code === 'invalid_credentials'
              ? 'Correo o contraseña incorrectos.'
              : 'No se pudo iniciar sesión. Revisa la conexión y la configuración de la cuenta.'
          );
        }
      } catch {
        setAuthError('No se pudo conectar para iniciar sesión.');
      }
    },
    []
  );

  const signInStudent = useCallback(
    async (classCode: string, pin: string) => {
      if (!supabase) return;
      signingOutRef.current = false;
      setAuthError(null);
      try {
        const { data, error } =
          await supabase.functions.invoke<StudentLoginSession>(
            'student-login?v=2',
            {
              body: {
                classCode: classCode.trim(),
                pin: pin.trim(),
              },
            }
          );

        if (error) {
          setAuthError(
            error instanceof FunctionsHttpError && error.context.status === 401
              ? 'Código de aula o PIN incorrectos.'
              : 'No se pudo validar el acceso estudiantil. Verifica la conexión y la configuración del servicio.'
          );
          return;
        }

        if (!data?.access_token || !data.refresh_token) {
          setAuthError('Código de aula o PIN incorrectos.');
          return;
        }

        const { error: sessionError } = await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
        });
        if (sessionError) {
          setAuthError('No se pudo iniciar la sesión. Inténtalo de nuevo.');
        }
      } catch {
        setAuthError('No se pudo conectar para iniciar sesión.');
      }
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return false;
    setAuthError(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin,
        }
      );
      if (error) {
        setAuthError('No se pudo enviar el enlace de recuperación.');
        return false;
      }
      return true;
    } catch {
      setAuthError('No se pudo conectar para solicitar la recuperación.');
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    signingOutRef.current = true;
    requestIdRef.current += 1;
    void supabase.auth
      .signOut({ scope: 'local' })
      .then(({ error }) => {
        if (error) setAuthError('No se pudo cerrar la sesión local.');
      })
      .catch(() => {
        setAuthError('No se pudo cerrar la sesión local.');
      });

    setSession(null);
    setProfile(null);
    setProfileError(null);
    setLoading(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      configurationError: supabaseConfigurationError,
      loading,
      session,
      profile,
      profileError,
      authError,
      signInWithEmail,
      signInStudent,
      requestPasswordReset,
      signOut,
      clearAuthError,
    }),
    [
      loading,
      session,
      profile,
      profileError,
      authError,
      signInWithEmail,
      signInStudent,
      requestPasswordReset,
      signOut,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}
