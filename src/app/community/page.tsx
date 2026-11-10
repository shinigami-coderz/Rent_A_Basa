"use client";

import React, { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  CommunityHeader,
  CommunityChannelsSidebar,
  CommunityChatView,
  CommunityNoticeBoard,
} from "@/components/community";
import {
  mockChannels,
  initialChatMessages,
  initialNotices,
  ChatMessage,
  CommunityNotice,
} from "@/data/mockCommunity";

export default function CommunityPage() {
  const [channels, setChannels] = useState(mockChannels);
  const [activeChannelId, setActiveChannelId] = useState("general");
  const [messages, setMessages] = useState<ChatMessage[]>(initialChatMessages);
  const [notices, setNotices] = useState<CommunityNotice[]>(initialNotices);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[1];

  const handleSelectChannel = (channelId: string) => {
    setActiveChannelId(channelId);
    // Clear unread count when switching to that channel
    setChannels((prev) =>
      prev.map((c) => (c.id === channelId ? { ...c, unreadCount: undefined } : c))
    );
  };

  const handleSendMessage = (channelId: string, content: string) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      channelId,
      senderId: "m-you",
      senderName: "You",
      senderInitials: "ME",
      senderFlat: "Flat 3A",
      senderRole: "tenant",
      avatarBg: "bg-[#0e6b57]",
      content,
      timestamp: timeStr,
      isSelf: true,
    };

    setMessages((prev) => [...prev, newMessage]);
  };

  const handleAddNotice = (
    noticeData: Omit<CommunityNotice, "id" | "createdAt">
  ) => {
    const newNotice: CommunityNotice = {
      ...noticeData,
      id: `not-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    setNotices((prev) => [newNotice, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      {/* Top Navigation */}
      <Navbar authAction="signOut" />

      {/* Main Community View */}
      <main className="flex-1 pb-20">
        <CommunityHeader
          buildingName="Green View Apartments"
          location="Dhanmondi, Dhaka"
          neighborCount={42}
        />

        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 flex flex-col lg:flex-row gap-7 items-start">
          {/* Left Sidebar: Channels & Rules */}
          <CommunityChannelsSidebar
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectChannel={handleSelectChannel}
          />

          {/* Center Column: Interactive Channel Chat */}
          <CommunityChatView
            channel={activeChannel}
            messages={messages}
            onSendMessage={handleSendMessage}
          />

          {/* Right Sidebar: Notice Board & Admin Post Form */}
          <CommunityNoticeBoard
            notices={notices}
            onAddNotice={handleAddNotice}
          />
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
