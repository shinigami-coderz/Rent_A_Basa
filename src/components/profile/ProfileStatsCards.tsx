"use client";

import React from "react";
import { motion } from "framer-motion";
import { Home, Calendar, CheckCircle2 } from "lucide-react";
import type { PaymentMonthRecord, TenancyDetails } from "@/data/mockProfile";

interface ProfileStatsCardsProps {
  agreementId?: string | null;
  tenancy?: TenancyDetails;
  payments?: PaymentMonthRecord[];
  joinedAt?: string;
}

export function ProfileStatsCards({
  agreementId,
  tenancy,
  payments = [],
  joinedAt,
}: ProfileStatsCardsProps) {
  const joinedDate = joinedAt ? new Date(joinedAt) : null;
  const joinedLabel =
    joinedDate && !Number.isNaN(joinedDate.getTime())
      ? joinedDate.toLocaleDateString("en-GB", { month: "short", year: "numeric" })
      : "New member";

  const onTimeCount = payments.filter((p) => p.status === "paid").length;
  const nextUpcoming = payments.find(
    (p) => p.status === "upcoming" || p.status === "overdue"
  );

  const stats = [
    {
      label: "Time in this home",
      value: agreementId && tenancy?.startDate && tenancy.startDate !== "—" ? "Active" : "—",
      subtext:
        agreementId && tenancy?.startDate && tenancy.startDate !== "—"
          ? `Since ${tenancy.startDate}`
          : "No active tenancy",
      icon: Home,
      iconBg: "bg-[#dcebe4]",
      iconColor: "text-[#0b5a49]",
    },
    {
      label: "Joined Rent_A_Basa",
      value: joinedLabel,
      subtext: agreementId ? "Active member" : "Account verified",
      icon: Calendar,
      iconBg: "bg-[#f1e4c8]",
      iconColor: "text-[#7a4e00]",
    },
    {
      label: "On-time payments",
      value: payments.length > 0 ? `${onTimeCount} of ${payments.length}` : "0 of 0",
      subtext: nextUpcoming ? `Next due ${nextUpcoming.dueDate}` : "No payments recorded",
      icon: CheckCircle2,
      iconBg: "bg-[#dcebe4]",
      iconColor: "text-[#0b5a49]",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: idx * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={{ y: -4 }}
            className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs text-left transition-all"
          >
            <div
              className={`w-11 h-11 rounded-2xl ${stat.iconBg} ${stat.iconColor} flex items-center justify-center mb-4`}
            >
              <Icon className="w-5 h-5 stroke-[1.8]" />
            </div>
            <div className="text-xs sm:text-[13px] text-[#52625c] mb-1">
              {stat.label}
            </div>
            <div className="font-serif font-semibold text-2xl sm:text-[28px] text-[#14231f] leading-tight mb-1">
              {stat.value}
            </div>
            <div className="text-xs text-[#52625c] font-medium">
              {stat.subtext}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
