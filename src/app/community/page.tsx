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
import type { AuthUser } from "@/services/authService";
import {
  communityService,
  type CommunityChannelItem,
} from "@/services/communityService";
import { ApiError } from "@/lib/apiClient";
import CommunityLoading from "./loading";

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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function initCommunity() {
      setLoadError(null);
      setErrorBanner(null);
      try {
        const overview = await communityService.loadCommunityOverview();
        if (!isMounted) return;
        if (!overview.user) {
          router.replace("/login?next=/community");
          return;
        }
        setCurrentUser(overview.user);
        setCommunityId(overview.communityId);
        setBuildingName(overview.buildingName);
        setLocation(overview.location);
        setNeighborCount(overview.neighborCount);
        setChannels(overview.channels);
        if (overview.channels.length > 0) {
          setActiveChannelId(overview.channels[0].id);
        }
        setNotices(overview.notices);
      } catch (err) {
        if (isMounted) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : "Failed to load community data. Please try again."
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
  }, [router, retryTick]);

  useEffect(() => {
    if (!activeChannelId) return;
    let isMounted = true;
    async function loadMessages() {
      try {
        const history = await communityService.loadChannelMessages(
          activeChannelId,
          currentUser?.id
        );
        if (isMounted) {
          setMessages((prev) => {
            const historyIds = new Set(history.map((m) => m.id));
            const preserved = prev.filter((m) => !historyIds.has(m.id));
            return [...history, ...preserved];
          });
        }
      } catch (err) {
        if (isMounted) {
          setErrorBanner(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
              ? err.message
              : "Failed to load channel messages."
          );
        }
      }
    }
    loadMessages();
    return () => {
      isMounted = false;
    };
  }, [activeChannelId, currentUser?.id]);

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

  const handleSendMessage = async (
    channelId: string,
    content: string
  ): Promise<boolean> => {
    if (!currentUser) return false;
    setErrorBanner(null);
    try {
      const posted = await communityService.sendMessage(
        channelId,
        content,
        currentUser
      );
      setMessages((prev) =>
        prev.some((m) => m.id === posted.id) ? prev : [...prev, posted]
      );
      return true;
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to send message."
      );
      return false;
    }
  };

  const handleAddNotice = async (
    noticeData: Omit<CommunityNotice, "id" | "createdAt">
  ): Promise<boolean> => {
    if (!communityId) {
      setErrorBanner("Join or select a community before posting a notice.");
      return false;
    }
    setErrorBanner(null);
    try {
      const created = await communityService.publishNotice(
        communityId,
        noticeData
      );
      setNotices((prev) => [created, ...prev]);
      return true;
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to publish notice."
      );
      return false;
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-16 pb-20 flex-1 flex flex-col items-center text-center">
          <div className="rounded-3xl bg-[#fbe3da] text-[#9b3a1e] p-6 max-w-md w-full">
            <p className="text-sm font-medium mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setAuthChecking(true);
                setRetryTick((t) => t + 1);
              }}
              className="px-5 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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
