import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getButtonClasses } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: EmptyStateProps) {
  return (
    <div role="status" className="kc-card p-10 sm:p-12 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-card-raised border border-hairline-hot text-lime mb-5">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h2 className="text-[24px] leading-[1.25] font-semibold text-ink font-display">
        {title}
      </h2>
      <p className="mt-2.5 text-[15px] leading-[1.6] text-muted max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && actionTo && (
        <div className="mt-7">
          <Link to={actionTo} className={getButtonClasses('primary', 'md')}>
            {actionLabel}
          </Link>
        </div>
      )}
      {actionLabel && onAction && !actionTo && (
        <div className="mt-7">
          <button
            type="button"
            onClick={onAction}
            className={getButtonClasses('primary', 'md')}
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
