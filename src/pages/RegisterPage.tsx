import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { isValidEmail } from '../lib/validation';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../types';

export function RegisterPage() {
  const {
    firebaseUser,
    loading,
    isConfigured,
    registerWithEmail,
    loginWithGoogle,
    authError,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>('PKR');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!loading && firebaseUser) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);

    if (!name.trim()) {
      setLocalError('Enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setLocalError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        name: name.trim(),
        email: email.trim(),
        password,
        defaultCurrency,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    clearAuthError();
    setLocalError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-up failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError =
    localError ||
    authError ||
    (!isConfigured
      ? 'Firebase is not configured yet. Add VITE_FIREBASE_* environment variables in Vercel Project Settings and redeploy.'
      : null);

  return (
    <div className="min-h-screen bg-woday-dark flex flex-col justify-center px-4 py-16">
      <div className="max-w-md w-full mx-auto">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-3 text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display rounded-[10px] hover:text-woday-muted-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark transition-colors duration-200 ease-in-out"
          >
            <BrandMark tone="light" />
            <span>KhataCircle</span>
          </Link>
          <h1 className="mt-6 text-[30px] leading-[1.2] font-normal text-woday-on-dark font-display">
            Create Your Account
          </h1>
          <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-light">
            Set up a shared ledger for your room, apartment, or friend group.
          </p>
        </div>

        <div className="woday-card p-6 sm:p-10 space-y-5">
          {displayError && (
            <div
              role="alert"
              className="p-4 rounded-[10px] bg-woday-light border-2 border-woday-dark flex items-start gap-3 text-[14px] leading-[1.5] text-woday-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          <GoogleAuthButton disabled={submitting} onClick={handleGoogleSignUp} />

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-woday-light" />
            <span className="px-3 text-[12px] leading-[1.5] text-woday-muted-dark">
              or register with email
            </span>
            <div className="flex-grow border-t border-woday-light" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                className="woday-input px-4 py-3"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="woday-input px-4 py-3"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="woday-input px-4 py-3 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-woday-muted-dark hover:text-woday-ink rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-currency"
                  className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
                >
                  Default Currency
                </label>
                <select
                  id="reg-currency"
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                  className="woday-input px-4 py-3"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-[14px] leading-[1.5] text-woday-muted-light">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-woday-on-dark hover:text-woday-muted-light hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark transition-colors duration-200 ease-in-out"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
