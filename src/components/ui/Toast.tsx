import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'error'
                ? AlertCircle
                : Info;
          const tone =
            toast.variant === 'error'
              ? 'bg-woday-surface text-woday-ink border-2 border-woday-dark'
              : 'bg-woday-dark text-woday-on-dark border border-woday-dark';
          const closeTone =
            toast.variant === 'error'
              ? 'text-woday-muted-dark hover:text-woday-ink focus-visible:outline-woday-dark'
              : 'text-woday-muted-light hover:text-woday-on-dark focus-visible:outline-woday-on-dark';

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 px-4 py-4 rounded-[20px] ${tone} transition-opacity duration-[400ms] ease-out`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <p className="text-[14px] leading-[1.5] flex-1">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className={`min-w-[36px] min-h-[36px] -mr-1 -my-1 inline-flex items-center justify-center rounded-[10px] transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer ${closeTone}`}
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
