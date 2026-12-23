import type { CurrencyCode, UserProfile } from '../../types';
import { MemberAvatar } from '../ui/MemberAvatar';

interface GroupPreviewAsideProps {
  name: string;
  description: string;
  currency: CurrencyCode;
  memberCount: number;
  owner: UserProfile | null;
}

export function GroupPreviewAside({
  name,
  description,
  currency,
  memberCount,
  owner,
}: GroupPreviewAsideProps) {
  return (
    <aside className="lg:col-span-4 kc-card glow-bottom-left p-6 sm:p-8 space-y-5 overflow-hidden">
      <div className="relative z-10">
        <p className="text-[12px] leading-[1.5] font-medium text-faint">Preview</p>
        <h2 className="mt-1 text-[24px] leading-[1.2] font-medium text-ink truncate">
          {name.trim() || 'Untitled Group'}
        </h2>
        <p className="mt-2 text-[13px] leading-[1.55] text-muted line-clamp-2">
          {description.trim() || 'Shared group expense ledger'}
        </p>
      </div>

      <div className="relative z-10 rounded-[16px] bg-surface-alt/95 border border-hairline p-5 space-y-3 text-[13px] leading-[1.5]">
        <div className="flex justify-between">
          <span className="text-faint">Ledger Currency</span>
          <span className="font-semibold text-lime">{currency}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-faint">Initial Members</span>
          <span className="font-semibold text-ink tabular-nums">{memberCount}</span>
        </div>
      </div>

      {owner && (
        <div className="relative z-10 pt-4 border-t border-hairline">
          <p className="text-[12px] leading-[1.5] font-medium text-faint mb-3">Group Owner</p>
          <div className="flex items-center gap-3">
            <MemberAvatar uid={owner.uid} name={owner.name} size="sm" />
            <div className="min-w-0">
              <p className="text-[14px] leading-[1.4] font-medium text-ink truncate">
                {owner.name}
              </p>
              <p className="text-[12px] leading-[1.4] text-faint truncate">{owner.email}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
