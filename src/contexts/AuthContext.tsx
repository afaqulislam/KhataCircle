import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import { formatUserFacingError, isOfflineOrUnavailableError } from '../lib/errors';
import { updateUserProfile, upsertUserProfileAndDirectory } from '../services/db';
import type { CurrencyCode, UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    defaultCurrency: CurrencyCode;
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  saveProfile: (updates: { name: string; defaultCurrency: CurrencyCode }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const FIREBASE_UNCONFIGURED_MSG =
  'Sign-in is temporarily unavailable. Please try again shortly.';

function buildFallbackProfile(
  user: User,
  overrides?: { name?: string; email?: string; defaultCurrency?: CurrencyCode }
): UserProfile {
  return {
    uid: user.uid,
    name: overrides?.name || user.displayName || user.email?.split('@')[0] || 'KhataCircle Member',
    email: overrides?.email || user.email || `${user.uid}@users.khatacircle.local`,
    defaultCurrency: overrides?.defaultCurrency ?? 'PKR',
  };
}

function formatFirebaseAuthError(error: unknown): string {
  return formatUserFacingError(error, 'Authentication failed. Please check your details and try again.');
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [authError, setAuthError] = useState<string | null>(null);
  const authActionInProgressRef = useRef(false);
  const needsProfileSyncRef = useRef<{
    user: User;
    params?: { name?: string; email?: string; defaultCurrency?: CurrencyCode };
  } | null>(null);

  useEffect(() => {
    if (!auth) {
      setFirebaseUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (authActionInProgressRef.current) {
        return;
      }

      setFirebaseUser(user);
      if (!user) {
        needsProfileSyncRef.current = null;
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const ensured = await upsertUserProfileAndDirectory({
          uid: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'KhataCircle Member',
          email: user.email || `${user.uid}@users.khatacircle.local`,
        });
        needsProfileSyncRef.current = null;
        setProfile(ensured);
      } catch {
        // Keep session active using authenticated user metadata and retry once back online
        needsProfileSyncRef.current = { user };
        setProfile((prev) => prev ?? buildFallbackProfile(user));
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleOnline = async () => {
      const pending = needsProfileSyncRef.current;
      if (!pending || !auth?.currentUser || auth.currentUser.uid !== pending.user.uid) return;
      try {
        const ensured = await upsertUserProfileAndDirectory({
          uid: pending.user.uid,
          name:
            pending.params?.name ||
            pending.user.displayName ||
            pending.user.email?.split('@')[0] ||
            'KhataCircle Member',
          email:
            pending.params?.email ||
            pending.user.email ||
            `${pending.user.uid}@users.khatacircle.local`,
          defaultCurrency: pending.params?.defaultCurrency,
        });
        needsProfileSyncRef.current = null;
        setProfile(ensured);
      } catch {
        // Will retry on the next online event or refresh
      }
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const clearAuthError = () => setAuthError(null);

  const ensureProfileSafely = async (
    user: User,
    params?: { name?: string; email?: string; defaultCurrency?: CurrencyCode }
  ): Promise<UserProfile> => {
    try {
      const ensured = await upsertUserProfileAndDirectory({
        uid: user.uid,
        name: params?.name || user.displayName || user.email?.split('@')[0] || 'Member',
        email: params?.email || user.email || `${user.uid}@users.khatacircle.local`,
        defaultCurrency: params?.defaultCurrency,
      });
      needsProfileSyncRef.current = null;
      return ensured;
    } catch (err) {
      if (isOfflineOrUnavailableError(err)) {
        needsProfileSyncRef.current = { user, params };
        return buildFallbackProfile(user, params);
      }
      throw err;
    }
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    if (!auth || !googleProvider) {
      setAuthError(FIREBASE_UNCONFIGURED_MSG);
      throw new Error(FIREBASE_UNCONFIGURED_MSG);
    }
    authActionInProgressRef.current = true;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const ensured = await ensureProfileSafely(result.user);
      setFirebaseUser(result.user);
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      authActionInProgressRef.current = false;
      if (auth.currentUser) {
        setFirebaseUser(auth.currentUser);
      }
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (!auth) {
      setAuthError(FIREBASE_UNCONFIGURED_MSG);
      throw new Error(FIREBASE_UNCONFIGURED_MSG);
    }
    authActionInProgressRef.current = true;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const ensured = await ensureProfileSafely(cred.user, {
        email: cred.user.email || email.trim().toLowerCase(),
      });
      setFirebaseUser(cred.user);
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      authActionInProgressRef.current = false;
      if (auth.currentUser) {
        setFirebaseUser(auth.currentUser);
      }
      setLoading(false);
    }
  };

  const registerWithEmail = async (params: {
    name: string;
    email: string;
    password: string;
    defaultCurrency: CurrencyCode;
  }) => {
    setAuthError(null);
    if (!auth) {
      setAuthError(FIREBASE_UNCONFIGURED_MSG);
      throw new Error(FIREBASE_UNCONFIGURED_MSG);
    }
    authActionInProgressRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      await updateFirebaseAuthProfile(cred.user, {
        displayName: params.name.trim(),
      });
      const ensured = await ensureProfileSafely(cred.user, {
        name: params.name.trim(),
        email: params.email.trim().toLowerCase(),
        defaultCurrency: params.defaultCurrency,
      });
      setFirebaseUser(cred.user);
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      authActionInProgressRef.current = false;
      if (auth.currentUser) {
        setFirebaseUser(auth.currentUser);
      }
      setLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    if (!auth) {
      setAuthError(FIREBASE_UNCONFIGURED_MSG);
      throw new Error(FIREBASE_UNCONFIGURED_MSG);
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const formatted = formatUserFacingError(
        err,
        'Unable to send a password reset email right now. Please check the address and try again.'
      );
      setAuthError(formatted);
      throw new Error(formatted);
    }
  };

  const saveProfile = async (updates: { name: string; defaultCurrency: CurrencyCode }) => {
    if (!firebaseUser || !profile) {
      throw new Error('Your session expired. Please sign in again.');
    }
    try {
      await updateUserProfile(firebaseUser.uid, profile.email, updates);
      await updateFirebaseAuthProfile(firebaseUser, { displayName: updates.name.trim() });
      setProfile({
        ...profile,
        name: updates.name.trim(),
        defaultCurrency: updates.defaultCurrency,
      });
    } catch (err) {
      throw new Error(formatUserFacingError(err, 'Unable to save profile changes right now.'));
    }
  };

  const logout = async () => {
    needsProfileSyncRef.current = null;
    if (auth) {
      await signOut(auth);
    }
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isConfigured: isFirebaseConfigured,
        authError,
        clearAuthError,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendPasswordReset,
        saveProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
