"use client";

import React, { useEffect, useRef, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { communityService } from "@/services/communityService";

interface BroadcastNoticeDialogProps {
  isOpen: boolean;
  communityCount: number;
  onClose: () => void;
  onPublished: (count: number) => void;
  onError: (message: string) => void;
}

export function BroadcastNoticeDialog({
  isOpen,
  communityCount,
  onClose,
  onPublished,
  onError,
}: BroadcastNoticeDialogProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<"general" | "urgent" | "event">(
    "urgent"
  );
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || isBroadcasting) return;
    setSubmitError(null);
    setIsBroadcasting(true);
    try {
      const res = await communityService.broadcastNotice({
        title: title.trim(),
        content: body.trim(),
        category,
        isPinned: true,
      });
      setTitle("");
      setBody("");
      setCategory("urgent");
      onPublished(res.count);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to broadcast notice.";
      setSubmitError(msg);
      onError(msg);
    } finally {
      setIsBroadcasting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="broadcast-dialog-title"
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#fff4d9] text-[#8a5700] flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="broadcast-dialog-title"
                className="font-serif text-xl font-bold text-[#14231f]"
              >
                Broadcast to All Communities
              </h3>
              <p className="text-xs text-[#52625c]">
                Publish an official announcement across all {communityCount}{" "}
                communities
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close broadcast dialog"
            onClick={onClose}
            className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-xl bg-[#fbe3da] text-[#9b3a1e] px-3.5 py-2.5 text-xs font-medium"
            >
              {submitError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5">
              Category
            </label>
            <div className="flex gap-2">
              {(["urgent", "general", "event"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                    category === cat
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
            <label
              htmlFor="broadcast-title-input"
              className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5"
            >
              Broadcast Title
            </label>
            <input
              id="broadcast-title-input"
              ref={titleInputRef}
              type="text"
              required
              minLength={3}
              maxLength={243}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled Platform Maintenance Notice"
              className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none text-[#14231f]"
            />
          </div>

          <div>
            <label
              htmlFor="broadcast-body-input"
              className="block text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-1.5"
            >
              Message Body
            </label>
            <textarea
              id="broadcast-body-input"
              required
              minLength={5}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the broadcast announcement for all apartment communities..."
              className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none text-[#14231f]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#efeadd]">
            <button
              type="button"
              onClick={onClose}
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
  );
}
