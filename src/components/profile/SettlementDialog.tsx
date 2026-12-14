"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Download, CheckCircle2, AlertTriangle } from "lucide-react";
import { profileService } from "@/services/profileService";

interface SettlementDialogProps {
  isOpen: boolean;
  agreementId: string | null;
  onClose: () => void;
}

interface ProposalItem {
  id: string;
  description?: string;
  amount_bdt?: string | number;
  status?: string;
}

export function SettlementDialog({
  isOpen,
  agreementId,
  onClose,
}: SettlementDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalItem | null>(null);
  const [settlementId, setSettlementId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !agreementId) return;
    let isMounted = true;
    setLoading(true);
    setError(null);
    profileService
      .loadSettlement(agreementId)
      .then((res) => {
        if (!isMounted) return;
        setProposal((res.proposal as ProposalItem | null) || null);
        setSettlementId(res.settlement?.id || null);
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load settlement."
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

  const handleRespond = async (response: "agreed" | "disputed") => {
    if (!proposal?.id) return;
    setError(null);
    try {
      await profileService.respondToDeduction(proposal.id, response);
      setProposal((prev) => (prev ? { ...prev, status: response } : prev));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit response."
      );
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-lg bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
        >
          <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                Move-out Deposit Settlement
              </h3>
              <p className="text-xs text-[#52625c] mt-0.5">
                {agreementId
                  ? `Agreement #${agreementId.slice(0, 8)} · Evidence-Backed Accounting`
                  : "No active agreement"}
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

          {error && (
            <div className="mb-4 text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
              {error}
            </div>
          )}

          {loading ? (
            <p className="text-xs text-[#52625c] py-6 text-center">
              Loading settlement details...
            </p>
          ) : !proposal && !settlementId ? (
            <p className="text-xs text-[#52625c] py-6 text-center">
              No move-out deduction proposals or final settlement recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {proposal && (
                <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#52625c]">
                      Proposed Deduction
                    </span>
                    <span className="text-xs font-semibold text-[#0e6b57]">
                      {proposal.status || "pending"}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#14231f]">
                    {proposal.description || "Move-out deduction proposal"}
                  </p>
                  {proposal.amount_bdt !== undefined && (
                    <p className="text-sm font-bold text-[#14231f] mt-1">
                      ৳ {Number(proposal.amount_bdt).toLocaleString()}
                    </p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => handleRespond("agreed")}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#0e6b57] text-white hover:bg-[#0b5a49] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Agree
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond("disputed")}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#fbe3da] text-[#9b3a1e] hover:bg-[#f7d2c4] cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Dispute
                    </button>
                  </div>
                </div>
              )}

              {settlementId && (
                <a
                  href={profileService.getSettlementPdfUrl(settlementId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold hover:bg-[#233832] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Settlement Certificate PDF
                </a>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
