import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from './AppShell';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-woday-light flex items-center justify-center p-6">
        <div
          role="status"
          aria-busy="true"
          aria-label="Checking your session"
          className="woday-card px-8 py-6 flex flex-col items-center gap-3"
        >
          <BrandMark tone="dark" />
          <div className="flex items-center gap-2 text-[14px] leading-[1.5] text-woday-muted-dark mt-1">
            <Loader2 className="w-4 h-4 animate-spin text-woday-ink" aria-hidden="true" />
            <span>Checking your session</span>
          </div>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
