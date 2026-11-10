"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2 } from "lucide-react";
import { mockListings } from "@/data/mockData";

interface ConditionLogDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConditionLogDialog({ isOpen, onClose }: ConditionLogDialogProps) {
  const property = mockListings[0]; // Sunlit 3-bed in Dhanmondi

  const rooms = [
    {
      title: "Living Room",
      notes: "Walls painted eggshell white, zero cracks. AC remote verified functional.",
      photoCount: 4,
      image: property?.images?.[0] || "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80",
      status: "Confirmed by Landlord & Tenant",
    },
    {
      title: "Kitchen",
      notes: "Gas burner spark working. Minor tap leak noted on Day 1; landlord scheduled washer fix.",
      photoCount: 3,
      image: property?.images?.[1] || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80",
      status: "Confirmed by Landlord & Tenant",
    },
    {
      title: "Master Bedroom & Balcony",
      notes: "Tiles clean, wardrobe mirrors scratch-free, sliding door lock functional.",
      photoCount: 3,
      image: property?.images?.[2] || "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80",
      status: "Confirmed by Landlord & Tenant",
    },
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                  Move-in Condition Audit
                </h3>
                <span className="text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] px-2.5 py-0.5 rounded-full">
                  Locked
                </span>
              </div>
              <p className="text-xs text-[#52625c] mt-0.5">
                {property.title} · Road 5, Dhanmondi, Dhaka
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Rooms List */}
          <div className="flex flex-col gap-4 mb-6">
            {rooms.map((room) => (
              <div
                key={room.title}
                className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] flex gap-4 items-start"
              >
                <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-black/10">
                  <img
                    src={room.image}
                    alt={room.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1 rounded-sm font-mono">
                    📸 {room.photoCount}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-semibold text-sm text-[#14231f]">
                      {room.title}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b5a49]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Signed
                    </span>
                  </div>
                  <p className="text-xs text-[#52625c] leading-relaxed mb-1.5">
                    {room.notes}
                  </p>
                  <div className="text-[10px] text-[#52625c]/70 font-mono">
                    SHA-256 Photo Evidence Locked on 12 Jun 2025
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Anchor banner */}
          <div className="p-4 rounded-2xl bg-[#efeadd]/60 border border-[#e1dbc9] text-xs font-mono text-[#52625c] flex items-center justify-between">
            <span className="truncate">
              Blockchain Record: 0x9f3a8b27c61e44f8d910a34b22c71e89a42d13bc
            </span>
            <span className="shrink-0 text-[#0e6b57] font-sans font-semibold ml-2">
              anchored on-chain
            </span>
          </div>

          <div className="pt-4 mt-4 border-t border-[#efeadd] text-right">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] hover:bg-[#233832] text-sm font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
