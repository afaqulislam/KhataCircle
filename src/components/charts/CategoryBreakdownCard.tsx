import { formatMinorCurrency } from '../../lib/finance';
import type { CurrencyCode } from '../../types';
import { CategoryIcon } from '../ui/CategoryIcon';

const CATEGORY_SWATCH_TONES = [
  'bg-lime',
  'bg-white/85',
  'bg-white/55',
  'bg-white/30',
  'bg-white/15',
];

export interface CategoryBreakdownItem {
  category: string;
  amountMinor: number;
  percent: number;
}

interface CategoryBreakdownCardProps {
  items: CategoryBreakdownItem[];
  grandTotal: number;
  currency: CurrencyCode;
}

export function CategoryBreakdownCard({
  items,
  grandTotal,
  currency,
}: CategoryBreakdownCardProps) {
  return (
    <section className="lg:col-span-5 kc-card p-6 sm:p-7 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[20px] leading-[1.2] font-medium text-ink">By Category</h2>
            <p className="text-[12px] leading-[1.5] text-faint mt-1">
              Share of {currency} spending
            </p>
          </div>
          <p className="text-[16px] leading-[1.4] font-semibold text-ink tabular-nums">
            {formatMinorCurrency(grandTotal, currency)}
          </p>
        </div>

        <div
          role="img"
          aria-label={`Category spending breakdown: ${items
            .map((item) => `${item.category} ${item.percent}%`)
            .join(', ')}`}
          className="h-2.5 w-full rounded-full bg-surface-alt overflow-hidden flex gap-1 mb-6"
        >
          {items.map((item, idx) => (
            <div
              key={item.category}
              style={{ width: `${Math.max(item.percent, 2)}%` }}
              title={`${item.category}: ${item.percent}%`}
              className={`rounded-full ${
                CATEGORY_SWATCH_TONES[idx % CATEGORY_SWATCH_TONES.length]
              }`}
            />
          ))}
        </div>

        <div className="space-y-3">
          {items.slice(0, 5).map((item, idx) => (
            <div key={item.category} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CategoryIcon category={item.category} size="sm" />
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      CATEGORY_SWATCH_TONES[idx % CATEGORY_SWATCH_TONES.length]
                    }`}
                  />
                  <p className="text-[14px] leading-[1.5] font-medium text-ink truncate">
                    {item.category}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[14px] leading-[1.5] font-semibold text-ink tabular-nums">
                  {formatMinorCurrency(item.amountMinor, currency)}
                </p>
                <p className="text-[12px] leading-[1.5] text-faint tabular-nums">
                  {item.percent}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
