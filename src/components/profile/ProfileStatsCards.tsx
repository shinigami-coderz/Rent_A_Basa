"use client";

import React from "react";
import { motion } from "framer-motion";
import { Home, Calendar, CheckCircle2 } from "lucide-react";

export function ProfileStatsCards() {
  const stats = [
    {
      label: "Time in this home",
      value: "1 yr 4 mo",
      subtext: "Since 12 Jun 2025",
      icon: Home,
      iconBg: "bg-[#dcebe4]",
      iconColor: "text-[#0b5a49]",
    },
    {
      label: "Joined the community",
      value: "Jun 2025",
      subtext: "Member for 16 months",
      icon: Calendar,
      iconBg: "bg-[#f1e4c8]",
      iconColor: "text-[#7a4e00]",
    },
    {
      label: "On-time payments",
      value: "15 of 16",
      subtext: "Next due 5 Nov",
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
