import React from "react";
import Link from "next/link";
import { Sparkles, HelpCircle, Check } from "lucide-react";

export function AiContractsSection() {
  return (
    <section id="ai" className="py-16 sm:py-24 bg-[#f6f3ec]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Heading & Description */}
          <div className="flex-1 max-w-xl text-left">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#0b5a49] mb-4">
              <Sparkles className="w-4 h-4 text-[#0b5a49]" />
              AI contracts
            </div>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.15] text-[#14231f] tracking-tight mb-5">
              Contracts you can actually read.
            </h2>
            <p className="text-lg text-[#3b4a45] leading-relaxed mb-6">
              Upload an agreement in Bangla or English. AI extracts the terms
              into an audited template and explains everything in plain words
              before anyone signs.
            </p>
            <div className="p-4 rounded-2xl bg-[#efeadd]/60 border border-[#e1dbc9] text-xs sm:text-sm text-[#52625c] leading-normal">
              <strong className="text-[#14231f]">Verified Template Security:</strong>{" "}
              AI never writes arbitrary code or legal loopholes. It validates against
              pre-approved clauses and requires dual human sign-off.
            </div>
          </div>

          {/* Right Column: Interactive Contract Preview Card */}
          <div className="flex-1 w-full max-w-lg">
            <div className="bg-white rounded-[32px] p-6 sm:p-9 shadow-[0_24px_60px_rgba(20,35,31,0.07)] border border-[#e8e3d6] flex flex-col gap-5">
              {/* Card Header */}
              <div className="flex items-center justify-between">
                <div className="font-serif font-semibold text-lg sm:text-xl text-[#14231f]">
                  Rental agreement
                </div>
                <span className="text-xs font-semibold text-[#0b5a49] bg-[#dcebe4] px-3 py-1 rounded-full">
                  Draft
                </span>
              </div>

              {/* Document Skeleton Lines */}
              <div className="space-y-2.5">
                <div className="h-2.5 w-full bg-[#e8e3d6] rounded-md" />
                <div className="h-2.5 w-[85%] bg-[#e8e3d6] rounded-md" />
                <div className="h-2.5 w-[92%] bg-[#e8e3d6] rounded-md" />
              </div>

              {/* In Plain Words AI Summary Box */}
              <div className="bg-[#dcebe4] rounded-2xl p-5 border border-[#c9d9d1]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold tracking-wider uppercase text-[#0b5a49]">
                    In plain words
                  </span>
                  <span className="text-[11px] font-medium text-[#0b5a49] bg-white/70 px-2 py-0.5 rounded-full">
                    AI Summary
                  </span>
                </div>
                <p className="text-sm text-[#14231f] font-medium leading-relaxed mb-2">
                  • 12-month fixed tenancy at <strong>৳ 28,000 / month</strong>
                </p>
                <p className="text-sm text-[#14231f] font-medium leading-relaxed mb-2">
                  • Rent increment: <strong>Never during term</strong>
                </p>
                <p className="text-sm text-[#14231f] font-medium leading-relaxed">
                  • Deposit: <strong>৳ 56,000 (2 months)</strong> refundable upon verified move-out inspection
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <Link
                  href="/agreement"
                  className="flex-1 text-center bg-[#0e6b57] hover:bg-[#0b5a49] text-white rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] shadow-sm transition-all active:scale-[0.98] inline-flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Sign
                </Link>
                <button
                  type="button"
                  className="flex-1 text-center border border-[#e1dbc9] hover:border-[#0e6b57] hover:text-[#0e6b57] text-[#14231f] rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] transition-all active:scale-[0.98] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  Ask a question
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
