"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, ShieldAlert, Sparkles, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { mockListings } from "@/data/mockData";

export function DepositSettlementSection() {
  const property = mockListings[0]; // Sunlit 3-bed in Dhanmondi
  const day1Image = property?.images?.[0] || "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80";
  const day365Image = property?.images?.[2] || "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80";

  return (
    <section className="py-16 sm:py-24 bg-[#f6f3ec] overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Visual Comparison Card */}
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full max-w-lg"
          >
            <motion.div
              whileHover={{ y: -6, boxShadow: "0 30px 70px rgba(20,35,31,0.09)" }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#f1e4c8] rounded-[32px] p-6 sm:p-9 border border-[#e5d2ac] flex flex-col gap-5 shadow-[0_24px_60px_rgba(20,35,31,0.05)] transition-all"
            >
              {/* Card Title with Property Reference */}
              <div className="flex items-center justify-between text-xs text-[#7a4e00] font-medium">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {property.title}
                </span>
                <span className="font-mono">Settlement Audit</span>
              </div>

              {/* Photo Comparison Split with real mock photos */}
              <div className="grid grid-cols-2 gap-4">
                {/* Move-in Photo Card */}
                <div className="group/photo">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    transition={{ duration: 0.2 }}
                    className="relative h-32 sm:h-36 rounded-2xl overflow-hidden border border-[#b2c7bc] shadow-xs cursor-default"
                  >
                    <img
                      src={day1Image}
                      alt="Move-in condition"
                      className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-2.5 text-white">
                      <span className="text-[11px] font-semibold">Day 1 Photo</span>
                      <span className="text-[10px] text-white/80">Move-in Log</span>
                    </div>
                  </motion.div>
                  <div className="text-[13px] mt-2 text-[#5a4a22] font-semibold flex items-center justify-between">
                    <span>Move-in</span>
                    <Badge variant="verified" className="text-[10px] py-0 px-2 bg-white/90 border-none text-[#0b5a49]">
                      Verified
                    </Badge>
                  </div>
                </div>

                {/* Move-out Photo Card */}
                <div className="group/photo">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    transition={{ duration: 0.2 }}
                    className="relative h-32 sm:h-36 rounded-2xl overflow-hidden border border-[#c5b187] shadow-xs cursor-default"
                  >
                    <img
                      src={day365Image}
                      alt="Move-out condition"
                      className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-2.5 text-white">
                      <span className="text-[11px] font-semibold">Day 365 Photo</span>
                      <span className="text-[10px] text-white/80">Final Inspection</span>
                    </div>
                  </motion.div>
                  <div className="text-[13px] mt-2 text-[#5a4a22] font-semibold flex items-center justify-between">
                    <span>Move-out</span>
                    <Badge variant="amber" className="text-[10px] py-0 px-2 bg-[#e8d9b8] border-none text-[#7a4e00]">
                      Matched
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Deduction Action Row */}
              <motion.div
                whileHover={{ scale: 1.01 }}
                className="bg-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs border border-[#e1dbc9]/80 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-[#14231f] truncate">
                    Master Bedroom: Wall Paint
                  </div>
                  <div className="text-xs text-[#52625c]">
                    Proposed Deduction: <strong>৳ 0</strong> · Normal wear & tear
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="text-xs font-semibold text-white bg-[#0e6b57] hover:bg-[#0b5a49] rounded-full px-4 py-2 transition-all inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="text-xs font-semibold text-[#14231f] border border-[#e1dbc9] hover:border-[#14231f] bg-white rounded-full px-3.5 py-2 transition-all cursor-pointer shadow-2xs"
                  >
                    Dispute
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Column: Heading & Explanation */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 max-w-xl text-left"
          >
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#7a4e00] bg-[#f1e4c8] px-3.5 py-1.5 rounded-full mb-4">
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
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#efeadd]/60 border border-[#e1dbc9] text-sm text-[#52625c]">
              <Sparkles className="w-4 h-4 text-[#e0a030] mt-0.5 shrink-0" />
              <p>
                Eliminates unfair deposit withholding while ensuring landlords
                have clear evidence for authentic property repairs.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
