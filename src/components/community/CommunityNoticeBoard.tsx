"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Pin,
  PlusCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Megaphone,
} from "lucide-react";
import { CommunityNotice } from "@/data/mockCommunity";

interface CommunityNoticeBoardProps {
  notices: CommunityNotice[];
  canPostNotice?: boolean;
  onOpenBroadcast?: () => void;
  onAddNotice: (
    notice: Omit<CommunityNotice, "id" | "createdAt">
  ) => Promise<boolean> | void;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function isWithinLast24Hours(notice: CommunityNotice, nowMs: number): boolean {
  if (!notice.createdAt) return true;
  const parsed = new Date(notice.createdAt).getTime();
  if (Number.isNaN(parsed)) return true;
  return nowMs - parsed <= TWENTY_FOUR_HOURS_MS;
}

export function CommunityNoticeBoard({
  notices,
  canPostNotice = false,
  onOpenBroadcast,
  onAddNotice,
}: CommunityNoticeBoardProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<"general" | "urgent" | "event">(
    "general"
  );
  const [isPublishing, setIsPublishing] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [activeTab, setActiveTab] = useState<"recent" | "older">("recent");
  const [showOlderExpanded, setShowOlderExpanded] = useState(false);
  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const recentNotices = notices.filter((n) => isWithinLast24Hours(n, nowMs));
  const olderNotices = notices.filter((n) => !isWithinLast24Hours(n, nowMs));

  const displayedNotices =
    activeTab === "older"
      ? olderNotices
      : showOlderExpanded
        ? [...recentNotices, ...olderNotices]
        : recentNotices;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || isPublishing) return;

    setIsPublishing(true);
    try {
      const ok = await onAddNotice({
        title: title.trim(),
        content: content.trim(),
        category,
        isPinned: category === "urgent",
        postedBy: "Platform Admin",
        postedRole: "Admin",
        postedAt: "Just now",
      });

      if (ok !== false) {
        setTitle("");
        setContent("");
        setCategory("general");
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 3000);
      }
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <aside className="w-full lg:w-[330px] shrink-0 flex flex-col gap-5">
      {/* Admin Broadcast Trigger (top of right-side Notice Board column) */}
      {onOpenBroadcast && (
        <button
          type="button"
          onClick={onOpenBroadcast}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#e0a030] hover:bg-[#eca939] text-[#14231f] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Megaphone className="w-4 h-4" />
          Broadcast to All Communities
        </button>
      )}

      {/* Notice Board Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-semibold text-[#14231f]">
          <Bell className="w-5 h-5 text-[#7a4e00]" />
          <span>Notice board</span>
        </div>
        <span className="text-xs font-semibold text-[#52625c] bg-white border border-[#e1dbc9] px-2.5 py-0.5 rounded-full shadow-2xs">
          {notices.length} active
        </span>
      </div>

      {/* Post a Notice Form Card (Admin only — collapsed initially, expands on click) */}
      {canPostNotice && (
        <div className="bg-[#14231f] text-[#f6f3ec] rounded-[24px] p-5 sm:p-6 flex flex-col gap-4 shadow-sm text-left">
          <button
            type="button"
            aria-expanded={isFormExpanded}
            onClick={() => setIsFormExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#e0a030] shrink-0" />
              <h3 className="font-serif text-lg font-semibold text-[#f6f3ec]">
                Post a notice
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold bg-[#e0a030] text-[#14231f] px-2.5 py-0.5 rounded-full">
                Admin only
              </span>
              {isFormExpanded ? (
                <ChevronUp className="w-4 h-4 text-[#b9c7c1]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#b9c7c1]" />
              )}
            </div>
          </button>

          <AnimatePresence initial={false}>
            {isFormExpanded && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="flex flex-col gap-3 overflow-hidden"
              >
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Notice Title"
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#2a3f38] bg-[#1a2d28] text-[#f6f3ec] placeholder-[#b9c7c1]/60 focus:outline-none focus:border-[#9cc2b3] transition-colors"
                />

                <textarea
                  required
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write official notice details for residents..."
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#2a3f38] bg-[#1a2d28] text-[#f6f3ec] placeholder-[#b9c7c1]/60 focus:outline-none focus:border-[#9cc2b3] resize-none transition-colors"
                />

                {/* Category Chips */}
                <div className="flex items-center gap-2 pt-1">
                  {(["general", "urgent", "event"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize transition-all cursor-pointer ${
                        category === cat
                          ? "bg-[#0e6b57] text-white shadow-xs"
                          : "border border-[#2a3f38] text-[#b9c7c1] hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <motion.button
                  type="submit"
                  disabled={isPublishing}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="mt-2 w-full py-3 rounded-full bg-white text-[#14231f] hover:bg-[#f6f3ec] font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4 text-[#0e6b57]" />
                  {isPublishing ? "Posting..." : "Post notice"}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showSuccessToast && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="text-xs text-[#9cc2b3] bg-[#233831] p-2.5 rounded-xl flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#9cc2b3]" />
                <span>Notice published to the Notice Board!</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Recent (24h) / Older (>24h) Tabs */}
      <div className="flex items-center gap-2 bg-white border border-[#e8e3d6] rounded-full p-1">
        <button
          type="button"
          onClick={() => setActiveTab("recent")}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "recent"
              ? "bg-[#0e6b57] text-white"
              : "text-[#52625c] hover:text-[#14231f]"
          }`}
        >
          Recent 24h ({recentNotices.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("older")}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "older"
              ? "bg-[#0e6b57] text-white"
              : "text-[#52625c] hover:text-[#14231f]"
          }`}
        >
          Older ({olderNotices.length})
        </button>
      </div>

      {/* Notices Stream */}
      <div className="flex flex-col gap-4">
        {displayedNotices.length === 0 ? (
          <div className="rounded-[24px] bg-white border border-[#e8e3d6] p-6 text-center text-xs text-[#52625c]">
            {activeTab === "recent"
              ? "No notices posted in the last 24 hours."
              : "No older archived notices yet."}
          </div>
        ) : (
          displayedNotices.map((notice) => {
            const isUrgent = notice.category === "urgent";

            return (
              <motion.div
                key={notice.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className={`rounded-[24px] p-5 sm:p-6 transition-all text-left shadow-2xs border ${
                  isUrgent
                    ? "bg-[#fff8e8] border-[#f1e4c8]"
                    : "bg-white border-[#e8e3d6]"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  {isUrgent ? (
                    <span className="text-[11px] font-semibold bg-[#fbe3da] text-[#9b3a1e] px-2.5 py-0.5 rounded-full">
                      Urgent
                    </span>
                  ) : notice.category === "event" ? (
                    <span className="text-[11px] font-semibold bg-[#d6d0e0] text-[#14231f] px-2.5 py-0.5 rounded-full">
                      Event
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold bg-[#dcebe4] text-[#0b5a49] px-2.5 py-0.5 rounded-full">
                      General
                    </span>
                  )}

                  {notice.isPinned && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7a4e00]">
                      <Pin className="w-3.5 h-3.5" />
                      Pinned
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-lg font-semibold text-[#14231f] mb-1.5 leading-snug">
                  {notice.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-[#3b4a45] leading-relaxed mb-3">
                  {notice.content}
                </p>
                <div className="text-[11px] text-[#52625c]">
                  Posted by {notice.postedBy} · {notice.postedAt}
                </div>
              </motion.div>
            );
          })
        )}

        {/* Collapse/Expand >24h notices in Recent tab */}
        {activeTab === "recent" && olderNotices.length > 0 && (
          <button
            type="button"
            onClick={() => setShowOlderExpanded((prev) => !prev)}
            className="w-full py-2.5 px-4 rounded-full bg-white border border-[#e8e3d6] hover:bg-[#f6f3ec] text-xs font-semibold text-[#0e6b57] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {showOlderExpanded ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>Hide older notices</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>Show more ({olderNotices.length} older than 24h)</span>
              </>
            )}
          </button>
        )}
      </div>
    </aside>
  );
}
