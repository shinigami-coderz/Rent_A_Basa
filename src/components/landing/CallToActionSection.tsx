import React from "react";
import Link from "next/link";
import { ArrowRight, PlusCircle } from "lucide-react";

export function CallToActionSection() {
  return (
    <section id="start" className="bg-[#0e6b57] text-white py-20 sm:py-28">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10 text-center">
        <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[52px] leading-[1.1] mb-5 max-w-3xl mx-auto tracking-tight">
          Start your next tenancy with a record you can trust.
        </h2>
        <p className="text-lg sm:text-xl text-white/90 mb-10 max-w-xl mx-auto leading-relaxed">
          Create a free account, explore verified homes across Bangladesh,
          or draft your first digital agreement in minutes.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/listings"
            className="inline-flex items-center justify-center bg-white text-[#14231f] hover:bg-[#f6f3ec] px-8 py-4 rounded-full font-semibold text-base shadow-md transition-all active:scale-[0.98]"
          >
            Find a home
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
          <Link
            href="/agreement"
            className="inline-flex items-center justify-center border-[1.5px] border-white text-white hover:bg-white/10 px-8 py-4 rounded-full font-semibold text-base transition-all active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            List a property
          </Link>
        </div>
      </div>
    </section>
  );
}
