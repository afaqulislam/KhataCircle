import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, CheckCircle2, FolderPlus, Search, Users } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { getButtonClasses } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MemberAvatarStack } from '../components/ui/MemberAvatar';
import { SkeletonLine } from '../components/ui/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import { calculateGroupBalances, formatMinorCurrency } from '../lib/finance';

export function GroupsPage() {
  const { profile } = useAuth();
  const { groups, expenses, settlements, loading } = useAppData();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.currency.toLowerCase().includes(q)
    );
  }, [groups, searchQuery]);

  return (
    <AppShell
      title="Groups"
      action={
        <Link to="/groups/new" className={getButtonClasses('primary', 'sm')}>
          <FolderPlus className="w-4 h-4" aria-hidden="true" />
          <span>Create Group</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {!loading && groups.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search
                className="w-4 h-4 text-woday-muted-dark absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search groups by name or currency..."
                aria-label="Search groups by name or currency"
                className="woday-input pl-9 pr-4 py-2"
              />
            </div>
            <p className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums">
              {filteredGroups.length} of {groups.length}{' '}
              {groups.length === 1 ? 'group' : 'groups'}
            </p>
          </div>
        )}

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Loading groups"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {[1, 2, 3].map((i) => (
              <div key={i} className="woday-card p-6 space-y-4">
                <SkeletonLine className="h-5 w-40" />
                <SkeletonLine className="h-4 w-full" />
                <SkeletonLine className="h-7 w-28" />
                <div className="pt-4 border-t border-woday-light">
                  <SkeletonLine className="h-5 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Groups Yet"
            description="Create a group for roommates, hostel mates, or travel companions to split bills and track balances."
            actionLabel="Create Group"
            actionTo="/groups/new"
          />
        ) : filteredGroups.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No Matching Groups"
            description={`No groups matched "${searchQuery}". Try another name or clear your search.`}
            actionLabel="Clear Search"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGroups.map((grp) => {
              const grpExpenses = expenses.filter((e) => e.groupId === grp.id);
              const grpSettlements = settlements.filter((s) => s.groupId === grp.id);
              const balances = calculateGroupBalances(grp.memberIds, grpExpenses, grpSettlements);
              const myNet = profile ? balances[profile.uid]?.netBalanceMinor ?? 0 : 0;
              const totalSpent = grpExpenses.reduce((sum, e) => sum + e.amountMinor, 0);

              return (
                <Link
                  key={grp.id}
                  to={`/groups/${grp.id}`}
                  className="woday-card p-6 hover:bg-woday-surface/90 transition-colors duration-200 ease-in-out flex flex-col justify-between group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display truncate group-hover:underline">
                        {grp.name}
                      </h2>
                      <span className="px-2 py-1 rounded-[10px] bg-woday-light text-[12px] leading-[1.5] font-semibold text-woday-ink shrink-0">
                        {grp.currency}
                      </span>
                    </div>

                    <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark line-clamp-2 min-h-[42px]">
                      {grp.description || 'Shared group expense ledger'}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <MemberAvatarStack
                        members={grp.memberIds.map((uid) => ({
                          uid,
                          name: grp.members[uid]?.name || 'Member',
                        }))}
                        maxVisible={4}
                      />
                      <span className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums">
                        {grp.memberIds.length} {grp.memberIds.length === 1 ? 'member' : 'members'},{' '}
                        {grpExpenses.length} {grpExpenses.length === 1 ? 'bill' : 'bills'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-woday-light flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[12px] leading-[1.5] text-woday-muted-dark">
                        Your Net Balance
                      </p>
                      <p className="text-[16px] leading-[1.5] font-bold text-woday-ink tabular-nums mt-1 inline-flex items-center gap-1">
                        {myNet === 0 ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-woday-muted-dark" aria-hidden="true" />
                            <span className="text-woday-muted-dark font-semibold">Settled</span>
                          </>
                        ) : myNet > 0 ? (
                          <>
                            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                            <span>Receive {formatMinorCurrency(myNet, grp.currency)}</span>
                          </>
                        ) : (
                          <>
                            <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                            <span>Owe {formatMinorCurrency(Math.abs(myNet), grp.currency)}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <p className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums text-right">
                      {formatMinorCurrency(totalSpent, grp.currency)} total
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
