"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Paperclip, Hash } from "lucide-react";
import { ChatMessage, CommunityChannel } from "@/data/mockCommunity";

interface CommunityChatViewProps {
  channel: CommunityChannel;
  messages: ChatMessage[];
  canSendMessage?: boolean;
  onSendMessage: (channelId: string, content: string) => Promise<boolean> | void;
}

export function CommunityChatView({
  channel,
  messages,
  canSendMessage = true,
  onSendMessage,
}: CommunityChatViewProps) {
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const channelMessages = messages.filter((m) => m.channelId === channel.id);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [channelMessages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    setIsSending(true);
    try {
      const ok = await onSendMessage(channel.id, inputText.trim());
      if (ok !== false) {
        setInputText("");
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 bg-white border border-[#e8e3d6] rounded-[32px] shadow-[0_24px_60px_rgba(20,35,31,0.05)] flex flex-col h-[740px] overflow-hidden">
      {/* Chat Channel Header */}
      <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-[#efeadd] bg-white shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#dcebe4] flex items-center justify-center text-[#0b5a49]">
            <Hash className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h2 className="font-serif font-semibold text-xl sm:text-2xl text-[#14231f]">
              {channel.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#52625c]">
              {channel.description}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-7 flex flex-col gap-5 bg-[#faf8f5]/40">
        {/* Date Divider */}
        <div className="flex items-center justify-center my-1">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] bg-[#efeadd]/60 px-3 py-1 rounded-full border border-[#e1dbc9]/60">
            Today
          </span>
        </div>

        {channelMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-[#52625c]">
            <Hash className="w-10 h-10 text-[#0e6b57]/40 mb-2" />
            <h3 className="font-semibold text-base text-[#14231f]">
              Welcome to #{channel.name}
            </h3>
            <p className="text-sm max-w-sm mt-1">
              This is the start of the #{channel.name} channel. Be the first to
              post a message to your neighbors!
            </p>
          </div>
        ) : (
          channelMessages.map((msg) => {
            if (msg.isSelf) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[70%]">
                    <div className="text-xs text-[#52625c] text-right mb-1.5 font-medium">
                      You · {msg.timestamp}
                    </div>
                    <div className="bg-[#0e6b57] text-white p-3.5 sm:p-4 rounded-[22px] rounded-br-[6px] text-sm sm:text-[15px] leading-relaxed shadow-xs">
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            }

            const isAdmin = msg.senderRole === "admin";
            const isLandlord = msg.senderRole === "landlord";

            return (
              <div key={msg.id} className="flex gap-3 sm:gap-3.5 items-start">
                {/* Neighbor Avatar */}
                <div
                  className={`w-10 h-10 rounded-full ${msg.avatarBg} text-[#14231f] flex items-center justify-center font-semibold text-xs sm:text-sm shrink-0 shadow-2xs`}
                >
                  {msg.senderInitials}
                </div>

                {/* Message Body */}
                <div className="max-w-[85%] sm:max-w-[72%]">
                  <div className="flex items-center gap-2 text-xs sm:text-[13px] mb-1.5 flex-wrap">
                    <strong className="text-sm text-[#14231f]">
                      {msg.senderName}
                    </strong>

                    {isAdmin && (
                      <span className="text-[11px] font-semibold bg-[#f1e4c8] text-[#7a4e00] px-2 py-0.5 rounded-full">
                        Admin
                      </span>
                    )}

                    {isLandlord && (
                      <span className="text-[11px] font-semibold bg-[#dcebe4] text-[#0b5a49] px-2 py-0.5 rounded-full">
                        Landlord
                      </span>
                    )}

                    <span className="text-[#52625c]">
                      {msg.senderFlat} · {msg.timestamp}
                    </span>
                  </div>

                  <div
                    className={`p-3.5 sm:p-4 rounded-[22px] rounded-bl-[6px] text-sm sm:text-[15px] leading-relaxed ${
                      isAdmin
                        ? "bg-[#fff8e8] border border-[#f1e4c8] text-[#14231f]"
                        : "bg-[#f6f3ec] text-[#14231f]"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      {canSendMessage ? (
        <form
          onSubmit={handleSend}
          className="p-4 sm:p-5 border-t border-[#efeadd] bg-white flex items-center gap-2.5 shrink-0"
        >
          <button
            type="button"
            aria-label="Attach file"
            className="w-11 h-11 rounded-full border border-[#e1dbc9] bg-white hover:bg-[#f6f3ec] flex items-center justify-center text-[#52625c] transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <Paperclip className="w-5 h-5 stroke-[1.8]" />
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Write a message in #${channel.name}...`}
            className="flex-1 min-w-0 font-sans text-sm sm:text-base px-5 py-3 rounded-full border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/30 transition-all text-[#14231f]"
          />

          <motion.button
            type="submit"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={!inputText.trim()}
            aria-label="Send message"
            className="w-11 h-11 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-white transition-all cursor-pointer shrink-0 shadow-sm"
          >
            <Send className="w-4 h-4 -ml-0.5 stroke-[2]" />
          </motion.button>
        </form>
      ) : (
        <div className="p-4 sm:p-5 border-t border-[#efeadd] bg-[#f6f3ec] text-center text-xs sm:text-sm text-[#52625c] shrink-0">
          Only the apartment landlord can post in <strong>#{channel.name}</strong>. Use another channel to message residents.
        </div>
      )}
    </div>
  );
}
