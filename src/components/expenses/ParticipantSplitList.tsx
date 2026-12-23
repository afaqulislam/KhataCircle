import { CheckCircle2, AlertCircle } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Group, SplitMethod } from '../../types';
import { MemberAvatar } from '../ui/MemberAvatar';
import { SegmentedTabs } from '../ui/SegmentedTabs';
import { Tooltip } from '../ui/Tooltip';

interface ParticipantSplitListProps {
  group: Group;
  currentUserId?: string;
  splitMethod: SplitMethod;
  selectedParticipants: string[];
  equalSplitsPreview: Record<string, number> | null;
  customSplitInputs: Record<string, string>;
  totalMinor: number | null;
  customValidation: { sumMinor: number; diffMinor: number };
  onSplitMethodChange: (method: SplitMethod) => void;
  onToggleParticipant: (uid: string) => void;
  onCustomSplitChange: (uid: string, value: string) => void;
}

const SPLIT_METHOD_OPTIONS = [
  { id: 'equal', label: 'Equal Split' },
  { id: 'custom', label: 'Custom Split' },
] as const;

export function ParticipantSplitList({
  group,
  currentUserId,
  splitMethod,
  selectedParticipants,
  equalSplitsPreview,
  customSplitInputs,
  totalMinor,
  customValidation,
  onSplitMethodChange,
  onToggleParticipant,
  onCustomSplitChange,
}: ParticipantSplitListProps) {
  return (
    <div className="pt-6 border-t border-hairline space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-medium text-ink">Split Method</h3>
            <Tooltip
              tone="dark"
              content="Equal splits divide in integer minor units (paisa or cents). Any remainder is distributed deterministically across participants so splits always sum to the exact total."
            />
          </div>
          <p className="text-[12px] text-faint mt-1">
            Choose participants and split equally or by exact custom amounts
          </p>
        </div>

        <SegmentedTabs
          ariaLabel="Split method"
          options={SPLIT_METHOD_OPTIONS}
          value={splitMethod}
          onChange={onSplitMethodChange}
          size="md"
          className="self-start"
        />
      </div>

      <div className="border border-hairline rounded-[16px] divide-y divide-hairline overflow-hidden bg-surface-alt">
        {group.memberIds.map((uid) => {
          const m = group.members[uid];
          const memberLabel = m?.name || 'Member';
          const checked = selectedParticipants.includes(uid);
          const equalShare = equalSplitsPreview?.[uid] ?? 0;

          return (
            <div key={uid} className="px-4 py-3 flex items-center justify-between gap-4">
              <label className="flex items-center gap-3 cursor-pointer min-w-0 min-h-10">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleParticipant(uid)}
                  className="w-4 h-4 accent-[#BFF010] border-hairline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime cursor-pointer"
                />
                <MemberAvatar uid={uid} name={memberLabel} size="sm" />
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink truncate">
                    {memberLabel} {uid === currentUserId ? '(You)' : ''}
                  </p>
                  <p className="text-[12px] text-faint truncate">{m?.email}</p>
                </div>
              </label>

              {splitMethod === 'equal' ? (
                <span className="text-[14px] tabular-nums font-semibold text-ink shrink-0">
                  {checked && equalSplitsPreview
                    ? formatMinorCurrency(equalShare, group.currency)
                    : '—'}
                </span>
              ) : (
                <div className="w-32 sm:w-36 shrink-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={!checked}
                    aria-label={`Custom split amount for ${memberLabel}`}
                    value={checked ? customSplitInputs[uid] ?? '' : ''}
                    onChange={(e) => onCustomSplitChange(uid, e.target.value)}
                    placeholder="0.00"
                    className="kc-input px-3 py-2 text-right tabular-nums"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {splitMethod === 'custom' && totalMinor && totalMinor > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] px-1">
          <span className="text-muted">
            Allocated:{' '}
            <span className="tabular-nums font-semibold text-ink">
              {formatMinorCurrency(customValidation.sumMinor, group.currency)}
            </span>{' '}
            of{' '}
            <span className="tabular-nums font-semibold text-ink">
              {formatMinorCurrency(totalMinor, group.currency)}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 tabular-nums font-medium ${
              customValidation.diffMinor === 0 ? 'text-lime' : 'text-ink'
            }`}
          >
            {customValidation.diffMinor === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Exact Match</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Remaining: {formatMinorCurrency(customValidation.diffMinor, group.currency)}
                </span>
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
