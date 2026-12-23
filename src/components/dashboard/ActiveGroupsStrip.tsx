import { Link } from 'react-router-dom';
import { calculateGroupBalances, formatMinorCurrency } from '../../lib/finance';
import type { Expense, Group, Settlement } from '../../types';
import { MemberAvatarStack } from '../ui/MemberAvatar';

interface ActiveGroupsStripProps {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  currentUserId?: string;
}

export function ActiveGroupsStrip({
  groups,
  expenses,
  settlements,
  currentUserId,
}: ActiveGroupsStripProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
          Active Groups
        </h2>
        <Link
          to="/groups"
          className="text-[14px] leading-[1.5] font-semibold text-woday-ink hover:text-woday-muted-dark hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark transition-colors duration-200 ease-in-out"
        >
          {groups.length > 3 ? `View all ${groups.length} groups` : 'Manage Groups'}
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.slice(0, 3).map((grp) => {
          const grpExpenses = expenses.filter((e) => e.groupId === grp.id);
          const grpSettlements = settlements.filter((s) => s.groupId === grp.id);
          const balances = calculateGroupBalances(grp.memberIds, grpExpenses, grpSettlements);
          const myNet = currentUserId ? balances[currentUserId]?.netBalanceMinor ?? 0 : 0;

          return (
            <Link
              key={grp.id}
              to={`/groups/${grp.id}`}
              className="woday-card p-6 hover:bg-woday-surface/90 transition-colors duration-200 ease-in-out flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[16px] leading-[1.2] font-bold text-woday-ink truncate font-display">
                    {grp.name}
                  </h3>
                  <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
                    {grpExpenses.length} {grpExpenses.length === 1 ? 'bill' : 'bills'} in{' '}
                    {grp.currency}
                  </p>
                </div>
                <MemberAvatarStack
                  members={grp.memberIds.map((uid) => ({
                    uid,
                    name: grp.members[uid]?.name || 'Member',
                  }))}
                  maxVisible={3}
                />
              </div>

              <div className="pt-3 border-t border-woday-light flex items-center justify-between text-[12px] leading-[1.5]">
                <span className="text-woday-muted-dark">Your Balance</span>
                <span
                  className={`tabular-nums font-semibold ${
                    myNet === 0 ? 'text-woday-muted-dark' : 'text-woday-ink'
                  }`}
                >
                  {myNet === 0
                    ? 'Settled'
                    : myNet > 0
                      ? `+${formatMinorCurrency(myNet, grp.currency)}`
                      : formatMinorCurrency(myNet, grp.currency)}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
