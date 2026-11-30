'use client';
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { api, ApiError, User } from '@/lib/api';
type Auth = { user: User | null; loading: boolean; error: string; refresh: () => Promise<void>; setUser: (user: User | null) => void; logout: () => Promise<void> };
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const authRequest = useRef(0);
  const setAuthenticatedUser = useCallback((nextUser: User | null) => {
    authRequest.current += 1;
    setUser(nextUser);
    setLoading(false);
    setError('');
  }, []);
  const refresh = useCallback(async () => {
    const requestId = ++authRequest.current;
    setError('');
    try {
      const data = await api<{ user: User }>('/auth/me');
      if (requestId === authRequest.current) setUser(data.user);
    } catch (e) {
      if (requestId === authRequest.current) {
        setUser(null);
        if (!(e instanceof ApiError && e.status === 401)) setError((e as Error).message);
      }
    } finally {
      if (requestId === authRequest.current) setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  async function logout() {
    authRequest.current += 1;
    try { await api('/auth/logout', 'POST'); }
    finally {
      setAuthenticatedUser(null);
      window.location.assign('/login');
    }
  }
  return <Context.Provider value={{ user, loading, error, refresh, setUser: setAuthenticatedUser, logout }}>{children}</Context.Provider>;
}
export function useAuth() { return useContext(Context)!; }
