import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Plus, UserPlus } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { GroupExpensesCard } from '../components/groups/GroupExpensesCard';
import { MemberBalancesTable } from '../components/groups/MemberBalancesTable';
import { SuggestedTransfersCard } from '../components/groups/SuggestedTransfersCard';
import { Button, getButtonClasses } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { MemberAvatarStack } from '../components/ui/MemberAvatar';
import { SkeletonCardList, SkeletonFormPanel } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { Tooltip } from '../components/ui/Tooltip';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import {
  calculateGroupBalances,
  formatMinorCurrency,
  simplifyGroupDebts,
  verifyZeroSumInvariant,
} from '../lib/finance';
import { formatUserFacingError } from '../lib/errors';
import { isValidEmail } from '../lib/validation';
import { addMemberToGroup, recordSettlement } from '../services/db';

interface PendingSettlementConfirm {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
  status: 'paid' | 'pending';
}

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { groups, expenses, settlements, loading } = useAppData();
  const { showToast } = useToast();

  const group = useMemo(() => groups.find((g) => g.id === id) || null, [groups, id]);
  const groupExpenses = useMemo(() => expenses.filter((e) => e.groupId === id), [expenses, id]);
  const groupSettlements = useMemo(
    () => settlements.filter((s) => s.groupId === id),
    [settlements, id]
  );

  const balances = useMemo(
    () => (group ? calculateGroupBalances(group.memberIds, groupExpenses, groupSettlements) : {}),
    [group, groupExpenses, groupSettlements]
  );
  const suggestedSettlements = useMemo(() => simplifyGroupDebts(balances), [balances]);
  const reconcilesToZero = useMemo(() => verifyZeroSumInvariant(balances), [balances]);
  const pendingPairKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of groupSettlements) {
      if (s.status === 'pending') {
        set.add(`${s.fromUserId}-${s.toUserId}`);
      }
    }
    return set;
  }, [groupSettlements]);

  const [expenseSearch, setExpenseSearch] = useState('');
  const filteredGroupExpenses = useMemo(() => {
    const q = expenseSearch.trim().toLowerCase();
    if (!q) return groupExpenses;
    return groupExpenses.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (group?.members[e.paidBy]?.name || '').toLowerCase().includes(q)
    );
  }, [groupExpenses, expenseSearch, group]);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [confirmSettlement, setConfirmSettlement] = useState<PendingSettlementConfirm | null>(null);
  const [recordingSettlement, setRecordingSettlement] = useState(false);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !profile || inviting) return;
    setInviteError(null);
    if (!isValidEmail(inviteEmail)) return setInviteError('Enter a valid registered email address.');

    setInviting(true);
    try {
      const added = await addMemberToGroup({ group, email: inviteEmail.trim(), actor: profile });
      showToast(`Added ${added.name} to ${group.name}.`, 'success');
      setInviteEmail('');
    } catch (err) {
      setInviteError(formatUserFacingError(err, 'Unable to add member right now.'));
    } finally {
      setInviting(false);
    }
  };

  const handleConfirmRecordSettlement = async () => {
    if (!group || !profile || !confirmSettlement || recordingSettlement) return;
    setRecordingSettlement(true);
    try {
      await recordSettlement({
        group,
        fromUserId: confirmSettlement.fromUserId,
        toUserId: confirmSettlement.toUserId,
        amountMinor: confirmSettlement.amountMinor,
        status: confirmSettlement.status,
        note:
          confirmSettlement.status === 'paid'
            ? 'Marked settled inside KhataCircle ledger'
            : 'Pending transfer confirmation',
        actor: profile,
      });
      const fromName = group.members[confirmSettlement.fromUserId]?.name || 'Member';
      const toName = group.members[confirmSettlement.toUserId]?.name || 'Member';
      showToast(
        confirmSettlement.status === 'paid'
          ? `Marked paid: ${fromName} to ${toName} (${formatMinorCurrency(confirmSettlement.amountMinor, group.currency)}).`
          : `Recorded pending settlement: ${fromName} to ${toName}.`,
        'success'
      );
      setConfirmSettlement(null);
    } catch (err) {
      showToast(formatUserFacingError(err, 'Unable to record settlement right now.'), 'error');
    } finally {
      setRecordingSettlement(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Group Details" breadcrumb="Groups">
        <div role="status" aria-busy="true" aria-label="Loading group details" className="space-y-6">
          <SkeletonFormPanel />
          <SkeletonCardList count={4} />
        </div>
      </AppShell>
    );
  }

  if (!group) {
    return (
      <AppShell title="Group Not Found" breadcrumb="Groups">
        <EmptyState
          icon={AlertCircle}
          title="Group Not Found or Access Denied"
          description="Only members inside a group can view its expenses and balances."
          actionLabel="Back to Groups"
          actionTo="/groups"
        />
      </AppShell>
    );
  }

  const totalSpentMinor = groupExpenses.reduce((sum, e) => sum + e.amountMinor, 0);
  const myNet = profile ? balances[profile.uid]?.netBalanceMinor ?? 0 : 0;

  return (
    <AppShell
      title={group.name}
      breadcrumb="Groups"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/groups"
            className={getButtonClasses('secondary', 'sm', 'hidden sm:inline-flex')}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>All Groups</span>
          </Link>
          <Link
            to={`/expenses/new?groupId=${group.id}`}
            className={getButtonClasses('primary', 'sm')}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Expense</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-8">
        <div className="kc-card glow-bottom-left p-6 sm:p-8 space-y-6 overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[28px] leading-[1.15] tracking-[-0.02em] font-medium text-ink">
                  {group.name}
                </h2>
                <MemberAvatarStack
                  members={group.memberIds.map((uid) => ({
                    uid,
                    name: group.members[uid]?.name || 'Member',
                  }))}
                  maxVisible={5}
                />
              </div>
              <p className="text-[14px] leading-[1.55] text-muted">
                {group.description || 'Shared expense ledger'}
              </p>
              <div className="text-[12px] leading-[1.5] text-faint flex items-center gap-4 flex-wrap">
                <span>Currency: {group.currency}</span>
                <span>{group.memberIds.length} members</span>
                <span className="inline-flex items-center gap-1.5 text-lime font-medium">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{reconcilesToZero ? 'Balances Verified' : 'Pending Check'}</span>
                  <Tooltip
                    tone="dark"
                    content="Sum of all member net balances equals zero across every recorded bill and settlement."
                  />
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-[18px] bg-surface-alt/90 border border-hairline p-5">
              <p className="text-[12px] leading-[1.5] text-faint">Total Spend</p>
              <p className="text-[26px] leading-[1.15] font-semibold text-ink tabular-nums mt-1.5">
                {formatMinorCurrency(totalSpentMinor, group.currency)}
              </p>
            </div>
            <div className="rounded-[18px] bg-surface-alt/90 border border-hairline p-5">
              <p className="text-[12px] leading-[1.5] text-faint">Your Balance</p>
              <p
                className={`text-[26px] leading-[1.15] font-semibold tabular-nums mt-1.5 ${
                  myNet > 0 ? 'text-lime' : 'text-ink'
                }`}
              >
                {myNet === 0
                  ? 'Settled'
                  : myNet > 0
                    ? `+${formatMinorCurrency(myNet, group.currency)}`
                    : formatMinorCurrency(myNet, group.currency)}
              </p>
            </div>
            <div className="rounded-[18px] bg-surface-alt/90 border border-hairline p-5">
              <p className="text-[12px] leading-[1.5] text-faint">Recorded Bills</p>
              <p className="text-[26px] leading-[1.15] font-semibold text-ink tabular-nums mt-1.5">
                {groupExpenses.length}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <MemberBalancesTable group={group} balances={balances} currentUserId={profile?.uid} />
          <SuggestedTransfersCard
            group={group}
            transfers={suggestedSettlements}
            currentUserId={profile?.uid}
            pendingPairKeys={pendingPairKeys}
            onSelectTransfer={(s, status) => setConfirmSettlement({ ...s, status })}
          />
        </div>

        <section className="kc-card p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-[20px] leading-[1.2] font-medium text-ink">Add Group Member</h2>
              <p className="text-[13px] leading-[1.5] text-muted mt-1">
                Invite a registered KhataCircle user by their email address.
              </p>
            </div>
            <form
              onSubmit={handleAddMember}
              className="flex flex-col sm:flex-row gap-3 w-full md:w-auto md:min-w-[380px]"
            >
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="member@example.com"
                aria-label="Invite member email address"
                className="kc-input flex-1 px-4 py-3"
                required
              />
              <Button type="submit" variant="primary" loading={inviting}>
                {!inviting && <UserPlus className="w-4 h-4" aria-hidden="true" />}
                <span>{inviting ? 'Adding...' : 'Add Member'}</span>
              </Button>
            </form>
          </div>

          {inviteError && (
            <div
              role="alert"
              className="mt-4 p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
              <span>{inviteError}</span>
            </div>
          )}
        </section>

        <GroupExpensesCard
          group={group}
          totalCount={groupExpenses.length}
          expenses={filteredGroupExpenses}
          searchQuery={expenseSearch}
          currentUserId={profile?.uid}
          onSearchChange={setExpenseSearch}
        />
      </div>

      <ConfirmDialog
        isOpen={confirmSettlement !== null}
        title={
          confirmSettlement?.status === 'paid'
            ? 'Confirm Paid Settlement'
            : 'Record Pending Settlement'
        }
        description={
          confirmSettlement
            ? `Record a ${confirmSettlement.status} settlement of ${formatMinorCurrency(confirmSettlement.amountMinor, group.currency)} from ${group.members[confirmSettlement.fromUserId]?.name || 'Member'} to ${group.members[confirmSettlement.toUserId]?.name || 'Member'}?${
                pendingPairKeys.has(
                  `${confirmSettlement.fromUserId}-${confirmSettlement.toUserId}`
                )
                  ? ' Note: a pending settlement already exists for this pair.'
                  : ''
              }${
                confirmSettlement.status === 'paid'
                  ? ' Paid settlements are permanent audit entries.'
                  : ''
              }`
            : ''
        }
        confirmLabel={confirmSettlement?.status === 'paid' ? 'Confirm Paid' : 'Record Pending'}
        tone={confirmSettlement?.status === 'paid' ? 'success' : 'primary'}
        busy={recordingSettlement}
        onConfirm={handleConfirmRecordSettlement}
        onCancel={() => setConfirmSettlement(null)}
      />
    </AppShell>
  );
}
