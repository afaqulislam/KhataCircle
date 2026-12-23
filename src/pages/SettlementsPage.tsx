import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  RecordedSettlementsTable,
  type RecordedStatusFilter,
} from '../components/settlements/RecordedSettlementsTable';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { SkeletonCardList } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { Tooltip } from '../components/ui/Tooltip';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import {
  calculateGroupBalances,
  formatMinorCurrency,
  simplifyGroupDebts,
} from '../lib/finance';
import { formatUserFacingError } from '../lib/errors';
import { markSettlementAsPaid, recordSettlement } from '../services/db';
import type { Group, Settlement } from '../types';

type ConfirmTarget =
  | {
      mode: 'create_paid';
      group: Group;
      fromUserId: string;
      toUserId: string;
      amountMinor: number;
    }
  | { mode: 'mark_paid'; group: Group; settlement: Settlement };

export function SettlementsPage() {
  const { profile } = useAuth();
  const { groups, expenses, settlements, loading } = useAppData();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<RecordedStatusFilter>('all');
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupMap = useMemo(() => {
    const map = new Map<string, Group>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  const allSuggestions = useMemo(() => {
    const list: { group: Group; fromUserId: string; toUserId: string; amountMinor: number }[] = [];
    for (const grp of groups) {
      const grpExpenses = expenses.filter((e) => e.groupId === grp.id);
      const grpSettlements = settlements.filter((s) => s.groupId === grp.id);
      const balances = calculateGroupBalances(grp.memberIds, grpExpenses, grpSettlements);
      for (const s of simplifyGroupDebts(balances)) list.push({ group: grp, ...s });
    }
    return list;
  }, [groups, expenses, settlements]);

  const pendingPairKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of settlements) {
      if (s.status === 'pending') {
        set.add(`${s.groupId}_${s.fromUserId}_${s.toUserId}`);
      }
    }
    return set;
  }, [settlements]);

  const filteredSettlements = useMemo(() => {
    if (statusFilter === 'all') return settlements;
    return settlements.filter((s) => s.status === statusFilter);
  }, [settlements, statusFilter]);

  const handleConfirmAction = async () => {
    if (!profile || !confirmTarget || busy) return;
    setBusy(true);
    setError(null);

    try {
      if (confirmTarget.mode === 'create_paid') {
        await recordSettlement({
          group: confirmTarget.group,
          fromUserId: confirmTarget.fromUserId,
          toUserId: confirmTarget.toUserId,
          amountMinor: confirmTarget.amountMinor,
          status: 'paid',
          note: 'Marked as paid on Settlements page',
          actor: profile,
        });
        const fromName = confirmTarget.group.members[confirmTarget.fromUserId]?.name || 'Member';
        const toName = confirmTarget.group.members[confirmTarget.toUserId]?.name || 'Member';
        showToast(
          `Marked paid: ${fromName} to ${toName} (${formatMinorCurrency(confirmTarget.amountMinor, confirmTarget.group.currency)}).`,
          'success'
        );
      } else {
        await markSettlementAsPaid({
          settlement: confirmTarget.settlement,
          group: confirmTarget.group,
          actor: profile,
        });
        showToast('Marked pending settlement as paid.', 'success');
      }
      setConfirmTarget(null);
    } catch (err) {
      setError(formatUserFacingError(err, 'Unable to update settlement right now.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Settlements">
      <div className="space-y-8">
        <div className="kc-card p-5 flex items-start gap-3 text-[13px] text-muted">
          <Info className="w-4 h-4 text-lime shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-[1.55]">
            Marking a settlement as paid logs confirmation in KhataCircle after members transfer
            money via cash, bank transfer, or mobile wallet. KhataCircle does not process payments
            directly.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <section className="kc-panel-gradient rounded-[28px] border border-hairline p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[22px] leading-[1.2] font-medium text-ink">
                  Suggested Transfers
                </h2>
                <Tooltip
                  tone="dark"
                  content="Minimum-transfer simplification matches debtors and creditors within each group so balances square up in the fewest payments."
                />
              </div>
              <p className="text-[13px] text-muted mt-1">
                Minimum transfers needed to settle all active groups
              </p>
            </div>
            <span className="kc-chip-lime text-[12px] font-medium tabular-nums shrink-0">
              {allSuggestions.length} {allSuggestions.length === 1 ? 'transfer' : 'transfers'}
            </span>
          </div>

          <div className="kc-card overflow-hidden">
            {loading ? (
              <div className="p-4">
                <SkeletonCardList count={3} label="Loading suggested transfers" />
              </div>
            ) : allSuggestions.length === 0 ? (
              <div className="p-10 text-center">
                <CheckCircle2 className="w-6 h-6 text-lime mx-auto mb-2.5" aria-hidden="true" />
                <p className="text-[15px] font-medium text-ink">All Groups Are Settled</p>
                <p className="text-[13px] text-muted mt-1">
                  No outstanding balances remain across your active groups.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {allSuggestions.map((item) => {
                  const fromName = item.group.members[item.fromUserId]?.name || 'Member';
                  const toName = item.group.members[item.toUserId]?.name || 'Member';
                  const key = `${item.group.id}_${item.fromUserId}_${item.toUserId}`;
                  const involvesMe =
                    item.fromUserId === profile?.uid || item.toUserId === profile?.uid;
                  const canMarkPaid = involvesMe || item.group.createdBy === profile?.uid;
                  const hasPending = pendingPairKeys.has(key);

                  return (
                    <div
                      key={key}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-card-raised/70 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-[14px] font-medium text-ink flex-wrap">
                          <MemberAvatar uid={item.fromUserId} name={fromName} size="xs" />
                          <span>
                            {fromName}
                            {item.fromUserId === profile?.uid ? ' (You)' : ''}
                          </span>
                          <span className="text-[12px] font-normal text-faint">pays</span>
                          <MemberAvatar uid={item.toUserId} name={toName} size="xs" />
                          <span>
                            {toName}
                            {item.toUserId === profile?.uid ? ' (You)' : ''}
                          </span>
                        </div>
                        <p className="text-[12px] text-muted">
                          <Link
                            to={`/groups/${item.group.id}`}
                            className="text-lime hover:underline font-medium rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                          >
                            {item.group.name}
                          </Link>{' '}
                          ({involvesMe ? 'involves your balance' : 'group member transfer'})
                        </p>
                        {hasPending && (
                          <p className="text-[12px] text-ink flex items-center gap-1.5 pt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-lime" aria-hidden="true" />
                            <span>
                              A pending record already exists for this pair. Confirm it below
                              instead of creating a duplicate.
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <span className="text-[16px] font-semibold text-ink tabular-nums">
                          {formatMinorCurrency(item.amountMinor, item.group.currency)}
                        </span>
                        {canMarkPaid ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => setConfirmTarget({ mode: 'create_paid', ...item })}
                          >
                            Mark Paid
                          </Button>
                        ) : (
                          <span className="text-[12px] text-faint">
                            Awaiting payer/recipient
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <RecordedSettlementsTable
          loading={loading}
          settlements={filteredSettlements}
          statusFilter={statusFilter}
          groupMap={groupMap}
          currentUserId={profile?.uid}
          onStatusFilterChange={setStatusFilter}
          onMarkPaid={(group, settlement) =>
            setConfirmTarget({ mode: 'mark_paid', group, settlement })
          }
        />
      </div>

      <ConfirmDialog
        isOpen={confirmTarget !== null}
        title="Confirm Settlement Payment"
        description={
          confirmTarget
            ? confirmTarget.mode === 'create_paid'
              ? `Mark ${formatMinorCurrency(confirmTarget.amountMinor, confirmTarget.group.currency)} from ${confirmTarget.group.members[confirmTarget.fromUserId]?.name || 'Member'} to ${confirmTarget.group.members[confirmTarget.toUserId]?.name || 'Member'} as paid?${
                  pendingPairKeys.has(
                    `${confirmTarget.group.id}_${confirmTarget.fromUserId}_${confirmTarget.toUserId}`
                  )
                    ? ' Warning: a pending settlement already exists for this pair.'
                    : ''
                } Paid records are permanent audit entries.`
              : `Confirm that ${formatMinorCurrency(confirmTarget.settlement.amountMinor, confirmTarget.settlement.currency)} has been paid? Paid records are permanent audit entries.`
            : ''
        }
        confirmLabel="Confirm Paid"
        tone="success"
        busy={busy}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmTarget(null)}
      />
    </AppShell>
  );
}
