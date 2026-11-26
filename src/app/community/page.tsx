"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  CommunityHeader,
  CommunityChannelsSidebar,
  CommunityChatView,
  CommunityNoticeBoard,
} from "@/components/community";
import type { ChatMessage, CommunityNotice } from "@/data/mockCommunity";
import { authService, type AuthUser } from "@/services/authService";
import { apiRequest, ApiError } from "@/lib/apiClient";
import CommunityLoading from "./loading";

interface CommunityChannelItem {
  id: string;
  name: string;
  description: string;
  unreadCount?: number;
}

export default function CommunityPage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [communityId, setCommunityId] = useState<string | null>(null);
  const [buildingName, setBuildingName] = useState("No Community Joined");
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [neighborCount, setNeighborCount] = useState(0);
  const [channels, setChannels] = useState<CommunityChannelItem[]>([]);
  const [activeChannelId, setActiveChannelId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notices, setNotices] = useState<CommunityNotice[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function initCommunity() {
      const user = await authService.getCurrentUser();
      if (!isMounted) return;

      if (!user) {
        router.replace("/login?next=/community");
        return;
      }

      setCurrentUser(user);

      try {
        const listRes = await apiRequest<{
          communities: Array<{
            id: string;
            name: string;
            area?: string;
            address?: string;
            member_count?: number;
          }>;
        }>("/api/v1/communities");

        const first = listRes.communities?.[0];
        if (!first || !isMounted) {
          setAuthChecking(false);
          return;
        }

        setCommunityId(first.id);
        setBuildingName(first.name);
        setLocation(first.area || first.address || "Dhaka, Bangladesh");
        setNeighborCount(Number(first.member_count || 1));

        const [detail, noticesRes] = await Promise.all([
          apiRequest<{
            community?: {
              name?: string;
              area?: string;
              member_count?: number;
            };
            channels?: Array<{
              id: string;
              name: string;
              description?: string;
            }>;
          }>(`/api/v1/communities/${encodeURIComponent(first.id)}`),
          apiRequest<{
            notices: Array<{
              id: string;
              title: string;
              content: string;
              priority?: string;
              is_pinned?: boolean;
              created_at?: string;
              author_name?: string;
            }>;
          }>(`/api/v1/communities/${encodeURIComponent(first.id)}/notices`).catch(
            () => ({ notices: [] })
          ),
        ]);

        if (!isMounted) return;

        if (detail.community?.name) setBuildingName(detail.community.name);
        if (detail.community?.area) setLocation(detail.community.area);
        if (detail.community?.member_count !== undefined) {
          setNeighborCount(Number(detail.community.member_count));
        }

        if (detail.channels && detail.channels.length > 0) {
          setChannels(
            detail.channels.map((c) => ({
              id: c.id,
              name: c.name,
              description: c.description || "",
            }))
          );
          setActiveChannelId(detail.channels[0].id);
        }

        if (noticesRes.notices) {
          setNotices(
            noticesRes.notices.map((n) => ({
              id: n.id,
              title: n.title,
              content: n.content,
              category:
                (n.priority as CommunityNotice["category"]) || "general",
              isPinned: Boolean(n.is_pinned),
              postedBy: n.author_name || "Building Admin",
              postedRole: "Admin",
              postedAt: n.created_at ? n.created_at.slice(0, 10) : "Today",
              createdAt: n.created_at || new Date().toISOString(),
            }))
          );
        }
      } catch (err) {
        if (isMounted) {
          setErrorBanner(
            err instanceof ApiError
              ? err.message
              : "Failed to load community data."
          );
        }
      } finally {
        if (isMounted) setAuthChecking(false);
      }
    }
    initCommunity();
    return () => {
      isMounted = false;
    };
  }, [router]);

  useEffect(() => {
    if (!activeChannelId) return;
    let isMounted = true;
    async function loadMessages() {
      try {
        const res = await apiRequest<{
          messages: Array<{
            id: string;
            channel_id: string;
            sender_id: string;
            sender_name?: string;
            content: string;
            created_at: string;
          }>;
        }>(`/api/v1/channels/${encodeURIComponent(activeChannelId)}/messages`);

        if (isMounted && res.messages) {
          setMessages(
            res.messages.map((m) => ({
              id: m.id,
              channelId: m.channel_id,
              senderId: m.sender_id,
              senderName: m.sender_name || "Resident",
              senderInitials: (m.sender_name || "RS").slice(0, 2).toUpperCase(),
              senderFlat: "Resident",
              senderRole: "tenant",
              avatarBg: "bg-[#0e6b57]",
              content: m.content,
              timestamp: new Date(m.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
              isSelf: currentUser ? m.sender_id === currentUser.id : false,
            }))
          );
        }
      } catch (err) {
        if (isMounted && err instanceof ApiError) {
          setErrorBanner(err.message);
        }
      }
    }
    loadMessages();
    return () => {
      isMounted = false;
    };
  }, [activeChannelId, currentUser]);

  const activeChannel: CommunityChannelItem = channels.find(
    (c) => c.id === activeChannelId
  ) || {
    id: activeChannelId || "general",
    name: "general",
    description: "Building community discussion",
  };

  const handleSelectChannel = (channelId: string) => {
    setActiveChannelId(channelId);
    setChannels((prev) =>
      prev.map((c) => (c.id === channelId ? { ...c, unreadCount: undefined } : c))
    );
  };

  const handleSendMessage = async (channelId: string, content: string) => {
    setErrorBanner(null);
    try {
      const res = await apiRequest<{
        message: {
          id: string;
          channel_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
      }>(`/api/v1/channels/${encodeURIComponent(channelId)}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });

      const posted = res.message;
      const newMessage: ChatMessage = {
        id: posted.id,
        channelId: posted.channel_id,
        senderId: posted.sender_id,
        senderName: currentUser?.name || "You",
        senderInitials: (currentUser?.name || "YO")
          .slice(0, 2)
          .toUpperCase(),
        senderFlat: currentUser?.role === "landlord" ? "Landlord" : "Resident",
        senderRole: currentUser?.role === "landlord" ? "landlord" : "tenant",
        avatarBg: "bg-[#0e6b57]",
        content: posted.content,
        timestamp: new Date(posted.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isSelf: true,
      };
      setMessages((prev) => [...prev, newMessage]);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : "Failed to send message."
      );
    }
  };

  const handleAddNotice = async (
    noticeData: Omit<CommunityNotice, "id" | "createdAt">
  ) => {
    if (!communityId) return;
    setErrorBanner(null);
    try {
      const res = await apiRequest<{
        notice: {
          id: string;
          title: string;
          content: string;
          priority?: string;
          created_at: string;
        };
      }>(`/api/v1/communities/${encodeURIComponent(communityId)}/notices`, {
        method: "POST",
        body: JSON.stringify({
          title: noticeData.title,
          content: noticeData.content,
          priority: noticeData.category,
        }),
      });

      const created = res.notice;
      const newNotice: CommunityNotice = {
        ...noticeData,
        id: created.id,
        createdAt: created.created_at,
      };
      setNotices((prev) => [newNotice, ...prev]);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : "Failed to publish notice."
      );
    }
  };

  if (authChecking || !currentUser) {
    return <CommunityLoading />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar authAction="signOut" />

      <main className="flex-1 pb-20">
        <CommunityHeader
          buildingName={buildingName}
          location={location}
          neighborCount={neighborCount}
        />

        {errorBanner && (
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10 mb-5">
            <div className="rounded-2xl bg-[#fbe3da] text-[#9b3a1e] px-4 py-3 text-xs font-medium">
              {errorBanner}
            </div>
          </div>
        )}

        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 flex flex-col lg:flex-row gap-7 items-start">
          <CommunityChannelsSidebar
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectChannel={handleSelectChannel}
          />

          <CommunityChatView
            channel={activeChannel}
            messages={messages}
            onSendMessage={handleSendMessage}
          />

          <CommunityNoticeBoard
            notices={notices}
            onAddNotice={handleAddNotice}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
