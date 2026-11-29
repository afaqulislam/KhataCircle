import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'inverted';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function getButtonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className = ''
): string {
  const base =
    'inline-flex items-center justify-center gap-2 font-display font-normal leading-[1.2] rounded-[20px] transition-[background-color,color,opacity] duration-200 ease-in-out whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const sizeMap: Record<ButtonSize, string> = {
    sm: 'px-4 py-2 text-[14px] leading-[1.5] min-h-[36px]',
    md: 'px-6 py-4 text-[14px] leading-[1.5] min-h-[44px]',
    lg: 'px-6 py-4 text-[16px] leading-[1.5] min-h-[48px]',
  };

  const variantMap: Record<ButtonVariant, string> = {
    primary:
      'bg-woday-dark text-woday-on-dark hover:bg-woday-btn-hover active:bg-woday-btn-active focus-visible:outline-woday-dark',
    inverted:
      'bg-woday-surface text-woday-ink hover:bg-woday-light active:bg-woday-light focus-visible:outline-woday-on-dark',
    secondary:
      'bg-woday-surface text-woday-ink border border-woday-muted-light hover:bg-woday-light active:bg-woday-light focus-visible:outline-woday-dark',
    ghost:
      'bg-transparent text-woday-muted-dark hover:bg-woday-light hover:text-woday-ink focus-visible:outline-woday-dark',
    danger:
      'bg-woday-surface text-woday-ink border-2 border-woday-dark hover:bg-woday-dark hover:text-woday-on-dark active:bg-woday-btn-active focus-visible:outline-woday-dark',
    success:
      'bg-woday-dark text-woday-on-dark hover:bg-woday-btn-hover active:bg-woday-btn-active focus-visible:outline-woday-dark',
  };

  return `${base} ${sizeMap[size]} ${variantMap[variant]} ${className}`.trim();
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={getButtonClasses(variant, size, className)}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
