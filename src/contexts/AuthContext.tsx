import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { updateUserProfile, upsertUserProfileAndDirectory } from '../services/db';
import type { CurrencyCode, UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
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
  saveProfile: (updates: { name: string; defaultCurrency: CurrencyCode }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseAuthError(error: unknown): string {
  if (!(error instanceof Error)) return 'Authentication failed. Please try again.';
  const msg = error.message;
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method). You can enable it there or use Google Sign-In below.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (msg.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completion.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
  }
  return msg;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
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
        setProfile(ensured);
      } catch (err) {
        console.error('Failed to load user profile:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => setAuthError(null);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const ensured = await upsertUserProfileAndDirectory({
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Member',
        email: user.email || `${user.uid}@users.khatacircle.local`,
      });
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = cred.user;
      const ensured = await upsertUserProfileAndDirectory({
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Member',
        email: user.email || email.trim().toLowerCase(),
      });
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    }
  };

  const registerWithEmail = async (params: {
    name: string;
    email: string;
    password: string;
    defaultCurrency: CurrencyCode;
  }) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      await updateFirebaseAuthProfile(cred.user, {
        displayName: params.name.trim(),
      });
      const ensured = await upsertUserProfileAndDirectory({
        uid: cred.user.uid,
        name: params.name.trim(),
        email: params.email.trim().toLowerCase(),
        defaultCurrency: params.defaultCurrency,
      });
      setProfile(ensured);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    }
  };

  const saveProfile = async (updates: { name: string; defaultCurrency: CurrencyCode }) => {
    if (!firebaseUser || !profile) throw new Error('Not authenticated');
    await updateUserProfile(firebaseUser.uid, profile.email, updates);
    await updateFirebaseAuthProfile(firebaseUser, { displayName: updates.name.trim() });
    setProfile({
      ...profile,
      name: updates.name.trim(),
      defaultCurrency: updates.defaultCurrency,
    });
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authError,
        clearAuthError,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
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
