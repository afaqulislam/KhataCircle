import React, { useId, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string;
  tone?: 'light' | 'dark';
  children?: React.ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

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
        className="inline-flex items-center justify-center min-w-[24px] min-h-[24px] p-1 text-faint hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime rounded-[10px] transition-colors cursor-pointer"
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
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-[14px] bg-card-raised border border-hairline-hot text-ink text-[12px] leading-[1.5] z-40 pointer-events-none"
        >
          {content}
        </span>
      )}
    </span>
  );
}
