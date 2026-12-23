import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, FolderPlus, Plus, Users } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ActiveGroupsStrip } from '../components/dashboard/ActiveGroupsStrip';
import { BalanceSummaryStrip } from '../components/dashboard/BalanceSummaryStrip';
import { SpendingCharts } from '../components/SpendingCharts';
import { getButtonClasses } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import { calculateGroupBalances, formatMinorCurrency } from '../lib/finance';
import type { CurrencyCode } from '../types';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

export function DashboardPage() {
  const { profile } = useAuth();
  const { groups, expenses, settlements, activities, loading, dataError } = useAppData();

  const availableCurrencies = useMemo(() => {
    const set = new Set<CurrencyCode>();
    groups.forEach((g) => set.add(g.currency));
    if (set.size === 0 && profile?.defaultCurrency) {
      set.add(profile.defaultCurrency);
    }
    return Array.from(set);
  }, [groups, profile?.defaultCurrency]);

  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode | ''>('');
  const activeCurrency: CurrencyCode =
    (selectedCurrency && availableCurrencies.includes(selectedCurrency)
      ? selectedCurrency
      : availableCurrencies[0]) ||
    profile?.defaultCurrency ||
    'PKR';

  const stats = useMemo(() => {
    if (!profile) {
      return {
        totalGroupExpensesMinor: 0,
        totalPaidByUserMinor: 0,
        youOweMinor: 0,
        owedToYouMinor: 0,
        activeGroupsCount: 0,
        currencyGroupsCount: 0,
      };
    }

    const currencyGroups = groups.filter((g) => g.currency === activeCurrency);
    let totalGroupExpensesMinor = 0;
    let totalPaidByUserMinor = 0;
    let youOweMinor = 0;
    let owedToYouMinor = 0;

    for (const grp of currencyGroups) {
      const grpExpenses = expenses.filter((e) => e.groupId === grp.id);
      const grpSettlements = settlements.filter((s) => s.groupId === grp.id);

      for (const e of grpExpenses) {
        totalGroupExpensesMinor += e.amountMinor;
        if (e.paidBy === profile.uid) totalPaidByUserMinor += e.amountMinor;
      }

      const balances = calculateGroupBalances(grp.memberIds, grpExpenses, grpSettlements);
      const myBalance = balances[profile.uid]?.netBalanceMinor ?? 0;
      if (myBalance > 0) owedToYouMinor += myBalance;
      else if (myBalance < 0) youOweMinor += Math.abs(myBalance);
    }

    return {
      totalGroupExpensesMinor,
      totalPaidByUserMinor,
      youOweMinor,
      owedToYouMinor,
      activeGroupsCount: groups.length,
      currencyGroupsCount: currencyGroups.length,
    };
  }, [groups, expenses, settlements, profile, activeCurrency]);

  const groupMap = useMemo(() => {
    const map = new Map<string, (typeof groups)[number]>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  const recentExpenses = useMemo(
    () => expenses.filter((e) => e.currency === activeCurrency).slice(0, 6),
    [expenses, activeCurrency]
  );
  const recentActivities = useMemo(() => activities.slice(0, 5), [activities]);
  const firstName = profile?.name?.split(' ')[0] || 'there';

  return (
    <AppShell
      title="Overview"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/groups/new"
            className={getButtonClasses('secondary', 'sm', 'hidden sm:inline-flex')}
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>New Group</span>
          </Link>
          <Link to="/expenses/new" className={getButtonClasses('primary', 'sm')}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Record Expense</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-[30px] leading-[1.2] font-normal text-woday-ink font-display">
              {getGreeting()}, {firstName}
            </h2>
            <p className="mt-1 text-[14px] leading-[1.5] text-woday-muted-dark">
              Balances across{' '}
              <span className="font-semibold text-woday-ink tabular-nums">
                {stats.activeGroupsCount}
              </span>{' '}
              active {stats.activeGroupsCount === 1 ? 'group' : 'groups'}.
            </p>
          </div>

          {availableCurrencies.length > 1 && (
            <SegmentedTabs
              ariaLabel="Display currency"
              options={availableCurrencies.map((curr) => ({ id: curr, label: curr }))}
              value={activeCurrency}
              onChange={setSelectedCurrency}
              className="self-start sm:self-auto"
            />
          )}
        </div>

        {dataError && (
          <div
            role="alert"
            className="p-4 rounded-[10px] bg-woday-surface border-2 border-woday-dark flex items-start gap-3 text-[14px] leading-[1.5] text-woday-ink"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
            <span>{dataError}</span>
          </div>
        )}

        <BalanceSummaryStrip
          loading={loading}
          currency={activeCurrency}
          totalGroupExpensesMinor={stats.totalGroupExpensesMinor}
          totalPaidByUserMinor={stats.totalPaidByUserMinor}
          youOweMinor={stats.youOweMinor}
          owedToYouMinor={stats.owedToYouMinor}
          currencyGroupsCount={stats.currencyGroupsCount}
        />

        {!loading && groups.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Create Your First Group"
            description="Start a ledger for your hostel room, apartment, or trip to invite roommates, record bills, and settle up cleanly."
            actionLabel="Create Group"
            actionTo="/groups/new"
          />
        ) : (
          !loading && (
            <>
              <SpendingCharts expenses={expenses} currency={activeCurrency} />

              <ActiveGroupsStrip
                groups={groups}
                expenses={expenses}
                settlements={settlements}
                currentUserId={profile?.uid}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 woday-card overflow-hidden">
                  <div className="px-6 py-4 border-b border-woday-light flex items-center justify-between">
                    <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                      Recent Transactions
                    </h2>
                    <Link
                      to="/history"
                      className="text-[14px] leading-[1.5] font-semibold text-woday-ink hover:text-woday-muted-dark hover:underline whitespace-nowrap rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark transition-colors duration-200 ease-in-out"
                    >
                      View All
                    </Link>
                  </div>

                  {recentExpenses.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="text-[14px] leading-[1.5] text-woday-muted-dark">
                        No bills recorded yet.
                      </p>
                      <Link
                        to="/expenses/new"
                        className="mt-3 inline-flex items-center gap-2 text-[14px] leading-[1.5] font-semibold text-woday-ink hover:text-woday-muted-dark hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Record First Expense</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-woday-light">
                      {recentExpenses.map((exp) => {
                        const grp = groupMap.get(exp.groupId);
                        const payerName =
                          exp.paidBy === profile?.uid
                            ? 'You'
                            : grp?.members[exp.paidBy]?.name || 'Member';
                        return (
                          <Link
                            key={exp.id}
                            to={`/expenses/${exp.id}`}
                            className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-woday-light transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <CategoryIcon category={exp.category} />
                              <div className="min-w-0">
                                <p className="text-[14px] leading-[1.5] font-semibold text-woday-ink truncate">
                                  {exp.title}
                                </p>
                                <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1 truncate">
                                  Paid by {payerName} in {grp?.name || 'Group'}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[14px] leading-[1.5] font-bold text-woday-ink tabular-nums">
                                {formatMinorCurrency(exp.amountMinor, exp.currency)}
                              </p>
                              <p className="text-[12px] leading-[1.5] tabular-nums text-woday-muted-dark mt-1">
                                {exp.expenseDate}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 woday-card overflow-hidden">
                  <div className="px-6 py-4 border-b border-woday-light flex items-center justify-between">
                    <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                      Recent Activity
                    </h2>
                    <Link
                      to="/settlements"
                      className="text-[14px] leading-[1.5] font-semibold text-woday-ink hover:text-woday-muted-dark hover:underline whitespace-nowrap rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark transition-colors duration-200 ease-in-out"
                    >
                      Settlements
                    </Link>
                  </div>

                  {recentActivities.length === 0 ? (
                    <div className="p-8 text-center text-[14px] leading-[1.5] text-woday-muted-dark">
                      Activity updates appear here as bills and settlements are logged.
                    </div>
                  ) : (
                    <div className="divide-y divide-woday-light">
                      {recentActivities.map((act) => {
                        const grp = groupMap.get(act.groupId);
                        const dateLabel = act.createdAt?.toDate
                          ? act.createdAt.toDate().toLocaleDateString()
                          : 'Just now';
                        return (
                          <div key={act.id} className="px-6 py-4">
                            <p className="text-[14px] leading-[1.5] text-woday-ink">
                              {act.summary}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
                              <span className="truncate">
                                {grp?.name || 'Group'} ({act.actorName})
                              </span>
                              <span className="tabular-nums shrink-0">{dateLabel}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )
        )}
      </div>
    </AppShell>
  );
}
