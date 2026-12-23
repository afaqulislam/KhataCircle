import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, ScanLine, Users } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ExpenseDetailsFields } from '../components/expenses/ExpenseDetailsFields';
import { ParticipantSplitList } from '../components/expenses/ParticipantSplitList';
import { SplitPreviewPanel } from '../components/expenses/SplitPreviewPanel';
import { ReceiptScannerModal } from '../components/ReceiptScannerModal';
import { Button, getButtonClasses } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonFormPanel } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import { computeEqualSplits, parseMajorToMinor, validateCustomSplits } from '../lib/finance';
import { formatUserFacingError } from '../lib/errors';
import { getTodayIsoDate, isValidDateString } from '../lib/validation';
import { createExpense } from '../services/db';
import type { ReceiptMeta, SplitMethod } from '../types';

export function AddExpensePage() {
  const { profile } = useAuth();
  const { groups, loading } = useAppData();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [groupId, setGroupId] = useState(searchParams.get('groupId') || '');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [expenseDate, setExpenseDate] = useState(getTodayIsoDate());
  const [description, setDescription] = useState('');
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [customSplitInputs, setCustomSplitInputs] = useState<Record<string, string>>({});
  const [receiptMeta, setReceiptMeta] = useState<ReceiptMeta | undefined>(undefined);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initializedGroupIdRef = useRef<string | null>(null);
  const initializedCurrencyRef = useRef<string | null>(null);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId) || groups[0] || null,
    [groups, groupId]
  );

  useEffect(() => {
    if (!selectedGroup) return;
    if (groupId !== selectedGroup.id) setGroupId(selectedGroup.id);

    const groupChanged = initializedGroupIdRef.current !== selectedGroup.id;
    const currencyChanged =
      initializedCurrencyRef.current !== null &&
      initializedCurrencyRef.current !== selectedGroup.currency;

    if (groupChanged) {
      initializedGroupIdRef.current = selectedGroup.id;
      setSelectedParticipants(selectedGroup.memberIds);
      setCustomSplitInputs(() => {
        const next: Record<string, string> = {};
        for (const uid of selectedGroup.memberIds) next[uid] = '';
        return next;
      });
      if (currencyChanged) {
        setReceiptMeta(undefined);
      }
    } else {
      // Preserve user's unchecked participants during live snapshot refreshes
      setSelectedParticipants((prev) => {
        const stillValid = prev.filter((uid) => selectedGroup.memberIds.includes(uid));
        return stillValid.length > 0 ? stillValid : selectedGroup.memberIds;
      });
      setCustomSplitInputs((prev) => {
        const next: Record<string, string> = {};
        for (const uid of selectedGroup.memberIds) next[uid] = prev[uid] ?? '';
        return next;
      });
    }

    initializedCurrencyRef.current = selectedGroup.currency;

    if (!paidBy || !selectedGroup.memberIds.includes(paidBy)) {
      setPaidBy(
        profile && selectedGroup.memberIds.includes(profile.uid)
          ? profile.uid
          : selectedGroup.memberIds[0]
      );
    }
  }, [selectedGroup, profile, groupId, paidBy]);

  const rotationSeed = useMemo(
    () => `${expenseDate}:${title.trim().toLowerCase()}`,
    [expenseDate, title]
  );

  const totalMinor = useMemo(() => parseMajorToMinor(amountInput), [amountInput]);
  const equalSplitsPreview = useMemo(() => {
    if (!totalMinor || totalMinor <= 0 || selectedParticipants.length === 0) return null;
    try {
      return computeEqualSplits(totalMinor, selectedParticipants, rotationSeed);
    } catch {
      return null;
    }
  }, [totalMinor, selectedParticipants, rotationSeed]);

  const customSplitsMinor = useMemo(() => {
    const map: Record<string, number> = {};
    for (const uid of selectedParticipants) {
      const raw = (customSplitInputs[uid] ?? '').trim();
      if (!raw) map[uid] = 0;
      else {
        const parsed = parseMajorToMinor(raw);
        map[uid] = parsed === null ? -1 : parsed;
      }
    }
    return map;
  }, [customSplitInputs, selectedParticipants]);

  const customValidation = useMemo(() => {
    if (!totalMinor || totalMinor <= 0) {
      return { valid: false, sumMinor: 0, diffMinor: 0, error: 'Enter a valid total amount.' };
    }
    return validateCustomSplits(totalMinor, customSplitsMinor, selectedParticipants);
  }, [totalMinor, customSplitsMinor, selectedParticipants]);

  const receiptCurrencyMismatch = Boolean(
    receiptMeta?.scannedWithAi &&
      selectedGroup &&
      receiptMeta.currency &&
      receiptMeta.currency.toUpperCase() !== selectedGroup.currency.toUpperCase()
  );

  const handleApplyScannedReceipt = (verified: {
    title: string;
    amount: string;
    date: string;
    category: string;
    description: string;
    merchantName: string;
    currency: string;
    itemsCount: number;
  }) => {
    setTitle(verified.title);
    setAmountInput(verified.amount);
    if (verified.date && isValidDateString(verified.date)) setExpenseDate(verified.date);
    setCategory(verified.category);
    setDescription(verified.description);
    setReceiptMeta({
      merchantName: verified.merchantName,
      receiptDate: verified.date,
      totalMinor: parseMajorToMinor(verified.amount) ?? 0,
      currency: verified.currency.trim().toUpperCase() || selectedGroup?.currency || 'PKR',
      itemsCount: verified.itemsCount,
      scannedWithAi: true,
    });
    showToast('Receipt details filled in. Check splits and save.', 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !profile || submitting) return;
    setError(null);

    if (!title.trim()) return setError('Expense title is required.');
    if (!totalMinor || totalMinor <= 0) return setError('Total amount must be greater than zero.');
    if (!isValidDateString(expenseDate)) return setError('Enter a valid expense date.');
    if (selectedParticipants.length === 0)
      return setError('Select at least one participant to split this bill.');
    if (!selectedGroup.memberIds.includes(paidBy))
      return setError('Choose a valid payer from the group.');

    let finalSplits: Record<string, number>;
    if (splitMethod === 'equal') {
      finalSplits = computeEqualSplits(totalMinor, selectedParticipants, rotationSeed);
    } else {
      if (!customValidation.valid) {
        return setError(customValidation.error || 'Custom split amounts must add up to the total.');
      }
      finalSplits = customSplitsMinor;
    }

    setSubmitting(true);
    try {
      const expenseId = await createExpense({
        group: selectedGroup,
        title: title.trim(),
        description: description.trim(),
        category,
        amountMinor: totalMinor,
        paidBy,
        splitMethod,
        participantIds: selectedParticipants,
        splits: finalSplits,
        expenseDate,
        receiptMeta,
        actor: profile,
      });
      showToast(`Saved expense "${title.trim()}".`, 'success');
      navigate(`/expenses/${expenseId}`);
    } catch (err) {
      setError(formatUserFacingError(err, 'Unable to save expense right now. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Record Expense" breadcrumb="Transactions">
        <SkeletonFormPanel />
      </AppShell>
    );
  }

  if (groups.length === 0 || !selectedGroup) {
    return (
      <AppShell title="Record Expense" breadcrumb="Transactions">
        <EmptyState
          icon={Users}
          title="Create a Group First"
          description="Bills belong to a group so balances and settlements can be calculated across members."
          actionLabel="Create Group"
          actionTo="/groups/new"
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Record Expense"
      breadcrumb="Transactions"
      action={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setScannerOpen(true)}
          >
            <ScanLine className="w-4 h-4 text-lime" aria-hidden="true" />
            <span>Scan Receipt</span>
          </Button>
          <Link
            to={`/groups/${selectedGroup.id}`}
            className={getButtonClasses('secondary', 'sm', 'hidden sm:inline-flex')}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 kc-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-hairline">
            <div>
              <h2 className="text-[20px] leading-[1.2] font-medium text-ink">Bill Details</h2>
              <p className="text-[13px] text-muted mt-1">
                Enter bill information manually or scan a receipt photo to pre-fill fields.
              </p>
            </div>
            {receiptMeta?.scannedWithAi && (
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-lime">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Filled from receipt ({receiptMeta.merchantName})</span>
              </span>
            )}
          </div>

          {receiptCurrencyMismatch && receiptMeta && (
            <div
              role="status"
              className="mb-6 p-4 rounded-[14px] bg-lime-tint border border-hairline-hot flex items-start gap-3 text-[13px] leading-[1.5] text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-lime" aria-hidden="true" />
              <span>
                The scanned receipt is in <strong>{receiptMeta.currency}</strong>, while this group
                tracks expenses in <strong>{selectedGroup.currency}</strong>. Convert the amount to{' '}
                {selectedGroup.currency} or switch groups before saving.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <ExpenseDetailsFields
              groups={groups}
              selectedGroup={selectedGroup}
              currentUserId={profile?.uid}
              title={title}
              amountInput={amountInput}
              paidBy={paidBy}
              category={category}
              expenseDate={expenseDate}
              description={description}
              onGroupChange={setGroupId}
              onTitleChange={setTitle}
              onAmountChange={setAmountInput}
              onPaidByChange={setPaidBy}
              onCategoryChange={setCategory}
              onDateChange={setExpenseDate}
              onDescriptionChange={setDescription}
            />

            <ParticipantSplitList
              group={selectedGroup}
              currentUserId={profile?.uid}
              splitMethod={splitMethod}
              selectedParticipants={selectedParticipants}
              equalSplitsPreview={equalSplitsPreview}
              customSplitInputs={customSplitInputs}
              totalMinor={totalMinor}
              customValidation={customValidation}
              onSplitMethodChange={setSplitMethod}
              onToggleParticipant={(uid) =>
                setSelectedParticipants((prev) =>
                  prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
                )
              }
              onCustomSplitChange={(uid, val) =>
                setCustomSplitInputs((prev) => ({ ...prev, [uid]: val }))
              }
            />

            <div className="pt-5 border-t border-hairline flex items-center justify-end gap-3">
              <Link
                to={`/groups/${selectedGroup.id}`}
                className={getButtonClasses('secondary', 'md')}
              >
                Cancel
              </Link>
              <Button type="submit" variant="primary" loading={submitting}>
                <span>{submitting ? 'Saving...' : 'Save Expense'}</span>
              </Button>
            </div>
          </form>
        </div>

        <SplitPreviewPanel
          group={selectedGroup}
          currentUserId={profile?.uid}
          paidBy={paidBy}
          splitMethod={splitMethod}
          totalMinor={totalMinor}
          selectedParticipants={selectedParticipants}
          activeSplitsMap={splitMethod === 'equal' ? equalSplitsPreview : customSplitsMinor}
        />
      </div>

      <ReceiptScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onApplyVerifiedReceipt={handleApplyScannedReceipt}
      />
    </AppShell>
  );
}
