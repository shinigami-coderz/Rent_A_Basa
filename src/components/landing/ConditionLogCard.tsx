import React from "react";
import { ShieldCheck, CheckCircle2, Clock } from "lucide-react";

export function ConditionLogCard() {
  return (
    <div className="w-full max-w-[520px] bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-8 shadow-[0_24px_60px_rgba(20,35,31,0.07)] transition-transform hover:-translate-y-1 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-serif text-xl font-semibold text-[#14231f]">
          Move-in condition log
        </h3>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b5a49] bg-[#dcebe4] px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          Confirmed by both
        </span>
      </div>

      {/* Room condition items */}
      <div className="flex flex-col gap-3.5">
        {/* Living room */}
        <div className="flex items-center gap-4 p-3.5 sm:p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd]/60 hover:bg-[#efeadd]/40 transition-colors">
          <div className="w-12 h-12 rounded-[10px] bg-[#c9d9d1] flex items-center justify-center shrink-0 text-[#0b5a49] font-medium text-xs">
            📸 4
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[15px] text-[#14231f] truncate">
              Living room
            </div>
            <div className="text-xs sm:text-[13px] text-[#52625c] truncate">
              Photos + note · Wall paint: good
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5a49] shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Signed
          </div>
        </div>

        {/* Kitchen */}
        <div className="flex items-center gap-4 p-3.5 sm:p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd]/60 hover:bg-[#efeadd]/40 transition-colors">
          <div className="w-12 h-12 rounded-[10px] bg-[#e8d9b8] flex items-center justify-center shrink-0 text-[#7a4e00] font-medium text-xs">
            📸 3
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[15px] text-[#14231f] truncate">
              Kitchen
            </div>
            <div className="text-xs sm:text-[13px] text-[#52625c] truncate">
              Photos + note · Sink tap: minor drip
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5a49] shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Signed
          </div>
        </div>

        {/* Bathroom */}
        <div className="flex items-center gap-4 p-3.5 sm:p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd]/60 hover:bg-[#efeadd]/40 transition-colors">
          <div className="w-12 h-12 rounded-[10px] bg-[#d6d0e0] flex items-center justify-center shrink-0 text-[#52625c] font-medium text-xs">
            📸 2
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[15px] text-[#14231f] truncate">
              Bathroom
            </div>
            <div className="text-xs sm:text-[13px] text-[#52625c] truncate">
              Photos + note · Awaiting tenant
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a5a00] shrink-0 bg-[#f1e4c8] px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3" />
            Pending
          </div>
        </div>
      </div>

      {/* Blockchain fingerprint footer */}
      <div className="mt-5 pt-4 border-t border-dashed border-[#e8e3d6] flex items-center justify-between text-xs font-mono text-[#52625c]">
        <span className="truncate">
          Record fingerprint · <span className="text-[#0e6b57] font-semibold">0x9f3a…c71e</span>
        </span>
        <span className="shrink-0 text-[11px] font-sans font-medium text-[#0b5a49] bg-[#dcebe4] px-2 py-0.5 rounded-md ml-2">
          anchored on-chain
        </span>
      </div>
    </div>
  );
}
