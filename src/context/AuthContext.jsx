import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { fetchMeRequest, loginRequest, logoutRequest } from '../api/auth.api.js';
import { apiClient } from '../api/client.js';

const AuthContext = createContext(null);
const EVENT_KEY = 'attenddesk_auth_change';
const HEADER = 'X-AttendDesk-Session';
const identity = user => user ? `${user._id}.${user.tokenVersion}` : '';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const current = useRef('');
  const generation = useRef(0);

  const adopt = useCallback((next, message = '') => {
    generation.current++;
    current.current = identity(next);
    const headers = apiClient.defaults.headers.common;
    if (next) headers[HEADER] = current.current;
    else delete headers[HEADER];
    setUser(next);
    setNotice(message);
    setLoading(false);
  }, []);

  const updateUser = useCallback(next => {
    adopt(next);
    // Send an event only. Do not store identity or credentials.
    try { localStorage.setItem(EVENT_KEY, String(Date.now())); } catch { /* Focus checks remain active. */ }
  }, [adopt]);

  useEffect(() => {
    let disposed = false;
    const invalidate = () => adopt(null, 'Your session changed. Please sign in again.');
    const interceptor = apiClient.interceptors.response.use(
      response => response,
      error => {
        const expected = error.config?.headers?.get(HEADER);
        if (error.response?.status === 401 && expected && expected === current.current) invalidate();
        return Promise.reject(error);
      }
    );
    async function restore(initial = false) {
      if (!initial && !current.current) return;
      const ticket = ++generation.current;
      try {
        const data = await fetchMeRequest();
        if (disposed || ticket !== generation.current) return;
        if (initial) adopt(data.user);
        else if (identity(data.user) !== current.current) invalidate();
      } catch (error) {
        if (disposed || ticket !== generation.current) return;
        if (initial) adopt(null, error.response?.status === 401 ? '' : 'Could not verify your session. Please sign in again.');
        else if (error.response?.status === 401) invalidate();
      }
    }
    const focus = () => restore();
    const storage = event => {
      if (event.key === EVENT_KEY) invalidate();
    };
    restore(true);
    window.addEventListener('storage', storage);
    window.addEventListener('focus', focus);
    window.addEventListener('pageshow', focus);
    return () => {
      disposed = true;
      apiClient.interceptors.response.eject(interceptor);
      window.removeEventListener('storage', storage);
      window.removeEventListener('focus', focus);
      window.removeEventListener('pageshow', focus);
    };
  }, [adopt]);

  const login = useCallback(async credentials => {
    const data = await loginRequest(credentials);
    updateUser(data.user);
    return data.user;
  }, [updateUser]);

  const logout = useCallback(async () => {
    await logoutRequest();
    updateUser(null);
  }, [updateUser]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, notice }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider.');
  return context;
}
