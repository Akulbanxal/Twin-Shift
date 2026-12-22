export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-warmborder/45 ${className}`}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-surface border border-warmborder p-5 space-y-3" aria-busy="true">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
