"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck } from "lucide-react";
import { PaymentMonthRecord } from "@/data/mockProfile";

interface RecordPaymentDialogProps {
  isOpen: boolean;
  record: PaymentMonthRecord | null;
  onClose: () => void;
  onSaveRecord: (
    recordId: string,
    data: {
      method: "bKash" | "Nagad" | "Bank Transfer" | "Cash" | "Other";
      paidDate: string;
      txRef: string;
    }
  ) => Promise<void>;
}

export function RecordPaymentDialog({
  isOpen,
  record,
  onClose,
  onSaveRecord,
}: RecordPaymentDialogProps) {
  const [method, setMethod] = useState<"bKash" | "Nagad" | "Bank Transfer" | "Cash" | "Other">("bKash");
  const [paidDate, setPaidDate] = useState("Today, 10 Nov 2026");
  const [txRef, setTxRef] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !record) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await onSaveRecord(record.id, {
        method,
        paidDate: paidDate || "Paid 10 Nov",
        txRef: txRef || `TXN-${Date.now().toString().slice(-6)}`,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to record payment. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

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
          className="relative w-full max-w-lg bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                Record rent payment
              </h3>
              <p className="text-xs text-[#52625c] mt-0.5">
                {record.month} · ৳ {record.amount.toLocaleString()}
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

          {/* Records Notice */}
          <div className="bg-[#dcebe4]/60 border border-[#c9d9d1] rounded-2xl p-4 text-xs text-[#3b4a45] leading-relaxed mb-5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0e6b57] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#0e6b57]">Ledger Record Only:</strong>{" "}
              Rent_A_Basa never holds or moves money. Record your direct
              transaction details here to generate a mutually agreed receipt.
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Payment Method */}
            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-2">
                Payment method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(["bKash", "Nagad", "Bank Transfer", "Cash", "Other"] as const).map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`text-xs font-semibold py-2.5 px-3 rounded-xl border transition-all text-center cursor-pointer ${
                        method === m
                          ? "bg-[#0e6b57] text-white border-[#0e6b57] shadow-xs"
                          : "border-[#e1dbc9] bg-white text-[#14231f] hover:bg-[#f6f3ec]"
                      }`}
                    >
                      {m}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Paid Date */}
            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Payment date
              </label>
              <input
                type="text"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
              />
            </div>

            {/* Transaction Reference / Voucher */}
            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Transaction ID / voucher ref
              </label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="e.g. BK91A72F04 or Bank Deposit Slip #41"
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
              />
            </div>

            {errorMessage && (
              <div className="text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
                {errorMessage}
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 mt-1 border-t border-[#efeadd]">
              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-[#e1dbc9] text-sm font-semibold text-[#52625c] hover:bg-[#f6f3ec] transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <motion.button
                type="submit"
                disabled={isSaving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold transition-all shadow-sm disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save record to ledger"}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
