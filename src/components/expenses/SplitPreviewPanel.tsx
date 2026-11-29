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
    <aside className="lg:col-span-4 woday-dark-block p-6 space-y-6 lg:sticky lg:top-20">
      <div>
        <h2 className="text-xs font-semibold text-woday-muted-light font-sans">Split Preview</h2>
        <p className="mt-2 text-3xl font-bold text-woday-on-dark font-display tabular-nums">
          {totalMinor && totalMinor > 0
            ? formatMinorCurrency(totalMinor, group.currency)
            : formatMinorCurrency(0, group.currency)}
        </p>
        <p className="mt-1 text-xs text-woday-muted-light">
          {splitMethod === 'equal' ? 'Equal split' : 'Custom split'} in {group.name}
        </p>
      </div>

      <div className="woday-card p-5 space-y-4">
        <div className="space-y-3 text-xs pb-4 border-b border-woday-muted-light/30">
          <div className="flex justify-between gap-2">
            <span className="text-woday-muted-dark">Paid By</span>
            <span className="font-semibold text-woday-ink text-right">
              {group.members[paidBy]?.name || 'Member'}
              {paidBy === currentUserId ? ' (You)' : ''}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-woday-muted-dark">Participants</span>
            <span className="tabular-nums font-semibold text-woday-ink">
              {selectedParticipants.length} selected
            </span>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-woday-muted-dark mb-3">Per-Member Share</p>
          {selectedParticipants.length === 0 ? (
            <p className="text-xs text-woday-muted-dark">Select participants to preview shares.</p>
          ) : (
            <div className="space-y-3">
              {selectedParticipants.map((uid) => {
                const name = group.members[uid]?.name || 'Member';
                const share = activeSplitsMap?.[uid] ?? 0;
                return (
                  <div key={uid} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-woday-ink truncate">
                      {name}
                      {uid === currentUserId ? ' (You)' : ''}
                    </span>
                    <span className="tabular-nums font-semibold text-woday-ink shrink-0">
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
