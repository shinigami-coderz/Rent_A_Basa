import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ConditionLogCard } from "./ConditionLogCard";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-10 sm:pt-16 pb-20 sm:pb-28">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Copy & Actions */}
          <div className="flex-1 max-w-2xl text-left">
            {/* Pill Tag */}
            <div className="inline-flex items-center text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] px-3.5 py-1.5 rounded-full mb-6">
              For tenants and landlords in Bangladesh
            </div>

            {/* Main Headline */}
            <h1 className="font-serif font-semibold text-4xl sm:text-5xl lg:text-[62px] leading-[1.08] text-[#14231f] tracking-tight mb-6">
              One shared record for the whole tenancy.
            </h1>

            {/* Sub-paragraph */}
            <p className="text-lg sm:text-[19px] text-[#3b4a45] leading-relaxed mb-9 max-w-xl">
              Find a home or a tenant, agree the terms, log the flat’s condition
              with timestamped photos, and settle the deposit with evidence,
              not arguments.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <Link
                href="/listings"
                className="inline-flex items-center justify-center bg-[#0e6b57] text-white hover:bg-[#0b5a49] px-7 sm:px-8 py-3.5 sm:py-4 rounded-full font-semibold text-base shadow-sm transition-all active:scale-[0.98]"
              >
                I’m a tenant
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link
                href="/agreement"
                className="inline-flex items-center justify-center border-[1.5px] border-[#14231f] text-[#14231f] hover:bg-[#14231f] hover:text-[#f6f3ec] px-7 sm:px-8 py-3.5 sm:py-4 rounded-full font-semibold text-base transition-all active:scale-[0.98]"
              >
                I’m a landlord
              </Link>
            </div>

            {/* Language and trust notice */}
            <p className="text-sm text-[#52625c]">
              Bangla and English. No coding or legal jargon needed.
            </p>
          </div>

          {/* Right Column: Hero Visual Card */}
          <div className="flex-1 w-full flex justify-center lg:justify-end">
            <ConditionLogCard />
          </div>
        </div>
      </div>
    </section>
  );
}
