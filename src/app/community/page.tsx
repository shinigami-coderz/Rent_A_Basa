"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ArrowRight, Megaphone, X } from "lucide-react";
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
  type CommunityMemberAvatar,
  type UserCommunitySummary,
} from "@/services/communityService";
import { ApiError } from "@/lib/apiClient";
import CommunityLoading from "./loading";

export default function CommunityPage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [communities, setCommunities] = useState<UserCommunitySummary[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | undefined>(undefined);
  const [communityId, setCommunityId] = useState<string | null>(null);
  const [buildingName, setBuildingName] = useState("No Community Joined");
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [neighborCount, setNeighborCount] = useState(0);
  const [members, setMembers] = useState<CommunityMemberAvatar[]>([]);
  const [channels, setChannels] = useState<CommunityChannelItem[]>([]);
  const [activeChannelId, setActiveChannelId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notices, setNotices] = useState<CommunityNotice[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");
  const [broadcastCategory, setBroadcastCategory] = useState<
    "general" | "urgent" | "event"
  >("urgent");
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function initCommunity() {
      setLoadError(null);
      setErrorBanner(null);
      try {
        const overview = await communityService.loadCommunityOverview(selectedCommunityId);
        if (!isMounted) return;
        if (!overview.user) {
          router.replace("/login?next=/community");
          return;
        }
        setCurrentUser(overview.user);
        setCommunities(overview.communities);
        setCommunityId(overview.communityId);
        setBuildingName(overview.buildingName);
        setLocation(overview.location);
        setNeighborCount(overview.neighborCount);
        setMembers(overview.members);
        setChannels(overview.channels);
        setMessages([]);
        if (overview.channels.length > 0) {
          setActiveChannelId(overview.channels[0].id);
        } else {
          setActiveChannelId("");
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
  }, [router, retryTick, selectedCommunityId]);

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
    if (currentUser?.role !== "admin") {
      setErrorBanner("Only platform administrators can post official notices.");
      return false;
    }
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
        {!communityId ? (
          <div className="max-w-[760px] mx-auto px-6 sm:px-10 pt-14">
            <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 text-center shadow-[0_20px_50px_rgba(20,35,31,0.05)]">
              <div className="w-14 h-14 rounded-full bg-[#dcebe4] text-[#0e6b57] flex items-center justify-center mx-auto mb-5">
                <Building2 className="w-7 h-7" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#14231f] mb-3">
                No Apartment Community Yet
              </h1>
              <p className="text-sm sm:text-base text-[#52625c] leading-relaxed max-w-lg mx-auto mb-7">
                {currentUser.role === "landlord"
                  ? "Publish a property listing or finalize a tenancy agreement to automatically create your apartment's community and post notices for your residents."
                  : "You will automatically join your apartment's dedicated community once you rent an apartment and finalize your rental agreement."}
              </p>
              <Link
                href="/listings"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold transition-colors"
              >
                <span>
                  {currentUser.role === "landlord"
                    ? "Go to Listings"
                    : "Browse Apartments"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <CommunityHeader
              buildingName={buildingName}
              location={location}
              neighborCount={neighborCount}
              members={members}
            />

            {(communities.length > 1 || currentUser.role === "admin") && (
              <div className="max-w-[1240px] mx-auto px-6 sm:px-10 mb-5 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#52625c] mr-1">
                    {currentUser.role === "admin" ? "All Communities:" : "Apartment:"}
                  </span>
                  {communities.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCommunityId(c.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        c.id === communityId
                          ? "bg-[#14231f] text-[#f6f3ec]"
                          : "bg-white border border-[#e8e3d6] text-[#14231f] hover:bg-[#efeadd]"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                {currentUser.role === "admin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorBanner(null);
                      setIsBroadcastOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e0a030] hover:bg-[#eca939] text-[#14231f] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    Broadcast to All Communities
                  </button>
                )}
              </div>
            )}

            {successBanner && (
              <div className="max-w-[1240px] mx-auto px-6 sm:px-10 mb-5">
                <div className="rounded-2xl bg-[#dcebe4] text-[#0b5a49] px-4 py-3 text-xs font-medium flex items-center justify-between">
                  <span>{successBanner}</span>
                  <button
                    type="button"
                    onClick={() => setSuccessBanner(null)}
                    className="font-semibold underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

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
                canSendMessage={
                  currentUser.role !== "admin" &&
                  !(
                    activeChannel.name.toLowerCase().includes("notice") &&
                    currentUser.role !== "landlord"
                  )
                }
                readOnlyReason={
                  currentUser.role === "admin"
                    ? "Platform administrators cannot post chat messages in communities. Use the Notice Board or Broadcast to All Communities."
                    : undefined
                }
                onSendMessage={handleSendMessage}
              />

              <CommunityNoticeBoard
                notices={notices}
                canPostNotice={currentUser.role === "admin"}
                onAddNotice={handleAddNotice}
              />
            </div>

            {isBroadcastOpen && currentUser.role === "admin" && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  onClick={() => setIsBroadcastOpen(false)}
                  className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                />
                <div className="relative w-full max-w-lg bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left">
                  <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#fff4d9] text-[#8a5700] flex items-center justify-center">
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-xl font-bold text-[#14231f]">
                          Broadcast to All Communities
                        </h3>
                        <p className="text-xs text-[#52625c]">
                          Publish an official announcement across all {communities.length} communities
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsBroadcastOpen(false)}
                      className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!broadcastTitle.trim() || !broadcastBody.trim() || isBroadcasting) {
                        return;
                      }
                      setIsBroadcasting(true);
                      setErrorBanner(null);
                      try {
                        const res = await communityService.broadcastNotice({
                          title: broadcastTitle.trim(),
                          content: broadcastBody.trim(),
                          category: broadcastCategory,
                          isPinned: true,
                        });
                        setIsBroadcastOpen(false);
                        setBroadcastTitle("");
                        setBroadcastBody("");
                        setBroadcastCategory("urgent");
                        setSuccessBanner(
                          `Broadcast notice published to ${res.count} ${res.count === 1 ? "community" : "communities"}.`
                        );
                        setRetryTick((t) => t + 1);
                      } catch (err) {
                        setErrorBanner(
                          err instanceof Error
                            ? err.message
                            : "Failed to broadcast notice."
                        );
                      } finally {
                        setIsBroadcasting(false);
                      }
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5">
                        Category
                      </label>
                      <div className="flex gap-2">
                        {(["urgent", "general", "event"] as const).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setBroadcastCategory(cat)}
                            className={`flex-1 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                              broadcastCategory === cat
                                ? "bg-[#0e6b57] text-white border-[#0e6b57]"
                                : "bg-[#f6f3ec] text-[#14231f] border-[#e8e3d6]"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5">
                        Broadcast Title
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder="e.g. Scheduled Platform Maintenance Notice"
                        className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none text-[#14231f]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5">
                        Message Body
                      </label>
                      <textarea
                        required
                        minLength={5}
                        rows={4}
                        value={broadcastBody}
                        onChange={(e) => setBroadcastBody(e.target.value)}
                        placeholder="Write the broadcast announcement for all apartment communities..."
                        className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none text-[#14231f]"
                      />
                    </div>

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-[#efeadd]">
                      <button
                        type="button"
                        onClick={() => setIsBroadcastOpen(false)}
                        className="px-5 py-2.5 rounded-full border border-[#e1dbc9] text-xs font-semibold text-[#14231f] hover:bg-[#f6f3ec] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isBroadcasting}
                        className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        {isBroadcasting ? "Broadcasting..." : "Publish Broadcast"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
