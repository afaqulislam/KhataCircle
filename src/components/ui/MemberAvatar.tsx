const AVATAR_TONES = [
  'bg-lime-tint text-lime border-hairline-hot',
  'bg-card-raised text-ink border-hairline-strong',
  'bg-lime text-black border-lime',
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
      ? 'w-6 h-6 text-[10px]'
      : size === 'sm'
        ? 'w-8 h-8 text-[12px]'
        : size === 'lg'
          ? 'w-12 h-12 text-[14px]'
          : 'w-9 h-9 text-[12px]';

  return (
    <span
      title={name}
      className={`inline-flex items-center justify-center rounded-full border font-semibold shrink-0 select-none ${dims} ${tone}`}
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
      <div className="flex -space-x-2.5">
        {visible.map((m) => (
          <div key={m.uid} className="rounded-full ring-2 ring-card">
            <MemberAvatar uid={m.uid} name={m.name} size="sm" />
          </div>
        ))}
        {overflow > 0 && (
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-card-raised border border-hairline text-[12px] font-semibold text-ink ring-2 ring-card">
            +{overflow}
          </span>
        )}
      </div>
    </div>
  );
}
