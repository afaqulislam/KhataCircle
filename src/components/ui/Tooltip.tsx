import React, { useId, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string;
  tone?: 'light' | 'dark';
  children?: React.ReactNode;
}

export function Tooltip({ content, tone = 'light', children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  const triggerClasses =
    tone === 'dark'
      ? 'text-woday-muted-light hover:text-woday-on-dark focus-visible:outline-woday-on-dark'
      : 'text-woday-muted-dark hover:text-woday-ink focus-visible:outline-woday-dark';

  const bubbleClasses =
    tone === 'dark'
      ? 'bg-woday-surface text-woday-ink border border-woday-muted-light/30'
      : 'bg-woday-dark text-woday-on-dark';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className={`inline-flex items-center justify-center min-w-[24px] min-h-[24px] p-1 focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer ${triggerClasses}`}
        aria-label={content}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
      >
        {children ?? <HelpCircle className="w-4 h-4" aria-hidden="true" />}
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-[10px] text-[12px] leading-[1.5] z-40 pointer-events-none transition-opacity duration-[400ms] ease-out ${bubbleClasses}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
