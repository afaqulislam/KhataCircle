export function SkeletonLine({ className = 'h-4 w-32' }: { className?: string }) {
  return <div className={`bg-card-raised rounded-[12px] animate-pulse ${className}`} />;
}

export function SkeletonCardList({
  count = 3,
  label = 'Loading records',
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="kc-card divide-y divide-hairline overflow-hidden"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-[14px] bg-card-raised shrink-0" />
            <div className="space-y-2 flex-1 max-w-sm">
              <div className="h-4 w-44 bg-card-raised rounded-[10px]" />
              <div className="h-3 w-64 max-w-full bg-card-raised rounded-[10px]" />
            </div>
          </div>
          <div className="h-4 w-24 bg-card-raised rounded-[10px] shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonFormPanel({ label = 'Loading form' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="kc-card p-6 sm:p-10 animate-pulse space-y-6"
    >
      <div className="space-y-2 pb-6 border-b border-hairline">
        <div className="h-5 w-44 bg-card-raised rounded-[10px]" />
        <div className="h-3 w-72 max-w-full bg-card-raised rounded-[10px]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-11 bg-card-raised rounded-[16px]" />
        <div className="h-11 bg-card-raised rounded-[16px]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="h-11 bg-card-raised rounded-[16px]" />
        <div className="h-11 bg-card-raised rounded-[16px]" />
        <div className="h-11 bg-card-raised rounded-[16px]" />
        <div className="h-11 bg-card-raised rounded-[16px]" />
      </div>
      <div className="h-32 bg-card-raised rounded-[20px]" />
    </div>
  );
}
