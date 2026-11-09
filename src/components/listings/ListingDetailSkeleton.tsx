import React from 'react';

/**
 * ListingDetailSkeleton Component
 * Pixel-accurate skeleton matching every visual element of the Property View page.
 * Uses the Rent_A_Basa brand palette shimmer (.animate-shimmer with #efeadd).
 */
export function ListingDetailSkeleton() {
  return (
    <div className="w-full">
      {/* 1. Header Skeleton */}
      <section className="mb-6">
        {/* Top Breadcrumbs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="w-44 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
          <div className="w-40 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
        </div>

        {/* Title & Badges Bar */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex-1">
            {/* Badges Row */}
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-16 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
              <div className="w-36 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
              <div className="w-14 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
            </div>

            {/* Title */}
            <div className="w-4/5 max-w-xl h-9 sm:h-11 rounded-2xl bg-[#efeadd] animate-shimmer mb-3" />

            {/* Location & Availability Subtitle */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-60 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
              <div className="w-44 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
            </div>
          </div>

          {/* Right Trust Pill */}
          <div className="hidden lg:block w-52 h-9 rounded-2xl bg-[#efeadd] animate-shimmer shrink-0" />
        </div>
      </section>

      {/* 2. Gallery Showcase Skeleton */}
      <section className="mb-8">
        <div className="relative w-full h-[320px] sm:h-[420px] md:h-[480px] rounded-[28px] bg-[#efeadd] animate-shimmer border border-[#e8e3d6]">
          {/* Top-Right Heart Skeleton */}
          <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/70" />
          {/* Bottom-Right Photo Counter Badge */}
          <div className="absolute bottom-4 right-4 w-24 h-7 rounded-full bg-black/25" />
        </div>

        {/* Thumbnail Selector Strip Skeleton */}
        <div className="flex items-center gap-3 mt-3 overflow-hidden">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="w-20 h-16 sm:w-24 sm:h-18 rounded-2xl bg-[#efeadd] animate-shimmer shrink-0"
            />
          ))}
        </div>
      </section>

      {/* 3. 2-Column Content Grid: Left Details + Right Sticky Sidebar */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Column */}
        <div className="flex-1 w-full min-w-0">
          {/* Specifications Card Skeleton */}
          <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
            <div className="w-52 h-7 rounded-xl bg-[#efeadd] animate-shimmer mb-5" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] flex flex-col justify-between h-28"
                >
                  <div className="w-20 h-4 rounded-full bg-[#efeadd] animate-shimmer mb-2" />
                  <div>
                    <div className="w-28 h-6 rounded-lg bg-[#efeadd] animate-shimmer mb-1.5" />
                    <div className="w-20 h-3 rounded-full bg-[#efeadd] animate-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* About this Home Card Skeleton */}
          <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
            <div className="w-44 h-7 rounded-xl bg-[#efeadd] animate-shimmer mb-4" />
            <div className="w-full h-4 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
            <div className="w-11/12 h-4 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
            <div className="w-3/4 h-4 rounded-full bg-[#efeadd] animate-shimmer mb-6" />

            {/* Highlights Tag Row */}
            <div className="pt-4 border-t border-[#efeadd]">
              <div className="w-36 h-3.5 rounded-full bg-[#efeadd] animate-shimmer mb-3" />
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="w-20 h-7 rounded-full bg-[#efeadd] animate-shimmer"
                  />
                ))}
              </div>
            </div>

            {/* Suitability Callout */}
            <div className="mt-5 p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] h-14" />
          </div>

          {/* Amenities & Facilities Card Skeleton */}
          <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
            <div className="w-48 h-7 rounded-xl bg-[#efeadd] animate-shimmer mb-1.5" />
            <div className="w-72 h-4 rounded-full bg-[#efeadd] animate-shimmer mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-[#efeadd] bg-[#f6f3ec] flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#efeadd] animate-shimmer shrink-0" />
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-2">
                      <div className="w-28 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
                      <div className="w-16 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
                    </div>
                    <div className="w-44 h-3 rounded-full bg-[#efeadd] animate-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rental & Deposit Terms Skeleton */}
          <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
            <div className="w-52 h-7 rounded-xl bg-[#efeadd] animate-shimmer mb-2" />
            <div className="w-80 h-4 rounded-full bg-[#efeadd] animate-shimmer mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] flex flex-col justify-between h-32"
                >
                  <div>
                    <div className="w-24 h-3.5 rounded-full bg-[#efeadd] animate-shimmer mb-2" />
                    <div className="w-32 h-7 rounded-lg bg-[#efeadd] animate-shimmer mb-2" />
                  </div>
                  <div className="w-4/5 h-3 rounded-full bg-[#efeadd] animate-shimmer" />
                </div>
              ))}
            </div>

            {/* Compliance Callout */}
            <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] h-20" />
          </div>
        </div>

        {/* Right Sticky Sidebar Skeleton */}
        <aside className="w-full lg:w-[380px] shrink-0">
          <div className="sticky top-24 bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-sm">
            {/* Price Header */}
            <div className="pb-5 border-b border-[#efeadd]">
              <div className="flex items-baseline justify-between gap-2">
                <div className="w-36 h-9 rounded-xl bg-[#efeadd] animate-shimmer" />
                <div className="w-18 h-6 rounded-full bg-[#efeadd] animate-shimmer" />
              </div>
              <div className="mt-3 flex justify-between">
                <div className="w-24 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
                <div className="w-28 h-4 rounded-full bg-[#efeadd] animate-shimmer" />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="py-5 flex flex-col gap-3 border-b border-[#efeadd]">
              <div className="w-full h-12 rounded-full bg-[#efeadd] animate-shimmer" />
              <div className="w-full h-11 rounded-full bg-[#efeadd] animate-shimmer" />
            </div>

            {/* Landlord Profile Strip */}
            <div className="py-5 border-b border-[#efeadd]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#efeadd] animate-shimmer shrink-0" />
                <div>
                  <div className="w-32 h-4.5 rounded-lg bg-[#efeadd] animate-shimmer mb-1.5" />
                  <div className="w-24 h-3.5 rounded-full bg-[#efeadd] animate-shimmer" />
                </div>
              </div>
              <div className="mt-3.5 flex items-center gap-4">
                <div className="w-24 h-3.5 rounded-full bg-[#efeadd] animate-shimmer" />
                <div className="w-24 h-3.5 rounded-full bg-[#efeadd] animate-shimmer" />
              </div>
            </div>

            {/* Trust Points */}
            <div className="pt-5 flex flex-col gap-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#efeadd] animate-shimmer shrink-0" />
                  <div className="w-56 h-3.5 rounded-full bg-[#efeadd] animate-shimmer" />
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ListingDetailSkeleton;
