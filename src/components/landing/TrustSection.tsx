"use client";

import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

export function TrustSection() {
  const pillars = [
    {
      label: "On-chain:",
      color: "bg-[#0e6b57]",
      accentText: "text-[#0e6b57]",
      description:
        "agreement terms hash, status confirmations, rent & deposit receipts, itemized deduction decisions, and final mutual sign-off.",
    },
    {
      label: "Off-chain:",
      color: "bg-[#c98a1b]",
      accentText: "text-[#c98a1b]",
      description:
        "photos, identity documents, and private contact information, with only cryptographic SHA-256 hashes recorded on-chain.",
    },
    {
      label: "You review first:",
      color: "bg-[#14231f]",
      accentText: "text-[#14231f]",
      description:
        "every AI-assisted contract parameter is explained in plain words and requires mutual approval from both parties before anchoring.",
    },
  ];

  return (
    <section id="trust" className="py-16 sm:py-24 bg-[#f6f3ec] overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.99 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -4, boxShadow: "0 30px 80px rgba(20,35,31,0.08)" }}
          className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 lg:p-16 shadow-[0_24px_60px_rgba(20,35,31,0.04)] transition-all"
        >
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10 lg:gap-14">
            {/* Left: Headline & Trust Statement */}
            <div className="flex-1 max-w-xl text-left">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] px-3.5 py-1.5 rounded-full mb-4">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0e6b57]" />
                Privacy & Immutability
              </div>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl lg:text-[38px] leading-[1.2] text-[#14231f] tracking-tight mb-5">
                Tamper-evident, without exposing your life.
              </h2>
              <p className="text-base sm:text-[17px] text-[#3b4a45] leading-relaxed">
                Anyone can verify a record hasn’t changed, because its fingerprint
                lives on the blockchain. Your photos and personal details never do.
              </p>
            </div>

            {/* Right: Three Pillars of Privacy & Architecture */}
            <div className="flex-1 w-full flex flex-col gap-4 sm:gap-5">
              {pillars.map((pillar, idx) => (
                <motion.div
                  key={pillar.label}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.45,
                    delay: 0.2 + idx * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ x: 4, backgroundColor: "#f6f3ec" }}
                  className="flex items-start gap-4 p-3.5 rounded-2xl transition-all cursor-default group"
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${pillar.color} mt-2 shrink-0 group-hover:scale-130 transition-transform`}
                  />
                  <div className="text-[15px] sm:text-base text-[#14231f] leading-relaxed">
                    <strong className={pillar.accentText}>{pillar.label}</strong>{" "}
                    {pillar.description}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
