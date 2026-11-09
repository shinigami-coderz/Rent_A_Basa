import { Navbar, Footer } from '@/components/layout';

/**
 * Agreement Loading Screen (Skeleton)
 * Automatically rendered by Next.js App Router during navigation and initial hydration.
 */
export default function AgreementLoading() {
  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      <Navbar authAction="signIn" />

      <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-8 pb-28 flex-1">
        {/* Header Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex gap-2 mb-2">
              <div className="w-40 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
              <div className="w-56 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
            </div>
            <div className="h-10 sm:h-12 w-80 max-w-full rounded-2xl bg-[#efeadd] animate-shimmer mb-2" />
            <div className="h-4 w-96 max-w-full rounded-full bg-[#efeadd] animate-shimmer" />
          </div>
          <div className="flex gap-3">
            <div className="w-28 h-10 rounded-full bg-[#efeadd] animate-shimmer" />
            <div className="w-28 h-10 rounded-full bg-[#efeadd] animate-shimmer" />
          </div>
        </div>

        {/* 2-Column Layout Skeleton: Cards on Left, Sticky Summary on Right */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Column: 6 Term Cards */}
          <div className="flex-1 w-full min-w-0 flex flex-col gap-7">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white border border-[#e8e3d6] rounded-[32px] p-6 sm:p-10 shadow-xs"
              >
                <div className="flex items-center gap-4 mb-7">
                  <div className="w-10 h-10 rounded-full bg-[#efeadd] animate-shimmer shrink-0" />
                  <div>
                    <div className="h-6 w-36 rounded-lg bg-[#efeadd] animate-shimmer mb-1" />
                    <div className="h-4 w-52 rounded-full bg-[#efeadd] animate-shimmer" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="h-12 rounded-[14px] bg-[#f6f3ec] border border-[#e1dbc9] animate-shimmer" />
                  <div className="h-12 rounded-[14px] bg-[#f6f3ec] border border-[#e1dbc9] animate-shimmer" />
                  <div className="h-12 rounded-[14px] bg-[#f6f3ec] border border-[#e1dbc9] animate-shimmer" />
                  <div className="h-12 rounded-[14px] bg-[#f6f3ec] border border-[#e1dbc9] animate-shimmer" />
                </div>
              </div>
            ))}
          </div>

          {/* Right Column: Sticky Summary & Finalize Cards Skeleton */}
          <aside className="w-full lg:w-[340px] shrink-0 sticky top-24 flex flex-col gap-5">
            {/* Dark Summary Skeleton */}
            <div className="bg-[#14231f] rounded-[32px] p-8 shadow-sm">
              <div className="flex justify-between items-center mb-5">
                <div className="h-6 w-28 rounded-lg bg-[#2a3f38] animate-shimmer" />
                <div className="h-6 w-16 rounded-full bg-[#2a3f38] animate-shimmer" />
              </div>
              <div className="space-y-4 pt-3 border-t border-[#2a3f38]">
                <div className="flex justify-between">
                  <div className="h-4 w-24 rounded bg-[#2a3f38] animate-shimmer" />
                  <div className="h-4 w-20 rounded bg-[#2a3f38] animate-shimmer" />
                </div>
                <div className="flex justify-between">
                  <div className="h-4 w-20 rounded bg-[#2a3f38] animate-shimmer" />
                  <div className="h-4 w-20 rounded bg-[#2a3f38] animate-shimmer" />
                </div>
                <div className="flex justify-between">
                  <div className="h-4 w-16 rounded bg-[#2a3f38] animate-shimmer" />
                  <div className="h-4 w-20 rounded bg-[#2a3f38] animate-shimmer" />
                </div>
                <div className="flex justify-between">
                  <div className="h-4 w-24 rounded bg-[#2a3f38] animate-shimmer" />
                  <div className="h-4 w-28 rounded bg-[#2a3f38] animate-shimmer" />
                </div>
              </div>
            </div>

            {/* White Finalize Skeleton */}
            <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 shadow-sm">
              <div className="h-6 w-36 rounded-lg bg-[#efeadd] animate-shimmer mb-4" />
              <div className="h-4 w-full rounded bg-[#efeadd] animate-shimmer mb-6" />
              <div className="h-14 rounded-full bg-[#efeadd] animate-shimmer mb-4" />
              <div className="h-4 w-24 mx-auto rounded bg-[#efeadd] animate-shimmer" />
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
