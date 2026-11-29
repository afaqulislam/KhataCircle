import { formatMinorCurrency } from '../../lib/finance';
import type { CurrencyCode } from '../../types';

export interface TimelinePoint {
  date: string;
  label: string;
  amountMinor: number;
  count: number;
}

interface ExpenseTimelineChartProps {
  timelineData: TimelinePoint[];
  activePoint: TimelinePoint | null;
  maxTimelineAmount: number;
  currency: CurrencyCode;
  onSelectDate: (date: string) => void;
}

export function ExpenseTimelineChart({
  timelineData,
  activePoint,
  maxTimelineAmount,
  currency,
  onSelectDate,
}: ExpenseTimelineChartProps) {
  return (
    <section className="lg:col-span-7 woday-card p-6 sm:p-8 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
            Spending by Date
          </h2>
          <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
            Recorded group expenses in {currency}
          </p>
        </div>
        {activePoint && (
          <div className="text-right">
            <p className="text-[12px] leading-[1.5] text-woday-muted-dark">
              {activePoint.date} ({activePoint.count} {activePoint.count === 1 ? 'bill' : 'bills'})
            </p>
            <p className="text-[16px] leading-[1.5] font-bold text-woday-ink font-display tabular-nums">
              {formatMinorCurrency(activePoint.amountMinor, currency)}
            </p>
          </div>
        )}
      </div>

      <div className="h-44 flex items-end gap-2 sm:gap-3 pt-4 border-b border-woday-light pb-2">
        {timelineData.map((pt) => {
          const pct = Math.max(8, Math.round((pt.amountMinor / maxTimelineAmount) * 100));
          const isActive = activePoint?.date === pt.date;
          return (
            <button
              key={pt.date}
              type="button"
              onMouseEnter={() => onSelectDate(pt.date)}
              onFocus={() => onSelectDate(pt.date)}
              onClick={() => onSelectDate(pt.date)}
              aria-pressed={isActive}
              aria-label={`${pt.date}: ${formatMinorCurrency(pt.amountMinor, currency)}`}
              className="flex-1 h-full flex flex-col items-center justify-end gap-2 group rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark min-w-[24px] cursor-pointer"
            >
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full max-w-[34px] rounded-t-[10px] transition-[background-color] duration-200 ease-in-out ${
                    isActive
                      ? 'bg-woday-dark'
                      : 'bg-woday-muted-light/50 group-hover:bg-woday-muted-dark'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 pt-2">
        {timelineData.map((pt) => (
          <span
            key={pt.date}
            className="flex-1 text-center text-[12px] leading-[1.5] tabular-nums text-woday-muted-dark truncate"
          >
            {pt.label}
          </span>
        ))}
      </div>
    </section>
  );
}
