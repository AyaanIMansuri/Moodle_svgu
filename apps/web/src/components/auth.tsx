'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, ApiError, User } from '@/lib/api';
type Auth = { user: User | null; loading: boolean; error: string; refresh: () => Promise<void>; setUser: (user: User | null) => void; logout: () => Promise<void> };
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setError('');
    try { const data = await api<{ user: User }>('/auth/me'); setUser(data.user); }
    catch (e) { setUser(null); if (!(e instanceof ApiError && e.status === 401)) setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  async function logout() { await api('/auth/logout', 'POST'); setUser(null); window.location.assign('/login'); }
  return <Context.Provider value={{ user, loading, error, refresh, setUser, logout }}>{children}</Context.Provider>;
}
export function useAuth() { return useContext(Context)!; }
