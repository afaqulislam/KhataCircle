import { formatMinorCurrency } from '../../lib/finance';
import type { Group, SplitMethod } from '../../types';

interface SplitPreviewPanelProps {
  group: Group;
  currentUserId?: string;
  paidBy: string;
  splitMethod: SplitMethod;
  totalMinor: number | null;
  selectedParticipants: string[];
  activeSplitsMap: Record<string, number> | null;
}

export function SplitPreviewPanel({
  group,
  currentUserId,
  paidBy,
  splitMethod,
  totalMinor,
  selectedParticipants,
  activeSplitsMap,
}: SplitPreviewPanelProps) {
  return (
    <aside className="lg:col-span-4 kc-card glow-bottom-left p-6 space-y-6 lg:sticky lg:top-20 overflow-hidden">
      <div className="relative z-10">
        <h2 className="text-[12px] font-medium text-faint">Split Preview</h2>
        <p className="mt-2 text-[32px] leading-[1.1] font-semibold text-lime tabular-nums">
          {totalMinor && totalMinor > 0
            ? formatMinorCurrency(totalMinor, group.currency)
            : formatMinorCurrency(0, group.currency)}
        </p>
        <p className="mt-1.5 text-[12px] text-muted">
          {splitMethod === 'equal' ? 'Equal split' : 'Custom split'} in {group.name}
        </p>
      </div>

      <div className="relative z-10 rounded-[18px] bg-surface-alt/95 border border-hairline p-5 space-y-4">
        <div className="space-y-3 text-[12px] pb-4 border-b border-hairline">
          <div className="flex justify-between gap-2">
            <span className="text-faint">Paid By</span>
            <span className="font-medium text-ink text-right">
              {group.members[paidBy]?.name || 'Member'}
              {paidBy === currentUserId ? ' (You)' : ''}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-faint">Participants</span>
            <span className="tabular-nums font-medium text-ink">
              {selectedParticipants.length} selected
            </span>
          </div>
        </div>

        <div>
          <p className="text-[12px] font-medium text-faint mb-3">Per-Member Share</p>
          {selectedParticipants.length === 0 ? (
            <p className="text-[12px] text-muted">Select participants to preview shares.</p>
          ) : (
            <div className="space-y-3">
              {selectedParticipants.map((uid) => {
                const name = group.members[uid]?.name || 'Member';
                const share = activeSplitsMap?.[uid] ?? 0;
                return (
                  <div key={uid} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="text-muted truncate">
                      {name}
                      {uid === currentUserId ? ' (You)' : ''}
                    </span>
                    <span className="tabular-nums font-semibold text-ink shrink-0">
                      {share >= 0 && totalMinor && totalMinor > 0
                        ? formatMinorCurrency(share, group.currency)
                        : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
