"use client";

import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Phone, Mail, MapPin, Building, User, Edit3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserProfile } from "@/data/mockProfile";

interface ProfileSidebarProps {
  profile: UserProfile;
  onEditProfile: () => void;
}

export function ProfileSidebar({ profile, onEditProfile }: ProfileSidebarProps) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="w-full lg:w-[340px] shrink-0 bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-9 shadow-[0_24px_60px_rgba(20,35,31,0.05)] text-left"
    >
      {/* Avatar & Header */}
      <div className="text-center mb-7">
        <div className="w-[104px] h-[104px] rounded-full bg-[#c9d9d1] text-[#0b5a49] font-serif text-[38px] font-semibold flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-sm">
          {profile.initials}
        </div>
        <h2 className="font-serif font-semibold text-2xl text-[#14231f] mb-1">
          {profile.name}
        </h2>
        <div className="flex items-center gap-2 justify-center mt-2.5">
          <Badge
            variant="verified"
            className="text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] border-none px-3 py-1 capitalize"
          >
            {profile.role === "landlord" ? "Landlord" : "Tenant"}
          </Badge>
          {profile.isVerified && (
            <Badge
              variant="amber"
              className="text-xs font-semibold bg-[#f1e4c8] text-[#7a4e00] border-none px-3 py-1 gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </Badge>
          )}
        </div>
      </div>

      {/* Info Rows */}
      <div className="flex flex-col text-left">
        {/* Phone */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#0e6b57]" />
            Phone
          </div>
          <div className="text-[15px] text-[#14231f] font-medium font-mono">
            {profile.phone}
          </div>
        </div>

        {/* Email */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#0e6b57]" />
            Email
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.email}
          </div>
        </div>

        {/* Current address */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0e6b57]" />
            Current address
          </div>
          <div className="text-sm text-[#14231f] leading-relaxed">
            {profile.currentAddress}
          </div>
        </div>

        {/* Landlord */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#0e6b57]" />
            Landlord
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.landlordName}
          </div>
        </div>

        {/* Community */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 text-[#0e6b57]" />
            Community
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.communityName}
          </div>
        </div>
      </div>

      {/* Edit Profile Action */}
      <div className="pt-5 border-t border-[#efeadd]">
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onEditProfile}
          className="w-full text-center border-[1.5px] border-[#14231f] hover:bg-[#14231f] hover:text-[#f6f3ec] text-[#14231f] rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <Edit3 className="w-4 h-4" />
          Edit profile
        </motion.button>
      </div>
    </motion.aside>
  );
}
