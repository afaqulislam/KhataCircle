import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatUserFacingError } from '../lib/errors';
import { isValidEmail } from '../lib/validation';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../types';

export function RegisterPage() {
  const { firebaseUser, loading, registerWithEmail, loginWithGoogle, authError, clearAuthError } =
    useAuth();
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
      setLocalError(
        formatUserFacingError(err, 'Unable to create account right now. Please try again.')
      );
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
      setLocalError(formatUserFacingError(err, 'Google sign-up failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-void glow-bottom-left flex flex-col justify-center px-4 py-16">
      <div className="relative z-10 max-w-md w-full mx-auto">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-3 text-[16px] leading-[1.2] font-semibold text-ink rounded-[12px] hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors duration-200"
          >
            <BrandMark tone="light" />
            <span>KhataCircle</span>
          </Link>
          <h1 className="mt-6 text-[32px] leading-[1.15] tracking-[-0.02em] font-medium text-ink">
            Create Your Account
          </h1>
          <p className="mt-2 text-[14px] leading-[1.55] text-muted">
            Set up a shared ledger for your room, apartment, or friend group.
          </p>
        </div>

        <div className="kc-card p-6 sm:p-9 space-y-5">
          {displayError && (
            <div
              role="alert"
              className="p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          <GoogleAuthButton disabled={submitting} onClick={handleGoogleSignUp} />

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-hairline" />
            <span className="px-3 text-[12px] leading-[1.5] text-faint">
              or register with email
            </span>
            <div className="flex-grow border-t border-hairline" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-[12px] leading-[1.5] font-medium text-muted mb-2"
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
                className="kc-input px-4 py-3"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[12px] leading-[1.5] font-medium text-muted mb-2"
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
                className="kc-input px-4 py-3"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-[12px] leading-[1.5] font-medium text-muted mb-2"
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
                    className="kc-input px-4 py-3 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-faint hover:text-ink rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors cursor-pointer"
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
                  className="block text-[12px] leading-[1.5] font-medium text-muted mb-2"
                >
                  Default Currency
                </label>
                <select
                  id="reg-currency"
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                  className="kc-input px-4 py-3"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-[14px] leading-[1.5] text-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-lime hover:text-lime-hover hover:underline rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
