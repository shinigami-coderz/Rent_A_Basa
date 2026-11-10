"use client";

import React from "react";
import { motion } from "framer-motion";
import { Hash, Bell, Wrench, Calendar, ShieldCheck } from "lucide-react";
import { CommunityChannel } from "@/data/mockCommunity";

interface CommunityChannelsSidebarProps {
  channels: CommunityChannel[];
  activeChannelId: string;
  onSelectChannel: (channelId: string) => void;
}

export function CommunityChannelsSidebar({
  channels,
  activeChannelId,
  onSelectChannel,
}: CommunityChannelsSidebarProps) {
  const getChannelIcon = (id: string) => {
    switch (id) {
      case "notices":
        return Bell;
      case "maintenance":
        return Wrench;
      case "events":
        return Calendar;
      default:
        return Hash;
    }
  };

  return (
    <aside className="w-full md:w-[230px] shrink-0 flex flex-col gap-4">
      {/* Category Label */}
      <div className="text-xs font-semibold tracking-wider uppercase text-[#52625c] px-3 hidden md:block">
        Channels
      </div>

      {/* Channel list */}
      <div className="flex md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
        {channels.map((channel) => {
          const Icon = getChannelIcon(channel.id);
          const isActive = channel.id === activeChannelId;

          return (
            <motion.button
              key={channel.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectChannel(channel.id)}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-[15px] font-medium transition-all text-left whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-[#dcebe4] text-[#0b5a49] font-semibold shadow-2xs"
                  : "text-[#14231f] hover:bg-white/80 hover:text-[#0e6b57]"
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? "text-[#0b5a49]" : "text-[#52625c]"
                }`}
              />
              <span className="flex-1 truncate">{channel.name}</span>

              {channel.unreadCount ? (
                <span className="ml-auto text-xs font-semibold bg-[#e0a030] text-white px-2 py-0.5 rounded-full shrink-0">
                  {channel.unreadCount}
                </span>
              ) : null}
            </motion.button>
          );
        })}
      </div>

      {/* Building Rules Box */}
      <div className="mt-4 bg-[#dcebe4] rounded-[24px] p-5 border border-[#c9d9d1]/60 text-left">
        <div className="flex items-center gap-1.5 font-semibold text-sm text-[#14231f] mb-1">
          <ShieldCheck className="w-4 h-4 text-[#0e6b57]" />
          <span>Building rules</span>
        </div>
        <p className="text-xs sm:text-[13px] text-[#3b4a45] leading-relaxed">
          Be kind, respect quiet hours (11 PM - 7 AM), and keep discussions
          focused on building affairs.
        </p>
      </div>
    </aside>
  );
}
