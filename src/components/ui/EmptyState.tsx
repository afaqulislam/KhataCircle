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
    <div role="status" className="woday-card p-8 sm:p-10 text-center">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-[10px] bg-woday-light text-woday-ink mb-4">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
        {title}
      </h2>
      <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && actionTo && (
        <div className="mt-6">
          <Link to={actionTo} className={getButtonClasses('primary', 'md')}>
            {actionLabel}
          </Link>
        </div>
      )}
      {actionLabel && onAction && !actionTo && (
        <div className="mt-6">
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
