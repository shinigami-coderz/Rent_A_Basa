"use client";

import React from "react";
import { motion } from "framer-motion";
import { Users, Building } from "lucide-react";
import type { CommunityMemberAvatar } from "@/services/communityService";

interface CommunityHeaderProps {
  buildingName?: string;
  location?: string;
  neighborCount?: number;
  members?: CommunityMemberAvatar[];
}

export function CommunityHeader({
  buildingName = "Apartment Community",
  location = "Dhaka, Bangladesh",
  neighborCount = 0,
  members = [],
}: CommunityHeaderProps) {
  const palette = [
    "bg-[#dcebe4] text-[#0b5a49]",
    "bg-[#c9d9d1] text-[#14231f]",
    "bg-[#f1e4c8] text-[#7a4e00]",
    "bg-[#d6d0e0] text-[#14231f]",
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1240px] mx-auto px-6 sm:px-10 pt-8 sm:pt-10 pb-6 flex flex-wrap gap-5 items-end justify-between border-b border-[#e8e3d6]/60 mb-8"
    >
      <div>
        <h1 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[48px] leading-[1.1] text-[#14231f] tracking-tight mb-2">
          Community
        </h1>
        <div className="flex items-center gap-2 text-base sm:text-lg text-[#52625c]">
          <Building className="w-4 h-4 text-[#0e6b57]" />
          <span>
            {buildingName} · {location}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Real Member Avatar Stack */}
        {members.length > 0 && (
          <div className="flex items-center">
            {members.slice(0, 5).map((m, idx) => (
              <div
                key={m.userId}
                title={`${m.name} (${m.role})`}
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full ${
                  palette[idx % palette.length]
                } border-2 border-[#f6f3ec] flex items-center justify-center font-semibold text-xs sm:text-sm shrink-0 shadow-2xs ${
                  idx > 0 ? "-ml-3" : ""
                }`}
              >
                {m.initials}
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#52625c] bg-white border border-[#e1dbc9] px-3 py-1.5 rounded-full shadow-2xs">
          <Users className="w-3.5 h-3.5 text-[#0e6b57]" />
          <span>
            {neighborCount} {neighborCount === 1 ? "member" : "members"}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
