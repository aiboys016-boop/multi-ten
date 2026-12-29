export default function BazaarLoading() {
  return (
    <div className="min-h-dvh bg-[#fafaf9]" aria-busy="true" aria-label="Loading bazaar">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="border-b border-[#e7e1d7] bg-[#faf7f0]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="h-3.5 w-24 animate-pulse rounded-full bg-[#e7e1d7]" />
          <div className="mt-4 h-12 w-4/5 max-w-xl animate-pulse rounded-2xl bg-[#e7e1d7]/80" />
          <div className="mt-3 h-4 w-2/3 max-w-md animate-pulse rounded-full bg-[#e7e1d7]/60" />
          <div className="mt-6 flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-7 w-24 animate-pulse rounded-full bg-white" />
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-[1.4rem] border border-[#e7e1d7] bg-white p-2.5">
            <div className="aspect-[3/4] w-full animate-pulse rounded-2xl bg-[#f3ede3]" />
            <div className="mt-3 h-3 w-1/2 animate-pulse rounded-full bg-[#f3ede3]" />
            <div className="mt-2 h-4 w-4/5 animate-pulse rounded-full bg-[#faf7f0]" />
          </div>
        ))}
      </div>
    </div>
  );
}
