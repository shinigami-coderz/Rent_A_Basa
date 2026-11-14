import React from "react";

export default function ProfileLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec]">
      <div className="max-w-[1240px] mx-auto w-full px-6 sm:px-10 pt-10 pb-20 flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Sidebar Skeleton */}
        <div className="w-full lg:w-[340px] shrink-0 bg-white border border-[#e8e3d6] rounded-[32px] p-8 space-y-6">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-24 h-24 rounded-full bg-[#efeadd] animate-pulse" />
            <div className="h-6 w-36 bg-[#efeadd] rounded animate-pulse" />
            <div className="h-5 w-24 bg-[#efeadd] rounded-full animate-pulse" />
          </div>
          <div className="space-y-4 pt-4 border-t border-[#efeadd]">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-16 bg-[#efeadd] rounded animate-pulse" />
                <div className="h-4 w-44 bg-[#efeadd] rounded animate-pulse" />
              </div>
            ))}
          </div>
          <div className="h-12 w-full bg-[#efeadd] rounded-full animate-pulse pt-2" />
        </div>

        {/* Right Main Content Skeleton */}
        <div className="flex-1 w-full space-y-7">
          {/* 3 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 space-y-3"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#efeadd] animate-pulse" />
                <div className="h-3 w-24 bg-[#efeadd] rounded animate-pulse" />
                <div className="h-7 w-20 bg-[#efeadd] rounded animate-pulse" />
                <div className="h-3 w-28 bg-[#efeadd] rounded animate-pulse" />
              </div>
            ))}
          </div>

          {/* Payment Card Skeleton */}
          <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 space-y-6">
            <div className="h-7 w-40 bg-[#efeadd] rounded animate-pulse" />
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="h-12 bg-[#efeadd] rounded-xl animate-pulse" />
              ))}
            </div>
            <div className="space-y-4 pt-4 border-t border-[#efeadd]">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 bg-[#efeadd]/60 rounded-xl animate-pulse" />
              ))}
            </div>
          </div>

          {/* Current Tenancy Skeleton */}
          <div className="bg-[#14231f] rounded-[32px] p-8 h-40 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
