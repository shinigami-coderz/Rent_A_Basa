"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, HelpCircle, Check, ShieldCheck, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { mockListings } from "@/data/mockData";

export function AiContractsSection() {
  const property = mockListings[0]; // Sunlit 3-bed in Dhanmondi (prop-1)
  const monthlyRent = property ? `৳ ${property.rent.toLocaleString()}` : "৳ 28,000";
  const depositAmount = property ? `৳ ${(property.rent * 2).toLocaleString()}` : "৳ 56,000";

  return (
    <section id="ai" className="py-16 sm:py-24 bg-[#f6f3ec] overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Heading & Description */}
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 max-w-xl text-left"
          >
            <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] px-3.5 py-1.5 rounded-full mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#0b5a49]" />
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
            <motion.div
              whileHover={{ scale: 1.01 }}
              className="p-4 sm:p-5 rounded-2xl bg-white/80 border border-[#e1dbc9] text-xs sm:text-sm text-[#52625c] leading-relaxed shadow-2xs"
            >
              <div className="flex items-center gap-2 font-semibold text-[#14231f] mb-1">
                <ShieldCheck className="w-4 h-4 text-[#0e6b57]" />
                Audited Template Parameter Verification
              </div>
              AI never writes contract code or hidden loopholes. It validates
              against pre-approved clauses and produces deterministic cross-checks
              confirmed by both tenant and landlord.
            </motion.div>
          </motion.div>

          {/* Right Column: Interactive Contract Preview Card */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full max-w-lg"
          >
            <motion.div
              whileHover={{ y: -6, boxShadow: "0 30px 70px rgba(20,35,31,0.11)" }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-[32px] p-6 sm:p-9 shadow-[0_24px_60px_rgba(20,35,31,0.07)] border border-[#e8e3d6] flex flex-col gap-5 transition-all group"
            >
              {/* Card Header with real mock property data */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-serif font-semibold text-lg sm:text-xl text-[#14231f] group-hover:text-[#0e6b57] transition-colors">
                    Rental agreement
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#52625c] mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0e6b57]" />
                    <span>{property.title} ({property.area})</span>
                  </div>
                </div>
                <Badge
                  variant="amber"
                  className="px-3 py-1 text-xs font-semibold rounded-full shrink-0"
                >
                  Draft
                </Badge>
              </div>

              {/* Document Skeleton Lines with warm shimmer on card hover */}
              <div className="space-y-2.5">
                <div className="h-2.5 w-full bg-[#e8e3d6] group-hover:bg-[#ded8c9] rounded-md transition-colors" />
                <div className="h-2.5 w-[85%] bg-[#e8e3d6] group-hover:bg-[#ded8c9] rounded-md transition-colors" />
                <div className="h-2.5 w-[92%] bg-[#e8e3d6] group-hover:bg-[#ded8c9] rounded-md transition-colors" />
              </div>

              {/* In Plain Words AI Summary Box */}
              <motion.div
                whileHover={{ scale: 1.01 }}
                className="bg-[#dcebe4] rounded-2xl p-5 border border-[#c9d9d1] transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold tracking-wider uppercase text-[#0b5a49]">
                    In plain words
                  </span>
                  <Badge
                    variant="verified"
                    className="text-[11px] font-semibold text-[#0b5a49] bg-white border border-[#c9d9d1] shadow-2xs"
                  >
                    AI Summary
                  </Badge>
                </div>
                <ul className="space-y-2 text-sm text-[#14231f] font-medium leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0e6b57] mt-2 shrink-0" />
                    <span>12-month fixed tenancy at <strong>{monthlyRent} / month</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0e6b57] mt-2 shrink-0" />
                    <span>Rent increment: <strong>Never during tenancy</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0e6b57] mt-2 shrink-0" />
                    <span>Security deposit: <strong>{depositAmount} (2 months)</strong> refundable upon move-out</span>
                  </li>
                </ul>
              </motion.div>

              {/* Action Buttons directly wired to real mock agreement route */}
              <div className="flex items-center gap-3 pt-2">
                <motion.div
                  className="flex-1"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link
                    href={`/agreement?propertyId=${property.id}`}
                    className="w-full text-center bg-[#0e6b57] hover:bg-[#0b5a49] text-white rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] shadow-sm hover:shadow-md transition-all inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    Review & Sign
                  </Link>
                </motion.div>
                <motion.div
                  className="flex-1"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link
                    href={`/listings/${property.id}`}
                    className="w-full text-center border border-[#e1dbc9] hover:border-[#0e6b57] hover:text-[#0e6b57] text-[#14231f] bg-white rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <HelpCircle className="w-4 h-4" />
                    View Property
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
