import React from "react";
import { Camera, Check, ShieldAlert } from "lucide-react";

export function DepositSettlementSection() {
  return (
    <section className="py-16 sm:py-24 bg-[#f6f3ec]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Visual Comparison Card */}
          <div className="flex-1 w-full max-w-lg">
            <div className="bg-[#f1e4c8] rounded-[32px] p-6 sm:p-9 border border-[#e5d2ac] flex flex-col gap-5 shadow-[0_24px_60px_rgba(20,35,31,0.05)]">
              {/* Photo Comparison Split */}
              <div className="grid grid-cols-2 gap-4">
                {/* Move-in Photo Card */}
                <div>
                  <div className="h-32 sm:h-36 rounded-2xl bg-[#c9d9d1] border border-[#b2c7bc] flex flex-col items-center justify-center p-3 text-center">
                    <Camera className="w-6 h-6 text-[#0b5a49] mb-1 opacity-80" />
                    <span className="text-[11px] font-semibold text-[#0b5a49]">
                      Day 1 Photo
                    </span>
                    <span className="text-[10px] text-[#3b4a45]/80">
                      Original condition
                    </span>
                  </div>
                  <div className="text-[13px] mt-2 text-[#5a4a22] font-semibold flex items-center justify-between">
                    <span>Move-in</span>
                    <span className="text-xs font-normal text-[#5a4a22]/80">Verified</span>
                  </div>
                </div>

                {/* Move-out Photo Card */}
                <div>
                  <div className="h-32 sm:h-36 rounded-2xl bg-[#d9c9a5] border border-[#c5b187] flex flex-col items-center justify-center p-3 text-center">
                    <Camera className="w-6 h-6 text-[#7a4e00] mb-1 opacity-80" />
                    <span className="text-[11px] font-semibold text-[#7a4e00]">
                      Day 365 Photo
                    </span>
                    <span className="text-[10px] text-[#5a4a22]/80">
                      Final inspection
                    </span>
                  </div>
                  <div className="text-[13px] mt-2 text-[#5a4a22] font-semibold flex items-center justify-between">
                    <span>Move-out</span>
                    <span className="text-xs font-normal text-[#5a4a22]/80">Matched</span>
                  </div>
                </div>
              </div>

              {/* Deduction Action Row */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm border border-[#e1dbc9]/60">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-[#14231f] truncate">
                    Master Bedroom: Wall Paint
                  </div>
                  <div className="text-xs text-[#52625c]">
                    Claim: ৳ 0 · Normal wear and tear
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    className="text-xs font-semibold text-white bg-[#0e6b57] hover:bg-[#0b5a49] rounded-full px-4 py-2 transition-all active:scale-[0.98] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-[#14231f] border border-[#e1dbc9] hover:border-[#14231f] rounded-full px-3.5 py-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Dispute
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Heading & Explanation */}
          <div className="flex-1 max-w-xl text-left">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#7a4e00] mb-4">
              <ShieldAlert className="w-4 h-4 text-[#7a4e00]" />
              Deposit settlement
            </div>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.15] text-[#14231f] tracking-tight mb-5">
              Settle it with evidence.
            </h2>
            <p className="text-lg text-[#3b4a45] leading-relaxed mb-6">
              Move-out photos are compared directly with move-in records.
              Both parties review and respond to each proposed deduction, item
              by item, backed by cryptographic timestamps.
            </p>
            <div className="flex items-start gap-3 text-sm text-[#52625c]">
              <div className="w-2 h-2 rounded-full bg-[#e0a030] mt-2 shrink-0" />
              <p>
                Eliminates unfair deposit withholding while ensuring landlords
                have clear evidence for authentic property repairs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
