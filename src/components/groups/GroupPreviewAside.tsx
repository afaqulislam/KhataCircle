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
    <aside className="lg:col-span-4 woday-dark-block p-6 sm:p-8 space-y-5">
      <div>
        <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-light">Preview</p>
        <h2 className="mt-1 text-[26px] leading-[1.2] font-normal text-woday-on-dark font-display truncate">
          {name.trim() || 'Untitled Group'}
        </h2>
        <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-light line-clamp-2">
          {description.trim() || 'Shared group expense ledger'}
        </p>
      </div>

      <div className="woday-card p-5 space-y-3 text-[12px] leading-[1.5] text-woday-ink">
        <div className="flex justify-between">
          <span className="text-woday-muted-dark">Ledger Currency</span>
          <span className="font-bold text-woday-ink">{currency}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-woday-muted-dark">Initial Members</span>
          <span className="font-bold text-woday-ink tabular-nums">{memberCount}</span>
        </div>
      </div>

      {owner && (
        <div className="pt-4 border-t border-woday-muted-dark/40">
          <p className="text-[12px] leading-[1.5] font-semibold text-woday-muted-light mb-3">
            Group Owner
          </p>
          <div className="flex items-center gap-3">
            <MemberAvatar uid={owner.uid} name={owner.name} size="sm" />
            <div className="min-w-0">
              <p className="text-[14px] leading-[1.5] font-semibold text-woday-on-dark truncate">
                {owner.name}
              </p>
              <p className="text-[12px] leading-[1.5] text-woday-muted-light truncate">
                {owner.email}
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
