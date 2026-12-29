export default function AppLoading() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="h-9 w-52 animate-pulse rounded-xl bg-muted" />
        <div className="h-10 w-32 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card p-5">
            <div className="h-3.5 w-24 animate-pulse rounded-full bg-muted" />
            <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-muted/80" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border bg-card p-6">
        <div className="h-5 w-40 animate-pulse rounded-full bg-muted" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 w-full animate-pulse rounded-lg bg-muted/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
