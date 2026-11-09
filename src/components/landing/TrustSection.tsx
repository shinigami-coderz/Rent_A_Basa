import React from "react";

export function TrustSection() {
  return (
    <section id="trust" className="py-16 sm:py-24 bg-[#f6f3ec]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 lg:p-16 shadow-[0_24px_60px_rgba(20,35,31,0.04)]">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10 lg:gap-14">
            {/* Left: Headline & Trust Statement */}
            <div className="flex-1 max-w-xl text-left">
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl lg:text-[38px] leading-[1.2] text-[#14231f] tracking-tight mb-5">
                Tamper-evident, without exposing your life.
              </h2>
              <p className="text-base sm:text-[17px] text-[#3b4a45] leading-relaxed">
                Anyone can verify a record hasn’t changed, because its fingerprint
                lives on the blockchain. Your photos and personal details never do.
              </p>
            </div>

            {/* Right: Three Pillars of Privacy & Architecture */}
            <div className="flex-1 w-full flex flex-col gap-5 sm:gap-6">
              {/* On-chain */}
              <div className="flex items-start gap-4">
                <div className="w-2.5 h-2.5 rounded-full bg-[#0e6b57] mt-2 shrink-0" />
                <div className="text-[15px] sm:text-base text-[#14231f] leading-relaxed">
                  <strong className="text-[#0e6b57]">On-chain:</strong> agreement
                  terms hash, status confirmations, rent & deposit receipts,
                  itemized deduction decisions, and final mutual sign-off.
                </div>
              </div>

              {/* Off-chain */}
              <div className="flex items-start gap-4">
                <div className="w-2.5 h-2.5 rounded-full bg-[#c98a1b] mt-2 shrink-0" />
                <div className="text-[15px] sm:text-base text-[#14231f] leading-relaxed">
                  <strong className="text-[#c98a1b]">Off-chain:</strong> photos,
                  identity documents, and private contact information, with
                  only cryptographic SHA-256 hashes recorded on-chain.
                </div>
              </div>

              {/* You review first */}
              <div className="flex items-start gap-4">
                <div className="w-2.5 h-2.5 rounded-full bg-[#14231f] mt-2 shrink-0" />
                <div className="text-[15px] sm:text-base text-[#14231f] leading-relaxed">
                  <strong className="text-[#14231f]">You review first:</strong> every
                  AI-assisted contract parameter is explained in plain words and
                  requires mutual approval from both parties before anchoring.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
