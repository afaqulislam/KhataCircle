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
        <h2 className="text-[22px] leading-[1.2] font-medium text-ink">Active Groups</h2>
        <Link
          to="/groups"
          className="text-[13px] leading-[1.5] font-medium text-lime hover:text-lime-hover hover:underline rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors"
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
              className="kc-card-interactive p-6 flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[16px] leading-[1.25] font-medium text-ink truncate group-hover:text-lime transition-colors">
                    {grp.name}
                  </h3>
                  <p className="text-[12px] leading-[1.5] text-faint mt-1">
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

              <div className="pt-3 border-t border-hairline flex items-center justify-between text-[12px] leading-[1.5]">
                <span className="text-faint">Your Balance</span>
                <span
                  className={`tabular-nums font-semibold ${
                    myNet === 0 ? 'text-muted' : myNet > 0 ? 'text-lime' : 'text-ink'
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
