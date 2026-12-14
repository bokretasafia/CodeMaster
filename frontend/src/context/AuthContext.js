import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth as authApi } from '../api';
import { tokens } from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!tokens.access);

  const loadUser = useCallback(async () => {
    if (!tokens.access) { setUser(null); setLoading(false); return null; }
    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch {
      tokens.clear();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);
  useEffect(() => {
    const onLogout = () => { setUser(null); setLoading(false); };
    window.addEventListener('cm:logout', onLogout);
    return () => window.removeEventListener('cm:logout', onLogout);
  }, []);

  const accept = useCallback((payload) => {
    tokens.set(payload.access, payload.refresh);
    setUser(payload.user);
    return payload.user;
  }, []);

  const value = useMemo(() => ({
    user, loading, isAuthenticated: !!user, reload: loadUser, setUser,
    login: async (email, password) => accept(await authApi.login(email, password)),
    verifyEmail: async (email, code) => accept(await authApi.verifyEmail(email, code)),
    loginWithGoogle: async (credential) => accept(await authApi.google(credential)),
    acceptTokens: (p) => { tokens.set(p.access, p.refresh); },
    logout: async () => {
      try { if (tokens.refresh) await authApi.logout(tokens.refresh); } catch { /* token already invalid */ }
      tokens.clear();
      setUser(null);
    },
  }), [user, loading, loadUser, accept]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
