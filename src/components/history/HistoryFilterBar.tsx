import { Search } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../../types';
import { Button } from '../ui/Button';
import { SegmentedTabs } from '../ui/SegmentedTabs';

export type TransactionFilter = 'all' | 'expense' | 'settlement' | 'activity';

const TYPE_FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'expense', label: 'Expenses' },
  { id: 'settlement', label: 'Settlements' },
  { id: 'activity', label: 'Activity' },
] as const;

interface HistoryFilterBarProps {
  typeFilter: TransactionFilter;
  searchQuery: string;
  categoryFilter: string;
  memberFilter: string;
  dateFrom: string;
  dateTo: string;
  members: { uid: string; name: string }[];
  onTypeFilterChange: (filter: TransactionFilter) => void;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onMemberChange: (uid: string) => void;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  onReset: () => void;
}

export function HistoryFilterBar({
  typeFilter,
  searchQuery,
  categoryFilter,
  memberFilter,
  dateFrom,
  dateTo,
  members,
  onTypeFilterChange,
  onSearchChange,
  onCategoryChange,
  onMemberChange,
  onDateFromChange,
  onDateToChange,
  onReset,
}: HistoryFilterBarProps) {
  return (
    <section className="kc-card p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedTabs
          ariaLabel="Transaction type filter"
          options={TYPE_FILTER_OPTIONS}
          value={typeFilter}
          onChange={onTypeFilterChange}
          size="md"
          className="overflow-x-auto max-w-full"
        />

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-faint absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search transactions..."
              aria-label="Search transactions"
              className="kc-input pl-10 pr-3 py-2"
            />
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            Reset
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="flt-cat" className="block text-[12px] font-medium text-faint mb-1.5">
            Category
          </label>
          <select
            id="flt-cat"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="kc-input px-3 py-2"
          >
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="flt-member" className="block text-[12px] font-medium text-faint mb-1.5">
            Member
          </label>
          <select
            id="flt-member"
            value={memberFilter}
            onChange={(e) => onMemberChange(e.target.value)}
            className="kc-input px-3 py-2"
          >
            <option value="all">All members</option>
            {members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="flt-from" className="block text-[12px] font-medium text-faint mb-1.5">
            From Date
          </label>
          <input
            id="flt-from"
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            className="kc-input px-3 py-2"
          />
        </div>

        <div>
          <label htmlFor="flt-to" className="block text-[12px] font-medium text-faint mb-1.5">
            To Date
          </label>
          <input
            id="flt-to"
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            className="kc-input px-3 py-2"
          />
        </div>
      </div>
    </section>
  );
}
