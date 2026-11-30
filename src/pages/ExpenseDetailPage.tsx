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
        <div role="status" aria-busy="true" aria-label="Loading expense details" className="max-w-3xl">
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
          <Link to={group ? `/groups/${group.id}` : '/history'} className={getButtonClasses('secondary', 'sm')}>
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
            className="p-4 rounded-[20px] bg-woday-light border-2 border-woday-dark flex items-start gap-3 text-sm font-semibold text-woday-ink"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="woday-dark-block p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <CategoryIcon category={expense.category} tone="dark" />
              <div>
                <p className="text-xs text-woday-muted-light">
                  {expense.category} in {group?.name || 'Group'} on{' '}
                  <span className="tabular-nums">{expense.expenseDate}</span>
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-woday-on-dark font-display">
                  {expense.title}
                </h2>
                {expense.description && (
                  <p className="mt-2 text-sm text-woday-muted-light leading-relaxed max-w-[60ch]">
                    {expense.description}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs text-woday-muted-light">Total Amount</p>
              <p className="text-3xl font-bold text-woday-on-dark font-display tabular-nums mt-1">
                {formatMinorCurrency(expense.amountMinor, expense.currency)}
              </p>
              <p className="text-xs text-woday-muted-light mt-1">
                Paid by <span className="font-semibold text-woday-on-dark">{payerName}</span> (
                {expense.splitMethod === 'equal' ? 'equal split' : 'custom split'})
              </p>
            </div>
          </div>

          <div className="woday-card p-6 space-y-5">
            {expense.receiptMeta?.scannedWithAi && (
              <div className="pb-4 border-b border-woday-muted-light/30 text-xs text-woday-muted-dark flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 text-woday-ink font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Verified Receipt Scan</span>
                </span>
                <span>
                  Merchant: <strong className="text-woday-ink">{expense.receiptMeta.merchantName}</strong>
                </span>
                {expense.receiptMeta.receiptDate && (
                  <span className="tabular-nums">Receipt date: {expense.receiptMeta.receiptDate}</span>
                )}
                <span className="tabular-nums">Items detected: {expense.receiptMeta.itemsCount}</span>
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold text-woday-ink font-display mb-4">
                Participant Shares ({Object.keys(expense.splits).length})
              </h3>
              <div className="border border-woday-muted-light/40 rounded-[20px] divide-y divide-woday-muted-light/30 overflow-hidden">
                {Object.entries(expense.splits).map(([uid, shareMinor]) => {
                  const member = group?.members[uid];
                  const isPayer = uid === expense.paidBy;
                  return (
                    <div key={uid} className="px-4 py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar uid={uid} name={member?.name || 'Member'} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-woday-ink truncate">
                            {member?.name || 'Member'} {uid === profile?.uid ? '(You)' : ''}
                          </p>
                          <p className="text-xs text-woday-muted-dark">
                            {isPayer ? 'Paid full bill and covers own share' : 'Owes share to payer'}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-semibold tabular-nums text-woday-ink shrink-0">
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
