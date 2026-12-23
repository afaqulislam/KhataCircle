import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatUserFacingError } from '../lib/errors';
import { isValidEmail } from '../lib/validation';

export function LoginPage() {
  const {
    firebaseUser,
    loading,
    loginWithEmail,
    loginWithGoogle,
    sendPasswordReset,
    authError,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!loading && firebaseUser) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);
    setResetSuccess(null);

    if (!email.trim() || !password) {
      setLocalError('Enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setLocalError(formatUserFacingError(err, 'Unable to sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);
    setResetSuccess(null);

    if (!isValidEmail(email)) {
      setLocalError('Enter a valid email address to receive a password reset link.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setResetSuccess(
        'If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.'
      );
    } catch (err) {
      setLocalError(
        formatUserFacingError(
          err,
          'Unable to send a password reset email right now. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearAuthError();
    setLocalError(null);
    setResetSuccess(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setLocalError(formatUserFacingError(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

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
            {resetMode ? 'Reset Your Password' : 'Sign In to Your Ledger'}
          </h1>
          <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-light">
            {resetMode
              ? 'Enter your registered email and we will send a reset link.'
              : 'View your shared groups, net balances, and recent bills.'}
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

          {resetSuccess && (
            <div
              role="status"
              className="p-4 rounded-[10px] bg-woday-light border border-woday-dark flex items-start gap-3 text-[14px] leading-[1.5] text-woday-ink"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <span>{resetSuccess}</span>
            </div>
          )}

          {!resetMode ? (
            <>
              <GoogleAuthButton disabled={submitting} onClick={handleGoogleSignIn} />

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-woday-light" />
                <span className="px-3 text-[12px] leading-[1.5] text-woday-muted-dark">
                  or use email
                </span>
                <div className="flex-grow border-t border-woday-light" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="woday-input px-4 py-3"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="login-password"
                      className="block text-[12px] leading-[1.5] font-semibold text-woday-ink"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        clearAuthError();
                        setLocalError(null);
                        setResetSuccess(null);
                        setResetMode(true);
                      }}
                      className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark hover:text-woday-ink hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="woday-input px-4 py-3 pr-12"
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

                <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
                  {submitting ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>
            </>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
                >
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="woday-input px-4 py-3"
                  required
                />
              </div>

              <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
                {submitting ? 'Sending Link...' : 'Send Reset Link'}
              </Button>

              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setLocalError(null);
                  setResetSuccess(null);
                  setResetMode(false);
                }}
                className="w-full py-2 text-[13px] font-semibold text-woday-muted-dark hover:text-woday-ink hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-[14px] leading-[1.5] text-woday-muted-light">
          New to KhataCircle?{' '}
          <Link
            to="/register"
            className="font-semibold text-woday-on-dark hover:text-woday-muted-light hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark transition-colors duration-200 ease-in-out"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
