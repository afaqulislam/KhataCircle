import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { formatUserFacingError } from '../lib/errors';
import { BrandMark } from './AppShell';
import { getButtonClasses } from './ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const readable = formatUserFacingError(
      error,
      'Unable to complete this action right now. Please try again or return to your dashboard.'
    );
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-void glow-bottom-left flex items-center justify-center p-6">
          <div className="relative z-10 max-w-md w-full kc-card p-8 sm:p-10">
            <div className="flex items-center gap-3 mb-6">
              <BrandMark tone="light" />
              <span className="text-[16px] leading-[1.2] font-semibold text-ink">
                KhataCircle
              </span>
            </div>
            <div className="flex items-center gap-3 text-ink mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0 text-lime" aria-hidden="true" />
              <h1 className="text-[24px] leading-[1.2] font-medium text-ink">
                Something Interrupted This View
              </h1>
            </div>
            <p className="text-[14px] text-muted leading-[1.55] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/dashboard')}
              className={getButtonClasses('primary', 'md')}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Return to Dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
