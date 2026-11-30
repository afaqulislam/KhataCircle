import { useMemo, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { computeEqualSplits, formatMinorCurrency } from '../../lib/finance';
import type { CurrencyCode } from '../../types';
import { SegmentedTabs } from '../ui/SegmentedTabs';

interface ReceiptLineItem {
  name: string;
  amountMinor: number;
}

interface SampleReceipt {
  id: string;
  label: string;
  merchant: string;
  date: string;
  category: string;
  currency: CurrencyCode;
  items: ReceiptLineItem[];
  taxMinor: number;
  totalMinor: number;
}

const SAMPLE_RECEIPTS: SampleReceipt[] = [
  {
    id: 'alfatah',
    label: 'Al-Fatah Grocery',
    merchant: 'Al-Fatah Supermarket',
    date: '2026-11-24',
    category: 'Groceries',
    currency: 'PKR',
    items: [
      { name: 'Basmati rice 5 kg & lentils', amountMinor: 285000 },
      { name: 'Cooking oil, tea & spices', amountMinor: 214500 },
      { name: 'Fresh produce & dairy', amountMinor: 147500 },
    ],
    taxMinor: 33000,
    totalMinor: 680000,
  },
  {
    id: 'pso',
    label: 'PSO Fuel & Toll',
    merchant: 'PSO Highway Station',
    date: '2026-11-22',
    category: 'Travel',
    currency: 'PKR',
    items: [
      { name: 'Unleaded petrol 28.4 L', amountMinor: 795200 },
      { name: 'M-Tag motorway toll top-up', amountMinor: 150000 },
      { name: 'Windshield & coolant check', amountMinor: 54800 },
    ],
    taxMinor: 0,
    totalMinor: 1000000,
  },
  {
    id: 'dinner',
    label: 'Group Dinner',
    merchant: 'Monolith Kitchen',
    date: '2026-11-20',
    category: 'Dining',
    currency: 'PKR',
    items: [
      { name: 'Shared platters & mains', amountMinor: 560000 },
      { name: 'Fresh lime & mint pitchers', amountMinor: 112000 },
      { name: 'Service & GST', amountMinor: 78000 },
    ],
    taxMinor: 0,
    totalMinor: 750000,
  },
];

const ALL_MEMBERS = [
  { uid: 'm1', name: 'Ayesha' },
  { uid: 'm2', name: 'Bilal' },
  { uid: 'm3', name: 'Saad' },
  { uid: 'm4', name: 'Hina' },
];

export function ReceiptPipelineShowcase() {
  const [receiptId, setReceiptId] = useState<string>('pso');
  const [participantCount, setParticipantCount] = useState<'3' | '4'>('3');

  const activeReceipt = useMemo(
    () => SAMPLE_RECEIPTS.find((r) => r.id === receiptId) ?? SAMPLE_RECEIPTS[0],
    [receiptId]
  );

  const selectedMembers = useMemo(
    () => ALL_MEMBERS.slice(0, participantCount === '3' ? 3 : 4),
    [participantCount]
  );

  const allocation = useMemo(() => {
    const ids = selectedMembers.map((m) => m.uid);
    const splits = computeEqualSplits(activeReceipt.totalMinor, ids);
    const baseShare = Math.floor(activeReceipt.totalMinor / ids.length);
    const remainder = activeReceipt.totalMinor % ids.length;
    const sumMinor = Object.values(splits).reduce((acc, v) => acc + v, 0);

    return { splits, baseShare, remainder, sumMinor };
  }, [activeReceipt.totalMinor, selectedMembers]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-[14px] leading-[1.5] font-semibold text-woday-muted-dark mb-2">
            Receipt-to-Ledger Pipeline
          </p>
          <h2 className="text-[30px] sm:text-[48px] leading-[1.12] font-normal text-woday-ink font-display max-w-[18ch]">
            Paper Receipts Straight Into Exact Splits
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            ariaLabel="Sample receipt previews"
            options={SAMPLE_RECEIPTS.map((r) => ({ id: r.id, label: r.label }))}
            value={receiptId}
            onChange={setReceiptId}
          />
          <SegmentedTabs
            ariaLabel="Group member count"
            options={[
              { id: '3', label: '3 Members' },
              { id: '4', label: '4 Members' },
            ]}
            value={participantCount}
            onChange={setParticipantCount}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 woday-card p-6 sm:p-8 border border-woday-muted-light/25 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-woday-light">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-woday-light flex items-center justify-center shrink-0">
                  <ReceiptText className="w-5 h-5 text-woday-ink" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[16px] leading-[1.3] font-semibold text-woday-ink font-display">
                    {activeReceipt.merchant}
                  </p>
                  <p className="text-[12px] leading-[1.5] text-woday-muted-dark tabular-nums">
                    {activeReceipt.date} · {activeReceipt.category}
                  </p>
                </div>
              </div>
              <span className="text-[12px] leading-[1.5] font-semibold text-woday-muted-dark">
                Reviewed Draft
              </span>
            </div>

            <div className="divide-y divide-woday-light my-4">
              {activeReceipt.items.map((item) => (
                <div
                  key={item.name}
                  className="py-3 flex items-center justify-between gap-4 text-[14px] leading-[1.5]"
                >
                  <span className="text-woday-ink">{item.name}</span>
                  <span className="tabular-nums font-semibold text-woday-ink shrink-0">
                    {formatMinorCurrency(item.amountMinor, activeReceipt.currency)}
                  </span>
                </div>
              ))}
              {activeReceipt.taxMinor > 0 && (
                <div className="py-3 flex items-center justify-between gap-4 text-[14px] leading-[1.5]">
                  <span className="text-woday-muted-dark">Tax &amp; charges</span>
                  <span className="tabular-nums font-semibold text-woday-muted-dark shrink-0">
                    {formatMinorCurrency(activeReceipt.taxMinor, activeReceipt.currency)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-woday-dark flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] leading-[1.5] text-woday-muted-dark">
                Extracted Total ({activeReceipt.totalMinor.toLocaleString('en-US')} minor units)
              </p>
            </div>
            <p className="text-[22px] leading-[1.2] font-bold text-woday-ink font-display tabular-nums">
              {formatMinorCurrency(activeReceipt.totalMinor, activeReceipt.currency)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 woday-dark-block p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-woday-muted-dark/40">
              <div>
                <p className="text-[16px] leading-[1.3] font-semibold text-woday-on-dark font-display">
                  Deterministic Minor-Unit Split
                </p>
                <p className="text-[12px] leading-[1.5] text-woday-muted-light mt-1">
                  Sorted remainder rule assigns +0.01 only where division leaves remainder paisa.
                </p>
              </div>
            </div>

            <div className="my-5 p-4 rounded-[20px] border border-woday-muted-dark/40 bg-woday-btn-active">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] leading-[1.5] text-woday-muted-light tabular-nums">
                <span>
                  Base share: {formatMinorCurrency(allocation.baseShare, activeReceipt.currency)}
                </span>
                <span>
                  Remainder minor units: {allocation.remainder} of {selectedMembers.length}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {selectedMembers.map((member, index) => {
                const memberShare = allocation.splits[member.uid] ?? 0;
                const getsRemainder = index < allocation.remainder;
                return (
                  <div
                    key={member.uid}
                    className="px-4 py-3 rounded-[10px] border border-woday-muted-dark/40 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[14px] leading-[1.5] font-semibold text-woday-on-dark">
                        {member.name}
                      </span>
                      {getsRemainder && (
                        <span className="text-[12px] leading-[1.4] text-woday-muted-light tabular-nums">
                          +0.01 remainder
                        </span>
                      )}
                    </div>
                    <span className="text-[14px] leading-[1.5] font-bold text-woday-on-dark tabular-nums font-display">
                      {formatMinorCurrency(memberShare, activeReceipt.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-woday-muted-dark/40 flex items-center justify-between gap-4 text-[12px] leading-[1.5]">
            <span className="text-woday-muted-light">Sum of member shares</span>
            <span className="font-bold text-woday-on-dark tabular-nums">
              {formatMinorCurrency(allocation.sumMinor, activeReceipt.currency)} (Exact match)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
