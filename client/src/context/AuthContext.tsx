import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from 'react';
import type { ReactNode } from 'react'
import { supabase } from '../lib/supabaseClient.ts';
import { fetchMe, loginRequest, logoutRequest } from '../services/authService.ts';
import type { StaffProfile } from '../types/auth.types.ts';

interface AuthContextValue {
  user: StaffProfile | null;
  isInitializing: boolean;
  login: (email: string, password: string) => Promise<StaffProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // On mount, check whether a Supabase session already exists locally
  // (e.g. page refresh) and, if so, re-hydrate the staff profile.
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        if (isMounted) setIsInitializing(false);
        return;
      }
      try {
        const profile = await fetchMe();
        if (isMounted) setUser(profile);
      } catch {
        // Session token is stale/invalid server-side — clear it out.
        await supabase.auth.signOut();
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    }

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const profile = await loginRequest(email, password);
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isInitializing, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}