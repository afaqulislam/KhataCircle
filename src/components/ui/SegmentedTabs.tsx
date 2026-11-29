import React, { useRef } from 'react';

export interface TabOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  size = 'sm',
  className = '',
}: SegmentedTabsProps<T>) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % options.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + options.length) % options.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = options.length - 1;
    }

    if (nextIdx >= 0) {
      e.preventDefault();
      const target = options[nextIdx];
      onChange(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const paddingClass =
    size === 'md' ? 'px-4 py-2 min-h-[36px]' : 'px-3 py-2 min-h-[32px]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 p-1 bg-woday-light rounded-[20px] ${className}`.trim()}
    >
      {options.map((opt, idx) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`${paddingClass} text-[12px] leading-[1.5] font-semibold rounded-[10px] transition-[background-color,color] duration-200 ease-in-out whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer ${
              selected
                ? 'bg-woday-dark text-woday-on-dark'
                : 'text-woday-muted-dark hover:text-woday-ink'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
