import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Button, getButtonClasses } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { SkeletonFormPanel } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import { formatMinorCurrency } from '../lib/finance';
import { formatUserFacingError } from '../lib/errors';
import { deleteExpense, subscribeExpenseById } from '../services/db';
import type { Expense } from '../types';

export function ExpenseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { groups } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeExpenseById(
      id,
      (data) => {
        setExpense(data);
        setLoading(false);
      },
      (err) => {
        setError(formatUserFacingError(err, 'Unable to load this expense right now.'));
        setLoading(false);
      }
    );
    return () => unsub();
  }, [id]);

  const group = useMemo(
    () => (expense ? groups.find((g) => g.id === expense.groupId) || null : null),
    [groups, expense]
  );

  const canDelete =
    !!profile &&
    !!expense &&
    !!group &&
    (expense.createdBy === profile.uid || group.createdBy === profile.uid);

  const handleDelete = async () => {
    if (!expense || !group || !profile || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteExpense({ expense, group, actor: profile });
      showToast(`Deleted "${expense.title}".`, 'info');
      navigate(`/groups/${group.id}`);
    } catch (err) {
      setError(formatUserFacingError(err, 'Unable to delete expense right now.'));
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Expense Details" breadcrumb="Transactions">
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading expense details"
          className="max-w-3xl"
        >
          <SkeletonFormPanel />
        </div>
      </AppShell>
    );
  }

  if (!expense) {
    return (
      <AppShell title="Expense Not Found" breadcrumb="Transactions">
        <EmptyState
          icon={AlertCircle}
          title="Expense Not Found"
          description="This bill may have been deleted or belongs to a group you cannot access."
          actionLabel="Return to Dashboard"
          actionTo="/dashboard"
        />
      </AppShell>
    );
  }

  const payerName =
    expense.paidBy === profile?.uid ? 'You' : group?.members[expense.paidBy]?.name || 'Member';

  return (
    <AppShell
      title={expense.title}
      breadcrumb={group?.name || 'Transactions'}
      action={
        <div className="flex items-center gap-2">
          <Link
            to={group ? `/groups/${group.id}` : '/history'}
            className={getButtonClasses('secondary', 'sm')}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Link>
          {canDelete && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete</span>
            </Button>
          )}
        </div>
      }
    >
      <div className="max-w-3xl space-y-6">
        {error && (
          <div
            role="alert"
            className="p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="kc-card glow-bottom-left p-6 sm:p-8 space-y-6 overflow-hidden">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <CategoryIcon category={expense.category} tone="dark" />
              <div>
                <p className="text-[12px] text-faint">
                  {expense.category} in {group?.name || 'Group'} on{' '}
                  <span className="tabular-nums">{expense.expenseDate}</span>
                </p>
                <h2 className="mt-1 text-[26px] sm:text-[30px] leading-[1.15] tracking-[-0.02em] font-medium text-ink">
                  {expense.title}
                </h2>
                {expense.description && (
                  <p className="mt-2 text-[14px] text-muted leading-[1.55] max-w-[60ch]">
                    {expense.description}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-[12px] text-faint">Total Amount</p>
              <p className="text-[30px] leading-[1.1] font-semibold text-lime tabular-nums mt-1">
                {formatMinorCurrency(expense.amountMinor, expense.currency)}
              </p>
              <p className="text-[12px] text-muted mt-1.5">
                Paid by <span className="font-medium text-ink">{payerName}</span> (
                {expense.splitMethod === 'equal' ? 'equal split' : 'custom split'})
              </p>
            </div>
          </div>

          <div className="relative z-10 rounded-[18px] bg-surface-alt/95 border border-hairline p-5 sm:p-6 space-y-5">
            {expense.receiptMeta?.scannedWithAi && (
              <div className="pb-4 border-b border-hairline text-[12px] text-muted flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 text-lime font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Verified Receipt Scan</span>
                </span>
                <span>
                  Merchant: <strong className="text-ink">{expense.receiptMeta.merchantName}</strong>
                </span>
                {expense.receiptMeta.receiptDate && (
                  <span className="tabular-nums">
                    Receipt date: {expense.receiptMeta.receiptDate}
                  </span>
                )}
                <span className="tabular-nums">
                  Items detected: {expense.receiptMeta.itemsCount}
                </span>
              </div>
            )}

            <div>
              <h3 className="text-[14px] font-medium text-ink mb-4">
                Participant Shares ({Object.keys(expense.splits).length})
              </h3>
              <div className="border border-hairline rounded-[14px] divide-y divide-hairline overflow-hidden bg-card/70">
                {Object.entries(expense.splits).map(([uid, shareMinor]) => {
                  const member = group?.members[uid];
                  const isPayer = uid === expense.paidBy;
                  return (
                    <div
                      key={uid}
                      className="px-4 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar uid={uid} name={member?.name || 'Member'} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-ink truncate">
                            {member?.name || 'Member'} {uid === profile?.uid ? '(You)' : ''}
                          </p>
                          <p className="text-[12px] text-faint">
                            {isPayer
                              ? 'Paid full bill and covers own share'
                              : 'Owes share to payer'}
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] font-semibold tabular-nums text-ink shrink-0">
                        {formatMinorCurrency(shareMinor, expense.currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete Expense"
        description={`Delete "${expense.title}" (${formatMinorCurrency(expense.amountMinor, expense.currency)})? Group balances will recalculate automatically.`}
        confirmLabel="Delete Expense"
        tone="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </AppShell>
  );
}
