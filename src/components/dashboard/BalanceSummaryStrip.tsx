import { ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { CurrencyCode } from '../../types';
import { SkeletonCardList, SkeletonLine } from '../ui/Skeleton';
import { Tooltip } from '../ui/Tooltip';

interface BalanceSummaryStripProps {
  loading: boolean;
  currency: CurrencyCode;
  totalGroupExpensesMinor: number;
  totalPaidByUserMinor: number;
  youOweMinor: number;
  owedToYouMinor: number;
  currencyGroupsCount: number;
}

export function BalanceSummaryStrip({
  loading,
  currency,
  totalGroupExpensesMinor,
  totalPaidByUserMinor,
  youOweMinor,
  owedToYouMinor,
  currencyGroupsCount,
}: BalanceSummaryStripProps) {
  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading balance summary"
        className="space-y-6"
      >
        <div className="woday-dark-block p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="woday-card p-6 space-y-3">
              <SkeletonLine className="h-3 w-28" />
              <SkeletonLine className="h-7 w-36" />
              <SkeletonLine className="h-3 w-24" />
            </div>
          ))}
        </div>
        <SkeletonCardList count={4} />
      </div>
    );
  }

  return (
    <div className="woday-dark-block p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="woday-card p-6">
        <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
          Total Group Expenses
        </p>
        <p className="mt-2 text-[26px] leading-[1.2] font-bold text-woday-ink font-display tabular-nums">
          {formatMinorCurrency(totalGroupExpensesMinor, currency)}
        </p>
        <p className="mt-2 text-[12px] leading-[1.5] text-woday-muted-dark">
          {currencyGroupsCount} {currencyGroupsCount === 1 ? 'group' : 'groups'} in {currency}
        </p>
      </div>

      <div className="woday-card p-6">
        <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
          Total You Paid
        </p>
        <p className="mt-2 text-[26px] leading-[1.2] font-bold text-woday-ink font-display tabular-nums">
          {formatMinorCurrency(totalPaidByUserMinor, currency)}
        </p>
        <p className="mt-2 text-[12px] leading-[1.5] text-woday-muted-dark">
          Bills covered out of pocket
        </p>
      </div>

      <div className="woday-card p-6">
        <div className="flex items-center gap-2">
          <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">You Owe</p>
          <Tooltip content="Sum of your negative net balances across active groups in this currency (Share minus Paid, adjusted for recorded settlements)." />
        </div>
        <p className="mt-2 text-[26px] leading-[1.2] font-bold text-woday-ink font-display tabular-nums">
          {formatMinorCurrency(youOweMinor, currency)}
        </p>
        <p className="mt-2 text-[12px] leading-[1.5] text-woday-muted-dark inline-flex items-center gap-1">
          {youOweMinor > 0 ? (
            <>
              <ArrowDownRight className="w-4 h-4 shrink-0 text-woday-ink" aria-hidden="true" />
              <span>Outstanding payable balance</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0 text-woday-ink" aria-hidden="true" />
              <span>No pending dues</span>
            </>
          )}
        </p>
      </div>

      <div className="woday-card p-6">
        <div className="flex items-center gap-2">
          <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
            You Are Owed
          </p>
          <Tooltip content="Sum of your positive net balances across active groups in this currency (Paid minus Share, adjusted for recorded settlements)." />
        </div>
        <p className="mt-2 text-[26px] leading-[1.2] font-bold text-woday-ink font-display tabular-nums">
          {formatMinorCurrency(owedToYouMinor, currency)}
        </p>
        <p className="mt-2 text-[12px] leading-[1.5] text-woday-muted-dark inline-flex items-center gap-1">
          {owedToYouMinor > 0 ? (
            <>
              <ArrowUpRight className="w-4 h-4 shrink-0 text-woday-ink" aria-hidden="true" />
              <span>Receivable from group members</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0 text-woday-ink" aria-hidden="true" />
              <span>All settled</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
