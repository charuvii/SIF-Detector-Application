import clsx from 'clsx';

export default function Skeleton({ className }: { className?: string }) {
  return (
    <div className={clsx('animate-pulse bg-[#1e2a42]/60 rounded', className)} />
  );
}

export function KpiSkeleton() {
  return (
    <div className="soc-card p-5 space-y-3">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-3 w-32" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
