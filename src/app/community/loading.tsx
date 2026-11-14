import React from "react";

export default function CommunityLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec]">
      {/* Header Skeleton */}
      <div className="max-w-[1240px] mx-auto w-full px-6 sm:px-10 pt-10 pb-6 border-b border-[#e8e3d6]/60 mb-8 flex justify-between items-end">
        <div>
          <div className="h-10 w-48 bg-[#efeadd] rounded-xl animate-pulse mb-3" />
          <div className="h-5 w-64 bg-[#efeadd] rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-36 bg-[#efeadd] rounded-full animate-pulse" />
      </div>

      {/* 3-Column Skeleton */}
      <div className="max-w-[1240px] mx-auto w-full px-6 sm:px-10 flex flex-col lg:flex-row gap-7">
        {/* Left Sidebar */}
        <div className="w-full lg:w-[230px] shrink-0 space-y-2">
          <div className="h-4 w-20 bg-[#efeadd] rounded mb-3" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 w-full bg-[#efeadd] rounded-2xl animate-pulse" />
          ))}
          <div className="h-32 w-full bg-[#dcebe4]/60 rounded-3xl animate-pulse mt-6" />
        </div>

        {/* Center Chat View */}
        <div className="flex-1 min-w-0 bg-white border border-[#e8e3d6] rounded-[32px] h-[740px] p-6 flex flex-col justify-between">
          <div className="h-14 w-full border-b border-[#efeadd] pb-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#efeadd] animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-4 w-28 bg-[#efeadd] rounded" />
              <div className="h-3 w-40 bg-[#efeadd] rounded" />
            </div>
          </div>

          <div className="space-y-4 my-auto">
            <div className="h-16 w-3/4 bg-[#efeadd]/60 rounded-2xl animate-pulse" />
            <div className="h-16 w-3/4 bg-[#fff8e8] border border-[#f1e4c8] rounded-2xl animate-pulse" />
            <div className="h-14 w-2/3 ml-auto bg-[#0e6b57]/20 rounded-2xl animate-pulse" />
          </div>

          <div className="h-12 w-full bg-[#efeadd] rounded-full animate-pulse" />
        </div>

        {/* Right Sidebar */}
        <div className="w-full lg:w-[330px] shrink-0 space-y-4">
          <div className="h-6 w-32 bg-[#efeadd] rounded mb-2" />
          <div className="h-36 w-full bg-[#fff8e8] rounded-3xl animate-pulse border border-[#f1e4c8]" />
          <div className="h-36 w-full bg-white rounded-3xl animate-pulse border border-[#e8e3d6]" />
          <div className="h-64 w-full bg-[#14231f] rounded-3xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}
