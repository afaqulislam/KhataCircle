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
    <section className="lg:col-span-7 woday-card overflow-hidden">
      <div className="px-6 py-4 border-b border-woday-light">
        <div className="flex items-center gap-2">
          <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
            Member Balances
          </h2>
          <Tooltip content="Net balance equals total paid minus total share, adjusted for confirmed settlements. Positive means owed money; negative means owes the group." />
        </div>
        <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
          Net balance equals total paid minus total share
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[14px] leading-[1.5]">
          <thead>
            <tr className="border-b border-woday-light bg-woday-light text-left text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
              <th className="py-3 px-6">Member</th>
              <th className="py-3 px-4 text-right">Paid</th>
              <th className="py-3 px-4 text-right">Share</th>
              <th className="py-3 px-6 text-right">Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-woday-light">
            {group.memberIds.map((uid) => {
              const m = group.members[uid];
              const b = balances[uid];
              const net = b?.netBalanceMinor ?? 0;
              const isMe = uid === currentUserId;

              return (
                <tr key={uid} className="hover:bg-woday-light/60">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <MemberAvatar uid={uid} name={m?.name || 'Member'} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-woday-ink truncate">
                          {m?.name || 'Member'} {isMe ? '(You)' : ''}
                        </p>
                        <p className="text-[12px] leading-[1.5] text-woday-muted-dark truncate">
                          {m?.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-woday-muted-dark whitespace-nowrap">
                    {formatMinorCurrency(b?.totalPaidMinor ?? 0, group.currency)}
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-woday-muted-dark whitespace-nowrap">
                    {formatMinorCurrency(b?.totalShareMinor ?? 0, group.currency)}
                  </td>
                  <td className="py-4 px-6 text-right tabular-nums font-bold whitespace-nowrap text-woday-ink">
                    <span className="inline-flex items-center justify-end gap-1">
                      {net === 0 ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-woday-muted-dark" aria-hidden="true" />
                          <span className="text-woday-muted-dark font-semibold">Settled</span>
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
