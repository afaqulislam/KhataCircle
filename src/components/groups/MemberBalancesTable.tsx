import { ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Group, MemberBalance } from '../../types';
import { MemberAvatar } from '../ui/MemberAvatar';
import { Tooltip } from '../ui/Tooltip';

interface MemberBalancesTableProps {
  group: Group;
  balances: Record<string, MemberBalance>;
  currentUserId?: string;
}

export function MemberBalancesTable({
  group,
  balances,
  currentUserId,
}: MemberBalancesTableProps) {
  return (
    <section className="lg:col-span-7 kc-card overflow-hidden">
      <div className="px-6 py-4 border-b border-hairline">
        <div className="flex items-center gap-2">
          <h2 className="text-[20px] leading-[1.2] font-medium text-ink">Member Balances</h2>
          <Tooltip
            tone="dark"
            content="Net balance equals total paid minus total share, adjusted for confirmed settlements. Positive means owed money; negative means owes the group."
          />
        </div>
        <p className="text-[12px] leading-[1.5] text-faint mt-1">
          Net balance equals total paid minus total share
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[14px] leading-[1.5]">
          <thead>
            <tr className="border-b border-hairline bg-card-raised text-left text-[12px] leading-[1.5] font-medium text-faint">
              <th className="py-3 px-6">Member</th>
              <th className="py-3 px-4 text-right">Paid</th>
              <th className="py-3 px-4 text-right">Share</th>
              <th className="py-3 px-6 text-right">Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {group.memberIds.map((uid) => {
              const m = group.members[uid];
              const b = balances[uid];
              const net = b?.netBalanceMinor ?? 0;
              const isMe = uid === currentUserId;

              return (
                <tr key={uid} className="hover:bg-card-raised/60 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <MemberAvatar uid={uid} name={m?.name || 'Member'} size="sm" />
                      <div className="min-w-0">
                        <p className="font-medium text-ink truncate">
                          {m?.name || 'Member'} {isMe ? '(You)' : ''}
                        </p>
                        <p className="text-[12px] leading-[1.5] text-faint truncate">{m?.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-muted whitespace-nowrap">
                    {formatMinorCurrency(b?.totalPaidMinor ?? 0, group.currency)}
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-muted whitespace-nowrap">
                    {formatMinorCurrency(b?.totalShareMinor ?? 0, group.currency)}
                  </td>
                  <td className="py-4 px-6 text-right tabular-nums font-semibold whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-end gap-1 ${
                        net === 0 ? 'text-muted' : net > 0 ? 'text-lime' : 'text-ink'
                      }`}
                    >
                      {net === 0 ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-faint" aria-hidden="true" />
                          <span className="font-medium">Settled</span>
                        </>
                      ) : net > 0 ? (
                        <>
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                          <span>+{formatMinorCurrency(net, group.currency)}</span>
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                          <span>{formatMinorCurrency(net, group.currency)}</span>
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
