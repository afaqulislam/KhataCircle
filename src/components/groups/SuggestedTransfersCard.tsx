import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Group, SuggestedSettlement } from '../../types';
import { Button } from '../ui/Button';
import { MemberAvatar } from '../ui/MemberAvatar';
import { Tooltip } from '../ui/Tooltip';

interface SuggestedTransfersCardProps {
  group: Group;
  transfers: SuggestedSettlement[];
  currentUserId?: string;
  pendingPairKeys?: Set<string>;
  onSelectTransfer: (transfer: SuggestedSettlement, status: 'paid' | 'pending') => void;
}

export function SuggestedTransfersCard({
  group,
  transfers,
  currentUserId,
  pendingPairKeys,
  onSelectTransfer,
}: SuggestedTransfersCardProps) {
  return (
    <section className="lg:col-span-5 kc-card overflow-hidden flex flex-col justify-between">
      <div>
        <div className="px-6 py-4 border-b border-hairline">
          <div className="flex items-center gap-2">
            <h2 className="text-[20px] leading-[1.2] font-medium text-ink">
              Suggested Transfers
            </h2>
            <Tooltip
              tone="dark"
              content="Minimum-transfer simplification matches debtors and creditors to settle all group balances in the fewest payments."
            />
          </div>
          <p className="text-[12px] leading-[1.5] text-faint mt-1">
            Fewest payments needed to square up
          </p>
        </div>

        {transfers.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-6 h-6 text-lime mx-auto mb-2" aria-hidden="true" />
            <p className="text-[14px] leading-[1.5] font-medium text-ink">All Balances Settled</p>
            <p className="text-[12px] leading-[1.5] text-muted mt-1">
              No transfers are owed within this group right now.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {transfers.map((s) => {
              const fromName = group.members[s.fromUserId]?.name || 'Member';
              const toName = group.members[s.toUserId]?.name || 'Member';
              const pairKey = `${s.fromUserId}-${s.toUserId}`;
              const hasPending = pendingPairKeys?.has(pairKey) ?? false;
              const canMarkPaid =
                !currentUserId ||
                currentUserId === s.fromUserId ||
                currentUserId === s.toUserId ||
                currentUserId === group.createdBy;

              return (
                <div key={pairKey} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 text-[13px] leading-[1.5]">
                      <MemberAvatar uid={s.fromUserId} name={fromName} size="xs" />
                      <span className="font-medium text-ink truncate">{fromName}</span>
                      <span className="text-faint text-[12px] shrink-0">pays</span>
                      <MemberAvatar uid={s.toUserId} name={toName} size="xs" />
                      <span className="font-medium text-ink truncate">{toName}</span>
                    </div>
                    <p className="text-[14px] leading-[1.5] font-semibold text-lime tabular-nums shrink-0">
                      {formatMinorCurrency(s.amountMinor, group.currency)}
                    </p>
                  </div>

                  {hasPending && (
                    <p className="text-[12px] leading-[1.5] text-ink flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-lime" aria-hidden="true" />
                      <span>
                        A pending settlement already exists for this pair. Confirm it in
                        Settlements to avoid duplicates.
                      </span>
                    </p>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {canMarkPaid && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => onSelectTransfer(s, 'paid')}
                      >
                        Mark Paid
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectTransfer(s, 'pending')}
                    >
                      Record Pending
                    </Button>
                  </div>
                  {!canMarkPaid && (
                    <p className="text-[11px] leading-[1.4] text-faint">
                      Only {fromName}, {toName}, or the group creator can confirm paid status.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-6 py-4 bg-card-raised border-t border-hairline flex items-center justify-between gap-3 text-[12px] leading-[1.5] text-muted">
        <span>Transfers happen outside KhataCircle; recording logs confirmation.</span>
        <Link
          to="/settlements"
          className="text-lime font-medium hover:text-lime-hover hover:underline whitespace-nowrap shrink-0 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors"
        >
          All Settlements
        </Link>
      </div>
    </section>
  );
}
