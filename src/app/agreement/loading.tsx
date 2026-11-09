import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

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
            <div className="w-40 h-7 rounded-full bg-[#efeadd] animate-shimmer mb-2" />
            <div className="h-10 sm:h-12 w-80 max-w-full rounded-2xl bg-[#efeadd] animate-shimmer mb-2" />
            <div className="h-4 w-60 rounded-full bg-[#efeadd] animate-shimmer" />
          </div>
          <div className="flex gap-2">
            <div className="w-28 h-10 rounded-full bg-[#efeadd] animate-shimmer" />
            <div className="w-28 h-10 rounded-full bg-[#efeadd] animate-shimmer" />
          </div>
        </div>

        {/* 2-Column Layout Skeleton: Cards on Left, Sticky Summary on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: 6 Term Cards */}
          <div className="lg:col-span-8 space-y-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white border border-[#e8e3d6] rounded-[28px] p-7 shadow-xs"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-8 h-8 rounded-full bg-[#efeadd] animate-shimmer" />
                  <div className="h-6 w-48 rounded-full bg-[#efeadd] animate-shimmer" />
                </div>
                <div className="space-y-4">
                  <div className="h-11 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
                  <div className="h-11 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
                  <div className="h-20 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
                </div>
              </div>
            ))}
          </div>

          {/* Right Column: Sticky Summary Card Skeleton */}
          <div className="lg:col-span-4 sticky top-8">
            <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-7 shadow-xs">
              <div className="h-6 w-36 rounded-full bg-[#efeadd] animate-shimmer mb-4" />
              <div className="space-y-3 pb-6 border-b border-[#efeadd]">
                <div className="h-4 w-full rounded-full bg-[#efeadd] animate-shimmer" />
                <div className="h-4 w-3/4 rounded-full bg-[#efeadd] animate-shimmer" />
                <div className="h-4 w-5/6 rounded-full bg-[#efeadd] animate-shimmer" />
              </div>
              <div className="pt-6 space-y-3">
                <div className="h-8 w-1/2 rounded-full bg-[#efeadd] animate-shimmer" />
                <div className="h-12 w-full rounded-full bg-[#efeadd] animate-shimmer" />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
