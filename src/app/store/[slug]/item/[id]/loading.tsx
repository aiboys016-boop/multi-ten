export default function ItemDetailLoading() {
  return (
    <div className="min-h-dvh bg-[#fafaf9]" aria-busy="true" aria-label="Loading item">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e7e1d7]/60">
        <div className="dd-progress-bar h-full w-1/3 bg-[#b49b67]" />
      </div>
      <div className="h-14 border-b border-[#e7e1d7] bg-[#fafaf9]/90" />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-4 h-3.5 w-32 animate-pulse rounded-full bg-[#f3ede3]" />
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="mx-auto aspect-[3/4] w-full max-w-[380px] animate-pulse rounded-[1.4rem] bg-[#f3ede3] sm:mx-0" />
          </div>
          <div className="space-y-4 lg:col-span-7">
            <div className="h-8 w-4/5 animate-pulse rounded-2xl bg-[#f3ede3]" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-[#e7e1d7]" />
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full animate-pulse rounded-full bg-[#f3ede3]" />
              <div className="h-4 w-5/6 animate-pulse rounded-full bg-[#faf7f0]" />
            </div>
            <div className="flex gap-3 pt-4">
              <div className="h-12 w-28 animate-pulse rounded-full bg-[#f3ede3]" />
              <div className="h-12 flex-1 animate-pulse rounded-full bg-[#e7e1d7]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
