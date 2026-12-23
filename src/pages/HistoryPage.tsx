import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  HistoryFilterBar,
  type TransactionFilter,
} from '../components/history/HistoryFilterBar';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonCardList } from '../components/ui/Skeleton';
import { useAppData } from '../contexts/DataContext';
import { formatMinorCurrency } from '../lib/finance';
import { formatLocalIsoDate } from '../lib/validation';
import type { Group } from '../types';

interface UnifiedHistoryRow {
  id: string;
  kind: 'expense' | 'settlement' | 'activity';
  date: string;
  sortTime: number;
  groupId: string;
  groupName: string;
  category: string;
  memberIdsInvolved: string[];
  title: string;
  subtitle: string;
  amountText: string;
  linkTo?: string;
}

function formatDateHeading(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HistoryPage() {
  const { groups, expenses, settlements, activities, loading } = useAppData();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const groupMap = useMemo(() => {
    const map = new Map<string, Group>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  const allMembers = useMemo(() => {
    const map = new Map<string, string>();
    for (const grp of groups) {
      for (const m of Object.values(grp.members)) {
        if (!map.has(m.uid)) map.set(m.uid, m.name);
      }
    }
    return Array.from(map.entries()).map(([uid, name]) => ({ uid, name }));
  }, [groups]);

  const rows = useMemo(() => {
    const list: UnifiedHistoryRow[] = [];

    for (const exp of expenses) {
      const grp = groupMap.get(exp.groupId);
      const payerName = grp?.members[exp.paidBy]?.name || 'Member';
      list.push({
        id: `exp_${exp.id}`,
        kind: 'expense',
        date: exp.expenseDate,
        sortTime: exp.createdAt?.toMillis?.() ?? new Date(exp.expenseDate).getTime(),
        groupId: exp.groupId,
        groupName: grp?.name || 'Group',
        category: exp.category,
        memberIdsInvolved: [exp.paidBy, ...exp.participantIds],
        title: exp.title,
        subtitle: `Paid by ${payerName} in ${grp?.name || 'Group'} (${exp.category})`,
        amountText: formatMinorCurrency(exp.amountMinor, exp.currency),
        linkTo: `/expenses/${exp.id}`,
      });
    }

    for (const stl of settlements) {
      const grp = groupMap.get(stl.groupId);
      const fromName = grp?.members[stl.fromUserId]?.name || 'Member';
      const toName = grp?.members[stl.toUserId]?.name || 'Member';
      list.push({
        id: `stl_${stl.id}`,
        kind: 'settlement',
        date: stl.settledDate,
        sortTime: stl.createdAt?.toMillis?.() ?? new Date(stl.settledDate).getTime(),
        groupId: stl.groupId,
        groupName: grp?.name || 'Group',
        category: 'Settlement',
        memberIdsInvolved: [stl.fromUserId, stl.toUserId],
        title: `${fromName} pays ${toName}`,
        subtitle: `${stl.status === 'paid' ? 'Paid' : 'Pending'} settlement in ${grp?.name || 'Group'}`,
        amountText: formatMinorCurrency(stl.amountMinor, stl.currency),
        linkTo: `/groups/${stl.groupId}`,
      });
    }

    for (const act of activities) {
      const grp = groupMap.get(act.groupId);
      const d = act.createdAt?.toDate ? act.createdAt.toDate() : new Date();
      list.push({
        id: `act_${act.id}`,
        kind: 'activity',
        date: formatLocalIsoDate(d),
        sortTime: act.createdAt?.toMillis?.() ?? d.getTime(),
        groupId: act.groupId,
        groupName: grp?.name || 'Group',
        category: 'Activity',
        memberIdsInvolved: [act.actorId],
        title: act.summary,
        subtitle: `Logged by ${act.actorName} in ${grp?.name || 'Group'}`,
        amountText: '—',
        linkTo: `/groups/${act.groupId}`,
      });
    }

    return list.sort((a, b) => b.date.localeCompare(a.date) || b.sortTime - a.sortTime);
  }, [expenses, settlements, activities, groupMap]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (typeFilter !== 'all' && row.kind !== typeFilter) return false;
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (memberFilter !== 'all' && !row.memberIdsInvolved.includes(memberFilter)) return false;
      if (dateFrom && row.date < dateFrom) return false;
      if (dateTo && row.date > dateTo) return false;
      if (q && !row.title.toLowerCase().includes(q) && !row.subtitle.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [rows, typeFilter, categoryFilter, memberFilter, dateFrom, dateTo, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groupsMap = new Map<string, UnifiedHistoryRow[]>();
    for (const row of filteredRows) {
      const list = groupsMap.get(row.date) ?? [];
      list.push(row);
      groupsMap.set(row.date, list);
    }
    return Array.from(groupsMap.entries());
  }, [filteredRows]);

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setMemberFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <AppShell title="Transactions">
      <div className="space-y-6">
        <HistoryFilterBar
          typeFilter={typeFilter}
          searchQuery={searchQuery}
          categoryFilter={categoryFilter}
          memberFilter={memberFilter}
          dateFrom={dateFrom}
          dateTo={dateTo}
          members={allMembers}
          onTypeFilterChange={setTypeFilter}
          onSearchChange={setSearchQuery}
          onCategoryChange={setCategoryFilter}
          onMemberChange={setMemberFilter}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
          onReset={resetFilters}
        />

        {loading ? (
          <SkeletonCardList count={5} label="Loading transactions" />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No Matching Transactions"
            description="Change your search terms, category, member, or date range to view records."
            actionLabel="Clear Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(([dateKey, items]) => (
              <section key={dateKey} className="woday-card overflow-hidden">
                <div className="px-6 py-3 bg-woday-dark border-b border-woday-muted-light/20 flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-woday-on-dark font-display">
                    {formatDateHeading(dateKey)}
                  </h2>
                  <span className="text-xs text-woday-muted-light tabular-nums">
                    {items.length} {items.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <div className="divide-y divide-woday-muted-light/30">
                  {items.map((row) => {
                    const content = (
                      <div className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-woday-light/60 transition-colors">
                        <div className="flex items-center gap-4 min-w-0">
                          <CategoryIcon category={row.category} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-woday-ink truncate">
                              {row.title}
                            </p>
                            <p className="text-xs text-woday-muted-dark mt-1 truncate">
                              {row.subtitle}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm font-semibold tabular-nums text-woday-ink shrink-0">
                          {row.amountText}
                        </p>
                      </div>
                    );

                    return row.linkTo ? (
                      <Link
                        key={row.id}
                        to={row.linkTo}
                        className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-woday-dark"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div key={row.id}>{content}</div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
