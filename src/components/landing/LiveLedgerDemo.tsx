import React, { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Users, X } from 'lucide-react';
import {
  calculateGroupBalances,
  computeEqualSplits,
  formatMinorCurrency,
  parseMajorToMinor,
  simplifyGroupDebts,
  verifyZeroSumInvariant,
} from '../../lib/finance';
import type { CurrencyCode, Expense, Settlement } from '../../types';
import { SegmentedTabs } from '../ui/SegmentedTabs';

interface DemoBill {
  id: string;
  title: string;
  category: string;
  amountMinor: number;
  paidBy: string;
  participantIds: string[];
}

interface DemoScenario {
  id: string;
  label: string;
  currency: CurrencyCode;
  members: { uid: string; name: string }[];
  bills: DemoBill[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'hostel',
    label: 'Hostel Room 204',
    currency: 'PKR',
    members: [
      { uid: 'ayesha', name: 'Ayesha' },
      { uid: 'bilal', name: 'Bilal' },
      { uid: 'saad', name: 'Saad' },
    ],
    bills: [
      {
        id: 'b1',
        title: 'Monthly groceries',
        category: 'Groceries',
        amountMinor: 1260000,
        paidBy: 'ayesha',
        participantIds: ['ayesha', 'bilal', 'saad'],
      },
      {
        id: 'b2',
        title: 'Electricity & fiber',
        category: 'Utilities',
        amountMinor: 780000,
        paidBy: 'bilal',
        participantIds: ['ayesha', 'bilal', 'saad'],
      },
      {
        id: 'b3',
        title: 'Drinking water & gas',
        category: 'Utilities',
        amountMinor: 210000,
        paidBy: 'ayesha',
        participantIds: ['ayesha', 'bilal', 'saad'],
      },
    ],
  },
  {
    id: 'apartment',
    label: 'Apartment 4B',
    currency: 'PKR',
    members: [
      { uid: 'zain', name: 'Zain' },
      { uid: 'hamza', name: 'Hamza' },
      { uid: 'omar', name: 'Omar' },
    ],
    bills: [
      {
        id: 'b1',
        title: 'Kitchen supplies',
        category: 'Groceries',
        amountMinor: 540000,
        paidBy: 'zain',
        participantIds: ['zain', 'hamza', 'omar'],
      },
      {
        id: 'b2',
        title: 'Cleaning & maintenance',
        category: 'Home',
        amountMinor: 450000,
        paidBy: 'omar',
        participantIds: ['zain', 'hamza', 'omar'],
      },
      {
        id: 'b3',
        title: 'Weekend dinner',
        category: 'Dining',
        amountMinor: 360000,
        paidBy: 'zain',
        participantIds: ['zain', 'hamza', 'omar'],
      },
    ],
  },
  {
    id: 'trip',
    label: 'Hunza Road Trip',
    currency: 'PKR',
    members: [
      { uid: 'sana', name: 'Sana' },
      { uid: 'tariq', name: 'Tariq' },
      { uid: 'nadia', name: 'Nadia' },
    ],
    bills: [
      {
        id: 'b1',
        title: 'Fuel & toll',
        category: 'Travel',
        amountMinor: 1850000,
        paidBy: 'tariq',
        participantIds: ['sana', 'tariq', 'nadia'],
      },
      {
        id: 'b2',
        title: 'Guesthouse stay',
        category: 'Lodging',
        amountMinor: 2400000,
        paidBy: 'sana',
        participantIds: ['sana', 'tariq', 'nadia'],
      },
      {
        id: 'b3',
        title: 'Trail snacks',
        category: 'Dining',
        amountMinor: 330000,
        paidBy: 'nadia',
        participantIds: ['sana', 'tariq', 'nadia'],
      },
    ],
  },
];

const CURRENCIES: readonly { id: CurrencyCode; label: string }[] = [
  { id: 'PKR', label: 'PKR' },
  { id: 'USD', label: 'USD' },
  { id: 'GBP', label: 'GBP' },
  { id: 'EUR', label: 'EUR' },
];

export function LiveLedgerDemo() {
  const [scenarioId, setScenarioId] = useState<string>('hostel');
  const [currencyOverride, setCurrencyOverride] = useState<CurrencyCode | null>(null);
  const [payerOverride, setPayerOverride] = useState<Record<string, string>>({});
  const [participantsOverride, setParticipantsOverride] = useState<Record<string, string[]>>({});
  const [customBillsByScenario, setCustomBillsByScenario] = useState<Record<string, DemoBill[]>>({});
  const [settledByScenario, setSettledByScenario] = useState<Record<string, Settlement[]>>({});

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newPayer, setNewPayer] = useState('');
  const [formError, setFormError] = useState('');

  const activeScenario = useMemo(
    () => DEMO_SCENARIOS.find((s) => s.id === scenarioId) ?? DEMO_SCENARIOS[0],
    [scenarioId]
  );

  const activeCurrency: CurrencyCode = currencyOverride ?? activeScenario.currency;

  const activeCustomBills = customBillsByScenario[activeScenario.id] ?? [];
  const activeSettlements = settledByScenario[activeScenario.id] ?? [];

  const allScenarioBills = useMemo(
    () => [...activeScenario.bills, ...activeCustomBills],
    [activeScenario.bills, activeCustomBills]
  );

  const hasModifications = useMemo(() => {
    const prefix = `${activeScenario.id}_`;
    const hasPayer = Object.keys(payerOverride).some((k) => k.startsWith(prefix));
    const hasParticipants = Object.keys(participantsOverride).some((k) => k.startsWith(prefix));
    return (
      hasPayer ||
      hasParticipants ||
      activeCustomBills.length > 0 ||
      activeSettlements.length > 0 ||
      currencyOverride !== null
    );
  }, [
    activeScenario.id,
    payerOverride,
    participantsOverride,
    activeCustomBills.length,
    activeSettlements.length,
    currencyOverride,
  ]);

  const demoCalculation = useMemo(() => {
    const memberIds = activeScenario.members.map((m) => m.uid);
    const expenses: Expense[] = allScenarioBills.map((bill, idx) => {
      const key = `${activeScenario.id}_${bill.id}`;
      const actualPayer = payerOverride[key] || bill.paidBy;
      const actualParticipants = participantsOverride[key] || bill.participantIds;
      const safeParticipants = actualParticipants.length > 0 ? actualParticipants : memberIds;

      return {
        id: bill.id,
        groupId: activeScenario.id,
        title: bill.title,
        description: '',
        category: bill.category,
        amountMinor: bill.amountMinor,
        currency: activeCurrency,
        paidBy: actualPayer,
        splitMethod: 'equal',
        participantIds: safeParticipants,
        memberIds,
        splits: computeEqualSplits(bill.amountMinor, safeParticipants),
        expenseDate: `2026-11-${String((idx % 28) + 1).padStart(2, '0')}`,
        createdBy: actualPayer,
      };
    });

    const balances = calculateGroupBalances(memberIds, expenses, activeSettlements);
    const transfers = simplifyGroupDebts(balances);
    const totalMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);
    const maxAbsBalance = Math.max(
      1,
      ...Object.values(balances).map((b) => Math.abs(b.netBalanceMinor))
    );
    const isZeroSum = verifyZeroSumInvariant(balances);

    return { expenses, balances, transfers, totalMinor, maxAbsBalance, isZeroSum };
  }, [
    activeScenario.id,
    activeScenario.members,
    allScenarioBills,
    payerOverride,
    participantsOverride,
    activeCurrency,
    activeSettlements,
  ]);

  const memberNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    activeScenario.members.forEach((m) => {
      map[m.uid] = m.name;
    });
    return map;
  }, [activeScenario]);

  const cycleBillPayer = (billId: string, currentPayer: string) => {
    const idx = activeScenario.members.findIndex((m) => m.uid === currentPayer);
    const nextMember = activeScenario.members[(idx + 1) % activeScenario.members.length];
    setPayerOverride((prev) => ({
      ...prev,
      [`${activeScenario.id}_${billId}`]: nextMember.uid,
    }));
  };

  const toggleParticipant = (billId: string, uid: string, currentParticipants: string[]) => {
    const exists = currentParticipants.includes(uid);
    if (exists && currentParticipants.length <= 1) return;
    const next = exists
      ? currentParticipants.filter((id) => id !== uid)
      : [...currentParticipants, uid];
    setParticipantsOverride((prev) => ({
      ...prev,
      [`${activeScenario.id}_${billId}`]: next,
    }));
  };

  const handleMarkTransferPaid = (fromUserId: string, toUserId: string, amountMinor: number) => {
    const newSettlement: Settlement = {
      id: `demo_stl_${Date.now()}_${fromUserId}_${toUserId}`,
      groupId: activeScenario.id,
      memberIds: activeScenario.members.map((m) => m.uid),
      fromUserId,
      toUserId,
      amountMinor,
      currency: activeCurrency,
      status: 'paid',
      note: 'Cash / Bank',
      settledDate: '2026-11-30',
      recordedBy: fromUserId,
    };
    setSettledByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: [...(prev[activeScenario.id] ?? []), newSettlement],
    }));
  };

  const handleUndoSettlement = (settlementId: string) => {
    setSettledByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: (prev[activeScenario.id] ?? []).filter((s) => s.id !== settlementId),
    }));
  };

  const handleScenarioChange = (nextId: string) => {
    setScenarioId(nextId);
    setShowAddForm(false);
    setFormError('');
    const nextScenario = DEMO_SCENARIOS.find((s) => s.id === nextId);
    if (nextScenario) {
      setNewPayer(nextScenario.members[0].uid);
    }
  };

  const handleResetScenario = () => {
    const prefix = `${activeScenario.id}_`;
    setPayerOverride((prev) => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith(prefix)) next[k] = v;
      });
      return next;
    });
    setParticipantsOverride((prev) => {
      const next: Record<string, string[]> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith(prefix)) next[k] = v;
      });
      return next;
    });
    setCustomBillsByScenario((prev) => {
      const next = { ...prev };
      delete next[activeScenario.id];
      return next;
    });
    setSettledByScenario((prev) => {
      const next = { ...prev };
      delete next[activeScenario.id];
      return next;
    });
    setCurrencyOverride(null);
    setFormError('');
  };

  const handleAddBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      setFormError('Enter a short bill description.');
      return;
    }
    const parsedMinor = parseMajorToMinor(newAmount);
    if (parsedMinor === null || parsedMinor <= 0) {
      setFormError('Enter a positive amount up to 2 decimals (for example 1850.00).');
      return;
    }

    const payerId =
      newPayer && activeScenario.members.some((m) => m.uid === newPayer)
        ? newPayer
        : activeScenario.members[0].uid;

    const nextBill: DemoBill = {
      id: `custom_${Date.now()}`,
      title: trimmedTitle,
      category: 'Custom',
      amountMinor: parsedMinor,
      paidBy: payerId,
      participantIds: activeScenario.members.map((m) => m.uid),
    };

    setCustomBillsByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: [...(prev[activeScenario.id] ?? []), nextBill],
    }));

    setNewTitle('');
    setNewAmount('');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="lg:col-span-7 bg-woday-surface text-woday-ink rounded-[30px] overflow-hidden border border-woday-muted-dark/20">
      <div className="px-5 sm:px-6 py-4 border-b border-woday-light flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          ariaLabel="Sample group scenarios"
          options={DEMO_SCENARIOS.map((sc) => ({ id: sc.id, label: sc.label }))}
          value={scenarioId}
          onChange={handleScenarioChange}
          className="max-w-full overflow-x-auto"
        />

        <div className="flex items-center gap-2 ml-auto">
          <div
            role="group"
            aria-label="Preview currency"
            className="inline-flex items-center bg-woday-light rounded-[10px] p-1"
          >
            {CURRENCIES.map((cur) => {
              const selected = activeCurrency === cur.id;
              return (
                <button
                  key={cur.id}
                  type="button"
                  onClick={() => setCurrencyOverride(cur.id)}
                  className={`px-2 py-1 text-[12px] leading-[1.2] font-semibold rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer ${
                    selected
                      ? 'bg-woday-dark text-woday-on-dark'
                      : 'text-woday-muted-dark hover:text-woday-ink'
                  }`}
                >
                  {cur.label}
                </button>
              );
            })}
          </div>

          {hasModifications && (
            <button
              type="button"
              onClick={handleResetScenario}
              className="inline-flex items-center gap-1 px-2 py-1 min-h-[32px] text-[12px] leading-[1.2] font-semibold text-woday-muted-dark hover:text-woday-ink hover:bg-woday-light rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer"
              title="Reset scenario to defaults"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-5 sm:px-6 py-3 bg-woday-light/60 border-b border-woday-light flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] leading-[1.5] text-woday-muted-dark">
          Click any payer or member initials to test live split recalculations.
        </p>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setNewPayer(activeScenario.members[0].uid);
            setFormError('');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-[12px] leading-[1.2] font-semibold bg-woday-dark text-woday-on-dark hover:bg-woday-btn-hover rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer whitespace-nowrap"
        >
          {showAddForm ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Sample Bill</span>
            </>
          )}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddBillSubmit}
          className="px-5 sm:px-6 py-4 bg-woday-light border-b border-woday-muted-light/25 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label
                htmlFor="demo-bill-title"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
              >
                Bill Description
              </label>
              <input
                id="demo-bill-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Internet recharge"
                maxLength={48}
                className="woday-input px-3 py-2 min-h-[40px]"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="demo-bill-amount"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
              >
                Amount ({activeCurrency})
              </label>
              <input
                id="demo-bill-amount"
                type="text"
                inputMode="decimal"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="e.g. 1800.00"
                className="woday-input px-3 py-2 min-h-[40px] tabular-nums"
              />
            </div>
            <div className="sm:col-span-3">
              <label
                htmlFor="demo-bill-payer"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
              >
                Paid By
              </label>
              <select
                id="demo-bill-payer"
                value={newPayer || activeScenario.members[0].uid}
                onChange={(e) => setNewPayer(e.target.value)}
                className="woday-input px-3 py-2 min-h-[40px]"
              >
                {activeScenario.members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {formError ? (
              <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink">{formError}</p>
            ) : (
              <p className="text-[12px] leading-[1.5] text-woday-muted-dark">
                Splits equally across all {activeScenario.members.length} members in integer minor units.
              </p>
            )}
            <button
              type="submit"
              className="px-4 py-2 min-h-[36px] text-[12px] leading-[1.2] font-semibold bg-woday-dark text-woday-on-dark hover:bg-woday-btn-hover rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer"
            >
              Add to Ledger
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-woday-light">
        {demoCalculation.expenses.map((bill) => {
          const perMemberMinor = Math.floor(bill.amountMinor / bill.participantIds.length);
          return (
            <div
              key={bill.id}
              className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[14px] leading-[1.5]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-woday-ink truncate">{bill.title}</p>
                  <span className="text-[12px] leading-[1.5] text-woday-muted-dark">
                    {bill.category}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[12px] leading-[1.5] text-woday-muted-dark">
                    <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      ~{formatMinorCurrency(perMemberMinor, activeCurrency)} / each:
                    </span>
                  </span>
                  <div className="inline-flex items-center gap-1 flex-wrap">
                    {activeScenario.members.map((m) => {
                      const included = bill.participantIds.includes(m.uid);
                      return (
                        <button
                          key={m.uid}
                          type="button"
                          onClick={() => toggleParticipant(bill.id, m.uid, bill.participantIds)}
                          aria-pressed={included}
                          title={
                            included
                              ? `Exclude ${m.name} from ${bill.title}`
                              : `Include ${m.name} in ${bill.title}`
                          }
                          className={`px-2 py-0.5 text-[12px] leading-[1.3] font-semibold rounded-[10px] border transition-colors duration-200 ease-in-out cursor-pointer ${
                            included
                              ? 'bg-woday-dark text-woday-on-dark border-woday-dark'
                              : 'bg-woday-surface text-woday-muted-dark border-woday-muted-light/50 line-through'
                          }`}
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => cycleBillPayer(bill.id, bill.paidBy)}
                  className="px-3 py-2 min-h-[36px] text-[12px] leading-[1.5] font-semibold text-woday-ink bg-woday-light hover:bg-woday-dark hover:text-woday-on-dark rounded-[20px] transition-[background-color,color] duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer whitespace-nowrap"
                  title="Click to switch who paid this bill"
                >
                  Paid by {memberNameMap[bill.paidBy]}
                </button>
                <span className="tabular-nums font-bold text-woday-ink min-w-[106px] text-right font-display">
                  {formatMinorCurrency(bill.amountMinor, activeCurrency)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-woday-light divide-y sm:divide-y-0 sm:divide-x divide-woday-light bg-woday-light">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink">
              Member Net Balances
            </p>
            <span className="text-[12px] leading-[1.5] tabular-nums text-woday-muted-dark font-semibold">
              Total {formatMinorCurrency(demoCalculation.totalMinor, activeCurrency)}
            </span>
          </div>

          <div className="space-y-3 text-[12px] leading-[1.5]">
            {activeScenario.members.map((m) => {
              const record = demoCalculation.balances[m.uid];
              const net = record?.netBalanceMinor ?? 0;
              const paid = record?.totalPaidMinor ?? 0;
              const share = record?.totalShareMinor ?? 0;
              const pct = Math.min(
                100,
                Math.round((Math.abs(net) / demoCalculation.maxAbsBalance) * 100)
              );

              return (
                <div key={m.uid} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-woday-ink font-semibold">{m.name}</span>
                    <span
                      className={`tabular-nums font-bold ${
                        net === 0 ? 'text-woday-muted-dark' : 'text-woday-ink'
                      }`}
                    >
                      {net === 0
                        ? 'Settled'
                        : net > 0
                          ? `+${formatMinorCurrency(net, activeCurrency)}`
                          : formatMinorCurrency(net, activeCurrency)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-woday-surface rounded-[10px] overflow-hidden">
                    <div
                      className={`h-full rounded-[10px] transition-[width] duration-200 ease-in-out ${
                        net >= 0 ? 'bg-woday-dark' : 'bg-woday-muted-dark'
                      }`}
                      style={{ width: `${net === 0 ? 0 : Math.max(6, pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[12px] leading-[1.4] text-woday-muted-dark tabular-nums">
                    <span>Paid {formatMinorCurrency(paid, activeCurrency)}</span>
                    <span>Share {formatMinorCurrency(share, activeCurrency)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink">
                Minimum Transfers
              </p>
              <span className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums">
                {demoCalculation.transfers.length}{' '}
                {demoCalculation.transfers.length === 1 ? 'transfer' : 'transfers'}
              </span>
            </div>

            {demoCalculation.transfers.length === 0 ? (
              <div className="p-4 bg-woday-surface rounded-[20px] border border-woday-muted-light/25">
                <p className="text-[13px] leading-[1.5] text-woday-ink font-semibold">
                  All balances are settled to zero.
                </p>
                <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
                  Every member has paid and received their exact share.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-[12px] leading-[1.5]">
                {demoCalculation.transfers.map((tr) => (
                  <div
                    key={`${tr.fromUserId}-${tr.toUserId}`}
                    className="p-3 bg-woday-surface rounded-[10px] border border-woday-muted-light/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-woday-ink font-semibold truncate">
                        {memberNameMap[tr.fromUserId]} pays {memberNameMap[tr.toUserId]}
                      </p>
                      <p className="tabular-nums font-bold text-woday-ink">
                        {formatMinorCurrency(tr.amountMinor, activeCurrency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleMarkTransferPaid(tr.fromUserId, tr.toUserId, tr.amountMinor)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[32px] text-[12px] leading-[1.2] font-semibold bg-woday-dark text-woday-on-dark hover:bg-woday-btn-hover rounded-[10px] transition-colors duration-200 ease-in-out cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Paid</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeSettlements.length > 0 && (
              <div className="mt-4 pt-3 border-t border-woday-muted-light/25 space-y-2">
                <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
                  Recorded Payments
                </p>
                {activeSettlements.map((stl) => (
                  <div
                    key={stl.id}
                    className="flex items-center justify-between gap-2 text-[12px] leading-[1.5] text-woday-muted-dark"
                  >
                    <span className="truncate">
                      {memberNameMap[stl.fromUserId]} paid {memberNameMap[stl.toUserId]} (
                      <span className="tabular-nums">
                        {formatMinorCurrency(stl.amountMinor, activeCurrency)}
                      </span>
                      )
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUndoSettlement(stl.id)}
                      className="text-woday-ink font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      Undo
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-woday-muted-light/30 flex items-center justify-between gap-2 text-[12px] leading-[1.5] text-woday-muted-dark">
            <span>Zero-sum check</span>
            <span className="tabular-nums font-semibold text-woday-ink">
              {demoCalculation.isZeroSum ? 'Sum = 0.00 verified' : 'Check pending'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
