import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('arp_token');
    setUser(null);
    setStudentProfile(null);
  }, []);

  const applySession = useCallback((payload) => {
    if (payload?.token) localStorage.setItem('erp_token', payload.token);
    setUser(payload?.user || null);
    setStudentProfile(payload?.studentProfile ?? null);
  }, []);

  const refreshMe = useCallback(async () => {
    let token = localStorage.getItem('erp_token');
    const legacy = localStorage.getItem('arp_token');
    if (!token && legacy) {
      localStorage.setItem('erp_token', legacy);
      localStorage.removeItem('arp_token');
      token = legacy;
    }
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authApi.me();
      setUser(data.user);
      setStudentProfile(data.studentProfile || null);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(
    async (email, password) => {
      const data = await authApi.login({ email, password });
      applySession(data);
      return data;
    },
    [applySession]
  );

  const register = useCallback(
    async (body) => {
      const data = await authApi.register(body);
      applySession(data);
      return data;
    },
    [applySession]
  );

  const value = useMemo(
    () => ({
      user,
      studentProfile,
      loading,
      login,
      register,
      logout,
      refreshMe,
      isAdmin: user?.role === 'admin',
      isStaff: user?.role === 'staff',
      isStudent: user?.role === 'student',
    }),
    [user, studentProfile, loading, login, register, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
