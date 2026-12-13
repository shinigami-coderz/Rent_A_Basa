"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2 } from "lucide-react";
import { profileService } from "@/services/profileService";

interface ConditionLogDialogProps {
  isOpen: boolean;
  agreementId?: string | null;
  blockchainHash?: string | null;
  onClose: () => void;
}

interface ConditionRoomItem {
  id: string;
  title: string;
  notes: string;
  photoCount: number;
  image: string;
  status: string;
  isConfirmed: boolean;
}

export function ConditionLogDialog({
  isOpen,
  agreementId,
  blockchainHash,
  onClose,
}: ConditionLogDialogProps) {
  const [rooms, setRooms] = useState<ConditionRoomItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !agreementId) {
      setRooms([]);
      return;
    }
    let isMounted = true;
    setLoading(true);
    setError(null);
    profileService
      .loadConditionLogs(agreementId)
      .then((logs) => {
        if (!isMounted) return;
        setRooms(
          logs.map((l) => ({
            id: l.id,
            title: `${l.room_area} (${l.item_condition})`,
            notes: l.notes || "No additional notes.",
            photoCount: l.photo_urls?.length || 0,
            image:
              l.photo_urls?.[0] ||
              "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80",
            status: l.is_confirmed
              ? "Confirmed by Landlord & Tenant"
              : "Awaiting confirmation",
            isConfirmed: Boolean(l.is_confirmed),
          }))
        );
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load condition logs."
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isOpen, agreementId]);

  const handleConfirmLog = async (logId: string) => {
    try {
      await profileService.confirmConditionLog(logId);
      setRooms((prev) =>
        prev.map((r) =>
          r.id === logId
            ? {
                ...r,
                isConfirmed: true,
                status: "Confirmed by Landlord & Tenant",
              }
            : r
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to confirm condition log."
      );
    }
  };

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
                {agreementId
                  ? `Agreement #${agreementId.slice(0, 8)} · Room Inspection Evidence`
                  : "No active agreement selected"}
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
          {error && (
            <div className="mb-4 text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
              {error}
            </div>
          )}
          <div className="flex flex-col gap-4 mb-6">
            {loading ? (
              <p className="text-xs text-[#52625c] py-4 text-center">
                Loading condition logs...
              </p>
            ) : rooms.length === 0 ? (
              <p className="text-xs text-[#52625c] py-4 text-center">
                No condition logs recorded for this agreement yet.
              </p>
            ) : (
              rooms.map((room) => (
                <div
                  key={room.id}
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
                        {room.isConfirmed ? "Signed" : "Pending"}
                      </span>
                    </div>
                    <p className="text-xs text-[#52625c] leading-relaxed mb-1.5">
                      {room.notes}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#52625c]/70 font-mono">
                        {room.status}
                      </span>
                      {!room.isConfirmed && (
                        <button
                          type="button"
                          onClick={() => handleConfirmLog(room.id)}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#0e6b57] text-white hover:bg-[#0b5a49] cursor-pointer"
                        >
                          Confirm Log
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Anchor banner */}
          {agreementId && blockchainHash && blockchainHash !== "—" ? (
            <div className="p-4 rounded-2xl bg-[#efeadd]/60 border border-[#e1dbc9] text-xs font-mono text-[#52625c] flex items-center justify-between">
              <span className="truncate">
                Blockchain Record: {blockchainHash}
              </span>
              <span className="shrink-0 text-[#0e6b57] font-sans font-semibold ml-2">
                anchored on-chain
              </span>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] text-xs text-[#52625c]">
              Not anchored on-chain yet. Condition logs anchor once an agreement is finalized.
            </div>
          )}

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
