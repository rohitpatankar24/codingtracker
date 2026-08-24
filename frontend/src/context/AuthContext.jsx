import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { disconnectSocket } from '../api/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (err) {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const loginWithGoogle = () => {
    window.location.href = '/api/auth/google';
  };

  const completeLogin = async (token) => {
    localStorage.setItem('token', token);
    await loadUser();
  };

  const logout = () => {
    localStorage.removeItem('token');
    disconnectSocket();
    setUser(null);
  };

  const patchPlatforms = (platforms) => {
    setUser((prev) => (prev ? { ...prev, platforms } : prev));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, loginWithGoogle, completeLogin, logout, refreshUser: loadUser, patchPlatforms }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
