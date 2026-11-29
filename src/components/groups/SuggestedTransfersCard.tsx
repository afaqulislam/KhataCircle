import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Group, SuggestedSettlement } from '../../types';
import { Button } from '../ui/Button';
import { MemberAvatar } from '../ui/MemberAvatar';
import { Tooltip } from '../ui/Tooltip';

interface SuggestedTransfersCardProps {
  group: Group;
  transfers: SuggestedSettlement[];
  onSelectTransfer: (transfer: SuggestedSettlement, status: 'paid' | 'pending') => void;
}

export function SuggestedTransfersCard({
  group,
  transfers,
  onSelectTransfer,
}: SuggestedTransfersCardProps) {
  return (
    <section className="lg:col-span-5 woday-card overflow-hidden flex flex-col justify-between">
      <div>
        <div className="px-6 py-4 border-b border-woday-light">
          <div className="flex items-center gap-2">
            <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
              Suggested Transfers
            </h2>
            <Tooltip content="Minimum-transfer simplification matches debtors and creditors to settle all group balances in the fewest payments." />
          </div>
          <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
            Fewest payments needed to square up
          </p>
        </div>

        {transfers.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-6 h-6 text-woday-ink mx-auto mb-2" aria-hidden="true" />
            <p className="text-[14px] leading-[1.5] font-semibold text-woday-ink">
              All Balances Settled
            </p>
            <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
              No transfers are owed within this group right now.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-woday-light">
            {transfers.map((s) => {
              const fromName = group.members[s.fromUserId]?.name || 'Member';
              const toName = group.members[s.toUserId]?.name || 'Member';

              return (
                <div key={`${s.fromUserId}-${s.toUserId}`} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 text-[14px] leading-[1.5]">
                      <MemberAvatar uid={s.fromUserId} name={fromName} size="xs" />
                      <span className="font-semibold text-woday-ink truncate">{fromName}</span>
                      <span className="text-woday-muted-dark text-[12px] shrink-0">pays</span>
                      <MemberAvatar uid={s.toUserId} name={toName} size="xs" />
                      <span className="font-semibold text-woday-ink truncate">{toName}</span>
                    </div>
                    <p className="text-[14px] leading-[1.5] font-bold text-woday-ink tabular-nums shrink-0 font-display">
                      {formatMinorCurrency(s.amountMinor, group.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => onSelectTransfer(s, 'paid')}
                    >
                      Mark Paid
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectTransfer(s, 'pending')}
                    >
                      Record Pending
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-6 py-4 bg-woday-light border-t border-woday-light flex items-center justify-between gap-3 text-[12px] leading-[1.5] text-woday-muted-dark">
        <span>Transfers happen outside KhataCircle; recording logs confirmation.</span>
        <Link
          to="/settlements"
          className="text-woday-ink font-semibold hover:text-woday-muted-dark hover:underline whitespace-nowrap shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark transition-colors duration-200 ease-in-out"
        >
          All Settlements
        </Link>
      </div>
    </section>
  );
}
