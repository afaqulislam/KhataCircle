import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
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
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable) as { error?: string };
      if (parsed.error) {
        readable = 'Unable to complete this action right now. Please try again or return to your dashboard.';
      }
    } catch {
      if (readable.includes('Firebase:') || readable.includes('Firestore')) {
        readable = 'Unable to complete this action right now. Please try again shortly.';
      }
    }
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-woday-dark flex items-center justify-center p-6">
          <div className="max-w-md w-full woday-card p-8 sm:p-10">
            <div className="flex items-center gap-3 mb-6">
              <BrandMark tone="dark" />
              <span className="text-[16px] leading-[1.2] font-bold text-woday-ink font-display">
                KhataCircle
              </span>
            </div>
            <div className="flex items-center gap-3 text-woday-ink mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h1 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                Something Interrupted This View
              </h1>
            </div>
            <p className="text-[14px] text-woday-muted-dark leading-[1.5] mb-6">
              {this.state.message}
            </p>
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
