import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMeRequest, loginRequest, logoutRequest } from '../api/auth.api.js';

const AuthContext = createContext(null);
const SESSION_FLAG_KEY = 'attenddesk_active_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    try {
      // sessionStorage survives page refreshes, but is cleared when the tab/window closes.
      const hasActiveWindowSession = sessionStorage.getItem(SESSION_FLAG_KEY) === '1';
      if (!hasActiveWindowSession) {
        await logoutRequest().catch(() => {});
        setUser(null);
        return;
      }
      const data = await fetchMeRequest();
      setUser(data.user);
    } catch {
      sessionStorage.removeItem(SESSION_FLAG_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials);
    sessionStorage.setItem(SESSION_FLAG_KEY, '1');
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      sessionStorage.removeItem(SESSION_FLAG_KEY);
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, restoreSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
