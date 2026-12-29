export default function StoreLoading() {
  return (
    <div className="min-h-dvh bg-[#fafaf9]" aria-busy="true" aria-label="Loading store">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="h-14 border-b border-[#e7e1d7] bg-[#fafaf9]/90" />
      <div className="h-36 w-full animate-pulse bg-[#f3ede3] sm:h-52 lg:h-64" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-3 pb-4 pt-3 sm:gap-4">
          <div className="-mt-10 size-16 shrink-0 animate-pulse rounded-full border-[3px] border-white bg-[#e7e1d7] sm:-mt-12 sm:size-20" />
          <div className="flex-1 space-y-2">
            <div className="h-6 w-48 animate-pulse rounded-full bg-[#f3ede3]" />
            <div className="h-3.5 w-64 max-w-full animate-pulse rounded-full bg-[#faf7f0]" />
          </div>
        </div>
        <div className="mt-4 flex gap-2 border-b border-[#e7e1d7] pb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-[#f3ede3]" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3.5 py-6 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-[#e7e1d7] bg-white p-2 sm:rounded-[1.4rem] sm:p-3">
              <div className="aspect-[4/5] w-full animate-pulse rounded-xl bg-[#f3ede3] sm:rounded-2xl" />
              <div className="mt-3 h-4 w-3/4 animate-pulse rounded-full bg-[#f3ede3]" />
              <div className="mt-2 h-3 w-full animate-pulse rounded-full bg-[#faf7f0]" />
              <div className="mt-4 flex items-center justify-between">
                <div className="h-5 w-14 animate-pulse rounded-full bg-[#f3ede3]" />
                <div className="h-8 w-16 animate-pulse rounded-full bg-[#e7e1d7]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
