/**
 * @module AuthContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Manages JWT session state, role-based UI permissions, login modal control, and demo role switching.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getStoredToken,
  setStoredToken,
  registerUnauthorizedHandler,
  registerOfflineFallbackHandler,
} from '../api/http';
import {
  loginRequest,
  registerRequest,
  demoLoginRequest,
  fetchCurrentUser,
} from '../services/authService';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export const ROLE_LABELS = {
  operator: 'Data Center Operator',
  buyer: 'Industrial Heat Buyer',
  technician: 'Green Technician',
};

export function AuthProvider({ children }) {
  const { addToast } = useToast();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(Boolean(getStoredToken()));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setStoredToken('');
      setToken('');
      setUser(null);
      setIsAuthModalOpen(true);
      addToast('Please sign in to perform this action', 'info');
    });

    registerOfflineFallbackHandler(() => {
      addToast('API unreachable — showing offline demo data', 'info');
    });
  }, [addToast]);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    let mounted = true;
    fetchCurrentUser()
      .then((res) => {
        if (mounted && res?.user) {
          setUser(res.user);
        }
      })
      .catch(() => {
        if (mounted) {
          setStoredToken('');
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const applyAuthSession = useCallback((res, greeting) => {
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    setIsAuthModalOpen(false);
    addToast(greeting || `Signed in as ${res.user.name} (${ROLE_LABELS[res.user.role] || res.user.role})`, 'success');
    return res.user;
  }, [addToast]);

  const login = useCallback(async (email, password) => {
    const res = await loginRequest({ email, password });
    return applyAuthSession(res);
  }, [applyAuthSession]);

  const register = useCallback(async (payload) => {
    const res = await registerRequest(payload);
    return applyAuthSession(res, `Welcome to CINDER, ${res.user.name}!`);
  }, [applyAuthSession]);

  const loginAsDemo = useCallback(async (role) => {
    const res = await demoLoginRequest(role);
    return applyAuthSession(res, `Switched to demo ${ROLE_LABELS[role] || role}: ${res.user.name}`);
  }, [applyAuthSession]);

  const logout = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    addToast('Signed out of CINDER session', 'info');
  }, [addToast]);

  const requireAuth = useCallback((allowedRoles) => {
    if (!user || !token) {
      setIsAuthModalOpen(true);
      addToast('Sign in required to continue', 'info');
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      addToast(
        `Role "${ROLE_LABELS[user.role] || user.role}" cannot perform this action. Switch to ${allowedRoles.map((r) => ROLE_LABELS[r] || r).join(' or ')}.`,
        'error'
      );
      return false;
    }
    return true;
  }, [user, token, addToast]);

  const updateUserSkills = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        loginAsDemo,
        logout,
        requireAuth,
        updateUserSkills,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
