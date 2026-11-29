import { useMemo, useState } from 'react';
import {
  calculateGroupBalances,
  computeEqualSplits,
  formatMinorCurrency,
  simplifyGroupDebts,
} from '../../lib/finance';
import type { CurrencyCode, Expense } from '../../types';
import { SegmentedTabs } from '../ui/SegmentedTabs';

interface DemoScenario {
  id: string;
  label: string;
  currency: CurrencyCode;
  members: { uid: string; name: string }[];
  bills: {
    id: string;
    title: string;
    amountMinor: number;
    paidBy: string;
  }[];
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
      { id: 'b1', title: 'Monthly groceries', amountMinor: 1260000, paidBy: 'ayesha' },
      { id: 'b2', title: 'Electricity & fiber', amountMinor: 780000, paidBy: 'bilal' },
      { id: 'b3', title: 'Drinking water & gas', amountMinor: 210000, paidBy: 'ayesha' },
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
      { id: 'b1', title: 'Kitchen supplies', amountMinor: 540000, paidBy: 'zain' },
      { id: 'b2', title: 'Cleaning & maintenance', amountMinor: 450000, paidBy: 'omar' },
      { id: 'b3', title: 'Weekend dinner', amountMinor: 360000, paidBy: 'zain' },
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
      { id: 'b1', title: 'Fuel & toll', amountMinor: 1850000, paidBy: 'tariq' },
      { id: 'b2', title: 'Guesthouse stay', amountMinor: 2400000, paidBy: 'sana' },
      { id: 'b3', title: 'Trail snacks', amountMinor: 330000, paidBy: 'nadia' },
    ],
  },
];

export function LiveLedgerDemo() {
  const [scenarioId, setScenarioId] = useState<string>('hostel');
  const [payerOverride, setPayerOverride] = useState<Record<string, string>>({});

  const activeScenario = useMemo(
    () => DEMO_SCENARIOS.find((s) => s.id === scenarioId) ?? DEMO_SCENARIOS[0],
    [scenarioId]
  );

  const demoCalculation = useMemo(() => {
    const memberIds = activeScenario.members.map((m) => m.uid);
    const expenses: Expense[] = activeScenario.bills.map((bill, idx) => {
      const key = `${activeScenario.id}_${bill.id}`;
      const actualPayer = payerOverride[key] || bill.paidBy;
      return {
        id: bill.id,
        groupId: activeScenario.id,
        title: bill.title,
        description: '',
        category: 'Groceries',
        amountMinor: bill.amountMinor,
        currency: activeScenario.currency,
        paidBy: actualPayer,
        splitMethod: 'equal',
        participantIds: memberIds,
        memberIds,
        splits: computeEqualSplits(bill.amountMinor, memberIds),
        expenseDate: `2026-11-2${idx + 1}`,
        createdBy: actualPayer,
      };
    });

    const balances = calculateGroupBalances(memberIds, expenses, []);
    const transfers = simplifyGroupDebts(balances);
    const totalMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);

    return { expenses, balances, transfers, totalMinor };
  }, [activeScenario, payerOverride]);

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

  return (
    <div className="lg:col-span-7 bg-woday-surface text-woday-ink rounded-[30px] overflow-hidden">
      <div className="px-6 py-4 border-b border-woday-light flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          ariaLabel="Sample group scenarios"
          options={DEMO_SCENARIOS.map((sc) => ({ id: sc.id, label: sc.label }))}
          value={scenarioId}
          onChange={setScenarioId}
          className="max-w-full overflow-x-auto"
        />
        <span className="text-[12px] leading-[1.5] text-woday-muted-dark">
          Click any payer to recalculate
        </span>
      </div>

      <div className="divide-y divide-woday-light">
        {demoCalculation.expenses.map((bill) => (
          <div
            key={bill.id}
            className="px-6 py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 text-[14px] leading-[1.5]"
          >
            <div className="min-w-0">
              <p className="font-semibold text-woday-ink truncate">{bill.title}</p>
              <p className="text-[12px] leading-[1.5] text-woday-muted-dark mt-1">
                Split equally among {activeScenario.members.length} members
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => cycleBillPayer(bill.id, bill.paidBy)}
                className="px-3 py-2 min-h-[36px] text-[12px] leading-[1.5] font-semibold text-woday-ink bg-woday-light hover:bg-woday-dark hover:text-woday-on-dark rounded-[20px] transition-[background-color,color] duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer whitespace-nowrap"
                title="Click to switch who paid this bill"
              >
                Paid by {memberNameMap[bill.paidBy]}
              </button>
              <span className="tabular-nums font-bold text-woday-ink w-24 text-right font-display">
                {formatMinorCurrency(bill.amountMinor, activeScenario.currency)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-woday-light divide-y sm:divide-y-0 sm:divide-x divide-woday-light bg-woday-light">
        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink">
              Member Balances
            </p>
            <span className="text-[12px] leading-[1.5] tabular-nums text-woday-muted-dark">
              Total {formatMinorCurrency(demoCalculation.totalMinor, activeScenario.currency)}
            </span>
          </div>
          <div className="space-y-2 text-[12px] leading-[1.5]">
            {activeScenario.members.map((m) => {
              const net = demoCalculation.balances[m.uid]?.netBalanceMinor ?? 0;
              return (
                <div key={m.uid} className="flex items-center justify-between">
                  <span className="text-woday-ink font-semibold">{m.name}</span>
                  <span
                    className={`tabular-nums font-semibold ${
                      net === 0 ? 'text-woday-muted-dark' : 'text-woday-ink'
                    }`}
                  >
                    {net === 0
                      ? 'Settled'
                      : net > 0
                        ? `+${formatMinorCurrency(net, activeScenario.currency)}`
                        : formatMinorCurrency(net, activeScenario.currency)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 flex flex-col justify-between">
          <div>
            <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink mb-3">
              Simplified Transfers
            </p>
            {demoCalculation.transfers.length === 0 ? (
              <p className="text-[12px] leading-[1.5] text-woday-ink font-semibold">
                Everyone is already even.
              </p>
            ) : (
              <div className="space-y-2 text-[12px] leading-[1.5]">
                {demoCalculation.transfers.map((tr) => (
                  <div
                    key={`${tr.fromUserId}-${tr.toUserId}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-woday-ink">
                      {memberNameMap[tr.fromUserId]} pays {memberNameMap[tr.toUserId]}
                    </span>
                    <span className="tabular-nums font-bold text-woday-ink shrink-0">
                      {formatMinorCurrency(tr.amountMinor, activeScenario.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="mt-4 pt-3 border-t border-woday-muted-light/30 text-[12px] leading-[1.5] text-woday-muted-dark">
            Calculated live in integer minor units
          </p>
        </div>
      </div>
    </div>
  );
}
