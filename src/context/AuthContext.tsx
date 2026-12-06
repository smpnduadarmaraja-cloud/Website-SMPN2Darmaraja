import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiGet, apiSend } from '../lib/api.ts';
import type { AdminUser } from '../types.ts';

interface AuthContextValue {
  adminUser: AdminUser | null;
  loading: boolean;
  authError: string | null;
  getToken: () => Promise<string | null>;
  loginWithGoogle: () => Promise<void>;
  loginLocal: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Store tokens strictly in React memory (never localStorage or sessionStorage)
  const firebaseUserRef = useRef<User | null>(null);
  const localTokenRef = useRef<string | null>(null);

  const verifyWithBackend = useCallback(async (token: string) => {
    try {
      const data = await apiGet<{ user: AdminUser }>('/api/admin/me', token);
      setAdminUser(data.user);
      setAuthError(null);
      return true;
    } catch (err: any) {
      setAdminUser(null);
      setAuthError(err.message || 'Gagal memverifikasi hak akses administrator.');
      return false;
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      firebaseUserRef.current = fbUser;
      if (fbUser) {
        localTokenRef.current = null;
        try {
          const idToken = await fbUser.getIdToken();
          const ok = await verifyWithBackend(idToken);
          if (!ok) {
            await signOut(auth).catch(() => {});
            firebaseUserRef.current = null;
          }
        } catch {
          setAdminUser(null);
        }
      } else if (!localTokenRef.current) {
        setAdminUser(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [verifyWithBackend]);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (localTokenRef.current) return localTokenRef.current;
    if (firebaseUserRef.current) {
      return firebaseUserRef.current.getIdToken();
    }
    return null;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      firebaseUserRef.current = cred.user;
      localTokenRef.current = null;
      const idToken = await cred.user.getIdToken(true);
      const ok = await verifyWithBackend(idToken);
      if (!ok) {
        await signOut(auth).catch(() => {});
        firebaseUserRef.current = null;
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else {
        setAuthError(err?.message || 'Login Google gagal. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  }, [verifyWithBackend]);

  const loginLocal = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setLoading(true);
    try {
      const data = await apiSend<{ token: string; user: AdminUser }>(
        '/api/auth/local-login',
        'POST',
        { email, password }
      );
      localTokenRef.current = data.token;
      firebaseUserRef.current = null;
      setAdminUser(data.user);
    } catch (err: any) {
      setAuthError(err?.message || 'Login gagal.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    localTokenRef.current = null;
    firebaseUserRef.current = null;
    setAdminUser(null);
    setAuthError(null);
    await signOut(auth).catch(() => {});
  }, []);

  return (
    <AuthContext.Provider
      value={{
        adminUser,
        loading,
        authError,
        getToken,
        loginWithGoogle,
        loginLocal,
        logout,
        clearError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
