export default function RootLoading() {
  return (
    <div className="min-h-dvh bg-[#fafaf9]" aria-busy="true" aria-label="Loading">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3ede3]" />
        <div className="mt-4 h-10 w-3/4 max-w-md animate-pulse rounded-2xl bg-[#f3ede3]" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-[1.4rem] border border-[#e7e1d7] bg-white p-2.5">
              <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-[#f3ede3]" />
              <div className="mt-3 h-5 w-2/3 animate-pulse rounded-full bg-[#f3ede3]" />
              <div className="mt-2 h-3.5 w-1/2 animate-pulse rounded-full bg-[#faf7f0]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
