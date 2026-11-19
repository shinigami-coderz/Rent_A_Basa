"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Sparkles } from "lucide-react";
import { ConditionLogCard } from "./ConditionLogCard";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-10 sm:pt-16 pb-20 sm:pb-28">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 justify-between">
          {/* Left Column: Copy & Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 max-w-2xl text-left"
          >
            {/* Pill Tag */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] border border-[#c9d9d1] px-3.5 py-1.5 rounded-full mb-6 shadow-2xs hover:bg-[#c9d9d1]/70 transition-colors cursor-default"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0e6b57]" />
              For tenants and landlords in Bangladesh
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif font-semibold text-4xl sm:text-5xl lg:text-[62px] leading-[1.08] text-[#14231f] tracking-tight mb-6"
            >
              One shared record for the whole tenancy.
            </motion.h1>

            {/* Sub-paragraph */}
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="text-lg sm:text-[19px] text-[#3b4a45] leading-relaxed mb-9 max-w-xl"
            >
              Find a home or a tenant, agree the terms, log the flat’s condition
              with timestamped photos, and settle the deposit with evidence,
              not arguments.
            </motion.p>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-4 mb-6"
            >
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/listings"
                  className="inline-flex items-center justify-center bg-[#0e6b57] text-white hover:bg-[#0b5a49] px-7 sm:px-8 py-3.5 sm:py-4 rounded-full font-semibold text-base shadow-sm hover:shadow-md transition-all"
                >
                  I’m a tenant
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/agreement"
                  className="inline-flex items-center justify-center border-[1.5px] border-[#14231f] text-[#14231f] hover:bg-[#14231f] hover:text-[#f6f3ec] px-7 sm:px-8 py-3.5 sm:py-4 rounded-full font-semibold text-base transition-all hover:shadow-xs"
                >
                  <Building2 className="w-4 h-4 mr-2" />
                  I’m a landlord
                </Link>
              </motion.div>
            </motion.div>

            {/* Language and trust notice */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.45 }}
              className="text-sm text-[#52625c] flex items-center gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#0e6b57]" />
              Bangla and English. No coding or legal jargon needed.
            </motion.p>
          </motion.div>

          {/* Right Column: Hero Visual Card */}
          <div className="flex-1 w-full flex justify-center lg:justify-end">
            <ConditionLogCard />
          </div>
        </div>
      </div>
    </section>
  );
}
