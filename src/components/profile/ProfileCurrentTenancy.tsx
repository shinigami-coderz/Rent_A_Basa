"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, Camera, ShieldCheck } from "lucide-react";
import { TenancyDetails } from "@/data/mockProfile";

interface ProfileCurrentTenancyProps {
  agreementId?: string | null;
  tenancy: TenancyDetails;
  onOpenConditionLog: () => void;
  onOpenSettlement?: () => void;
}

export function ProfileCurrentTenancy({
  agreementId,
  tenancy,
  onOpenConditionLog,
  onOpenSettlement,
}: ProfileCurrentTenancyProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#14231f] text-[#f6f3ec] rounded-[32px] p-8 sm:p-10 shadow-[0_24px_60px_rgba(20,35,31,0.07)] flex flex-wrap gap-7 items-center justify-between text-left"
    >
      <div className="flex-1 min-w-[280px]">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#e0a030] mb-2.5 flex-wrap">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {tenancy.agreementStatus === "completed"
              ? "Previous tenancy"
              : "Current tenancy"}
          </span>
          {tenancy.agreementStatus === "completed" && (
            <span className="normal-case tracking-normal text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#dcebe4] text-[#0b5a49]">
              ✓ Move-Out Settled
            </span>
          )}
        </div>
        <div className="font-serif font-semibold text-2xl sm:text-[28px] text-[#f6f3ec] mb-1.5">
          ৳ {tenancy.monthlyRent.toLocaleString()} / month
        </div>
        <div className="text-sm sm:text-[15px] text-[#b9c7c1] leading-relaxed mb-3">
          Agreement {tenancy.startDate} to {tenancy.endDate} · {tenancy.depositStatus}
        </div>
        <div className="text-xs font-mono text-[#b9c7c1]/70 truncate max-w-md">
          Anchor fingerprint: <span className="text-[#9cc2b3]">{tenancy.blockchainHash.slice(0, 10)}…{tenancy.blockchainHash.slice(-8)}</span>
        </div>
      </div>

      <div className="flex items-center gap-3.5 flex-wrap">
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Link
            href={
              agreementId
                ? `/agreement?propertyId=${encodeURIComponent(agreementId)}`
                : tenancy.listingId
                  ? `/agreement?propertyId=${encodeURIComponent(tenancy.listingId)}`
                  : "/agreement"
            }
            className="inline-flex items-center gap-2 bg-white text-[#14231f] hover:bg-[#f6f3ec] px-6 py-3.5 rounded-full font-semibold text-sm sm:text-[15px] shadow-sm transition-all"
          >
            <FileText className="w-4 h-4 text-[#0e6b57]" />
            View agreement
          </Link>
        </motion.div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenConditionLog}
          className="inline-flex items-center gap-2 border-[1.5px] border-white text-white hover:bg-white/10 px-6 py-3.5 rounded-full font-semibold text-sm sm:text-[15px] transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          Condition log
        </motion.button>

        {onOpenSettlement && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenSettlement}
            className="inline-flex items-center gap-2 border-[1.5px] border-[#e0a030] text-[#e0a030] hover:bg-[#e0a030]/10 px-6 py-3.5 rounded-full font-semibold text-sm sm:text-[15px] transition-all cursor-pointer"
          >
            Settlement
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
