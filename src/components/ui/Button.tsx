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
    'inline-flex items-center justify-center gap-2 font-display leading-none rounded-[16px] transition-[background-color,color,border-color,transform,opacity] duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-lime disabled:opacity-45 disabled:pointer-events-none cursor-pointer';

  const sizeMap: Record<ButtonSize, string> = {
    sm: 'px-4 py-2.5 text-[13px] font-semibold min-h-[40px]',
    md: 'px-6 py-3.5 text-[15px] font-semibold min-h-[48px]',
    lg: 'px-9 py-4 text-[15px] sm:text-[16px] font-semibold min-h-[56px]',
  };

  const variantMap: Record<ButtonVariant, string> = {
    primary: 'bg-lime text-black hover:bg-lime-hover hover:-translate-y-0.5 active:translate-y-0',
    inverted:
      'bg-white text-black hover:bg-lime hover:-translate-y-0.5 active:translate-y-0 uppercase tracking-[0.02em] font-medium',
    secondary:
      'bg-card-raised text-ink border border-hairline hover:bg-card-hover hover:border-hairline-hot',
    ghost: 'bg-transparent text-muted hover:text-ink hover:bg-white/[0.06]',
    danger:
      'bg-card-raised text-ink border border-white/30 hover:bg-white hover:text-black active:translate-y-0',
    success: 'bg-lime text-black hover:bg-lime-hover hover:-translate-y-0.5 active:translate-y-0',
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
