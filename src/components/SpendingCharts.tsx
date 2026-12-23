import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { CurrencyCode, Expense } from '../types';
import { CategoryBreakdownCard } from './charts/CategoryBreakdownCard';
import { ExpenseTimelineChart } from './charts/ExpenseTimelineChart';

export function SpendingCharts({
  expenses,
  currency,
}: {
  expenses: Expense[];
  currency: CurrencyCode;
}) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const currencyExpenses = useMemo(
    () => expenses.filter((e) => e.currency === currency),
    [expenses, currency]
  );

  const timelineData = useMemo(() => {
    const byDate = new Map<string, { amountMinor: number; count: number }>();
    for (const exp of currencyExpenses) {
      const prev = byDate.get(exp.expenseDate) ?? { amountMinor: 0, count: 0 };
      byDate.set(exp.expenseDate, {
        amountMinor: prev.amountMinor + exp.amountMinor,
        count: prev.count + 1,
      });
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([date, info]) => ({
        date,
        label: date.slice(5),
        amountMinor: info.amountMinor,
        count: info.count,
      }));
  }, [currencyExpenses]);

  const maxTimelineAmount = useMemo(() => {
    const max = timelineData.reduce((m, d) => Math.max(m, d.amountMinor), 0);
    return max > 0 ? max : 1;
  }, [timelineData]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;
    for (const exp of currencyExpenses) {
      totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amountMinor);
      grandTotal += exp.amountMinor;
    }
    return {
      grandTotal,
      items: Array.from(totals.entries())
        .sort(([, a], [, b]) => b - a)
        .map(([category, amountMinor]) => ({
          category,
          amountMinor,
          percent: grandTotal > 0 ? Math.round((amountMinor / grandTotal) * 100) : 0,
        })),
    };
  }, [currencyExpenses]);

  const activePoint =
    timelineData.find((d) => d.date === hoveredDate) ??
    timelineData[timelineData.length - 1] ??
    null;

  if (currencyExpenses.length === 0) {
    return (
      <div className="kc-card p-6 flex items-center gap-4">
        <div className="w-10 h-10 rounded-[12px] bg-lime-tint border border-hairline-hot flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5 text-lime" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-[18px] leading-[1.2] font-medium text-ink">
            Spending Analytics ({currency})
          </h2>
          <p className="text-[13px] leading-[1.5] text-muted mt-1">
            Daily spending totals and category shares appear here once you record bills in{' '}
            {currency}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <ExpenseTimelineChart
        timelineData={timelineData}
        activePoint={activePoint}
        maxTimelineAmount={maxTimelineAmount}
        currency={currency}
        onSelectDate={setHoveredDate}
      />
      <CategoryBreakdownCard
        items={categoryBreakdown.items}
        grandTotal={categoryBreakdown.grandTotal}
        currency={currency}
      />
    </div>
  );
}
