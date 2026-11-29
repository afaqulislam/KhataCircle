const AVATAR_TONES = [
  'bg-woday-dark text-woday-on-dark border-woday-dark',
  'bg-woday-light text-woday-ink border-woday-muted-light',
  'bg-woday-surface text-woday-ink border-woday-ink',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % AVATAR_TONES.length;
}

export function MemberAvatar({
  name,
  uid,
  size = 'md',
}: {
  name: string;
  uid?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const tone = AVATAR_TONES[getToneIndex(uid || name)];
  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[12px] leading-[1.5]'
      : size === 'sm'
        ? 'w-8 h-8 text-[12px] leading-[1.5]'
        : size === 'lg'
          ? 'w-12 h-12 text-[14px] leading-[1.5]'
          : 'w-8 h-8 text-[12px] leading-[1.5]';

  return (
    <span
      title={name}
      className={`inline-flex items-center justify-center rounded-[120px] border font-semibold shrink-0 select-none ${dims} ${tone}`}
    >
      {getInitials(name)}
    </span>
  );
}

export function MemberAvatarStack({
  members,
  maxVisible = 4,
}: {
  members: { uid: string; name: string }[];
  maxVisible?: number;
}) {
  const visible = members.slice(0, maxVisible);
  const overflow = members.length - visible.length;

  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {visible.map((m) => (
          <div key={m.uid} className="rounded-[120px] ring-2 ring-woday-surface">
            <MemberAvatar uid={m.uid} name={m.name} size="sm" />
          </div>
        ))}
        {overflow > 0 && (
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-[120px] bg-woday-light border border-woday-muted-light text-[12px] leading-[1.5] font-semibold text-woday-ink ring-2 ring-woday-surface">
            +{overflow}
          </span>
        )}
      </div>
    </div>
  );
}
