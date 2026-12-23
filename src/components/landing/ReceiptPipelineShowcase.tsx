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
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="kc-chip-lime inline-block mb-3">Receipt Engine</span>
          <h3 className="text-[28px] sm:text-[36px] leading-[1.15] font-semibold text-ink font-display">
            Paper Receipts Straight Into <span className="text-lime">Exact Splits</span>
          </h3>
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
        <div className="lg:col-span-6 kc-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-hairline">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[14px] bg-card-raised border border-hairline-hot flex items-center justify-center shrink-0">
                  <ReceiptText className="w-5 h-5 text-lime" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[17px] leading-[1.3] font-semibold text-ink font-display">
                    {activeReceipt.merchant}
                  </p>
                  <p className="text-[12px] text-muted tabular-nums mt-0.5">
                    {activeReceipt.date} · {activeReceipt.category}
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-lime whitespace-nowrap">
                Reviewed Draft
              </span>
            </div>

            <div className="divide-y divide-hairline my-4">
              {activeReceipt.items.map((item) => (
                <div
                  key={item.name}
                  className="py-3.5 flex items-center justify-between gap-4 text-[14px]"
                >
                  <span className="text-ink">{item.name}</span>
                  <span className="tabular-nums font-semibold text-ink shrink-0">
                    {formatMinorCurrency(item.amountMinor, activeReceipt.currency)}
                  </span>
                </div>
              ))}
              {activeReceipt.taxMinor > 0 && (
                <div className="py-3.5 flex items-center justify-between gap-4 text-[14px]">
                  <span className="text-muted">Tax &amp; charges</span>
                  <span className="tabular-nums font-semibold text-muted shrink-0">
                    {formatMinorCurrency(activeReceipt.taxMinor, activeReceipt.currency)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-hairline-strong flex items-center justify-between gap-4">
            <p className="text-[12px] text-muted">
              Extracted total ({activeReceipt.totalMinor.toLocaleString('en-US')} minor units)
            </p>
            <p className="text-[22px] leading-[1.2] font-semibold text-ink font-display tabular-nums">
              {formatMinorCurrency(activeReceipt.totalMinor, activeReceipt.currency)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 kc-course-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="pb-5 border-b border-hairline">
              <p className="text-[17px] leading-[1.3] font-semibold text-ink font-display">
                Deterministic Minor-Unit Split
              </p>
              <p className="text-[13px] text-muted mt-1">
                Remainder rule assigns +0.01 only where integer division leaves leftover paisa.
              </p>
            </div>

            <div className="my-5 p-4 rounded-[16px] border border-hairline bg-card-raised">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted tabular-nums">
                <span>
                  Base share: {formatMinorCurrency(allocation.baseShare, activeReceipt.currency)}
                </span>
                <span className="text-lime font-semibold">
                  Remainder: {allocation.remainder} of {selectedMembers.length}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {selectedMembers.map((member, index) => {
                const memberShare = allocation.splits[member.uid] ?? 0;
                const getsRemainder = index < allocation.remainder;
                return (
                  <div
                    key={member.uid}
                    className="px-4 py-3.5 rounded-[14px] border border-hairline bg-surface flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[14px] font-semibold text-ink">{member.name}</span>
                      {getsRemainder && (
                        <span className="text-[12px] text-lime tabular-nums">
                          +0.01 remainder
                        </span>
                      )}
                    </div>
                    <span className="text-[15px] font-semibold text-ink tabular-nums font-display">
                      {formatMinorCurrency(memberShare, activeReceipt.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-hairline flex items-center justify-between gap-4 text-[13px]">
            <span className="text-muted">Sum of member shares</span>
            <span className="font-semibold text-lime tabular-nums">
              {formatMinorCurrency(allocation.sumMinor, activeReceipt.currency)} · Exact match
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
