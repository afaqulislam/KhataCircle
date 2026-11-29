import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Expense, Group } from '../../types';
import { CategoryIcon } from '../ui/CategoryIcon';

interface GroupExpensesCardProps {
  group: Group;
  totalCount: number;
  expenses: Expense[];
  searchQuery: string;
  currentUserId?: string;
  onSearchChange: (q: string) => void;
}

export function GroupExpensesCard({
  group,
  totalCount,
  expenses,
  searchQuery,
  currentUserId,
  onSearchChange,
}: GroupExpensesCardProps) {
  return (
    <section className="woday-card overflow-hidden">
      <div className="px-6 py-4 border-b border-woday-light flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
          Recorded Bills ({expenses.length})
        </h2>
        {totalCount > 0 && (
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-woday-muted-dark absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter group bills..."
              aria-label="Filter group bills"
              className="woday-input pl-9 pr-3 py-2"
            />
          </div>
        )}
      </div>

      {totalCount === 0 ? (
        <div className="p-8 text-center">
          <p className="text-[14px] leading-[1.5] text-woday-muted-dark">
            No bills recorded in this group yet.
          </p>
          <Link
            to={`/expenses/new?groupId=${group.id}`}
            className="mt-3 inline-flex items-center gap-2 text-[14px] leading-[1.5] font-semibold text-woday-ink hover:text-woday-muted-dark hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add First Expense</span>
          </Link>
        </div>
      ) : expenses.length === 0 ? (
        <div className="p-8 text-center text-[14px] leading-[1.5] text-woday-muted-dark">
          No bills match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="divide-y divide-woday-light">
          {expenses.map((exp) => {
            const payerName =
              exp.paidBy === currentUserId
                ? 'You'
                : group.members[exp.paidBy]?.name || 'Member';
            const myShare = currentUserId ? exp.splits[currentUserId] ?? 0 : 0;

            return (
              <Link
                key={exp.id}
                to={`/expenses/${exp.id}`}
                className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-woday-light transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <CategoryIcon category={exp.category} />
                  <div className="min-w-0">
                    <p className="text-[14px] leading-[1.5] font-semibold text-woday-ink truncate">
                      {exp.title}
                    </p>
                    <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1 truncate">
                      Paid by {payerName} on {exp.expenseDate} ({exp.category},{' '}
                      {exp.splitMethod === 'equal' ? 'equal split' : 'custom split'})
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[14px] leading-[1.5] font-bold text-woday-ink tabular-nums">
                    {formatMinorCurrency(exp.amountMinor, exp.currency)}
                  </p>
                  <p className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums mt-1">
                    Share: {formatMinorCurrency(myShare, exp.currency)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
