/** Placeholder shown while a dashboard page loads (used by loading.tsx). */
export function PageSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="mb-6 space-y-2.5">
        <div className="h-8 w-56 rounded-lg bg-kay-surface" />
        <div className="h-3.5 w-80 max-w-full rounded bg-kay-surface" />
      </div>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <div className="h-10 flex-1 rounded-xl bg-kay-surface" />
        <div className="h-10 w-full rounded-xl bg-kay-surface sm:w-44" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-kay-border-light px-4 py-4 last:border-0">
            <div className="h-9 w-9 shrink-0 rounded-lg bg-kay-surface" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3.5 rounded bg-kay-surface" style={{ width: `${40 + ((i * 17) % 40)}%` }} />
              <div className="h-3 w-1/4 rounded bg-kay-surface" />
            </div>
            <div className="hidden h-6 w-20 rounded-full bg-kay-surface sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
