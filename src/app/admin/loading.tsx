export default function AdminLoading() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading admin">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="h-9 w-48 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card p-5">
            <div className="h-3.5 w-24 animate-pulse rounded-full bg-muted" />
            <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-muted/80" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5">
          <div className="h-5 w-40 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="divide-y p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-3">
              <div className="h-4 w-44 animate-pulse rounded-full bg-muted" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
