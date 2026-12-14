"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck, CalendarPlus } from "lucide-react";
import { PaymentMonthRecord } from "@/data/mockProfile";

interface RecordPaymentDialogProps {
  isOpen: boolean;
  record: PaymentMonthRecord | null;
  advanceOptions?: PaymentMonthRecord[];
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
  advanceOptions = [],
  onClose,
  onSaveRecord,
}: RecordPaymentDialogProps) {
  const [selectedAdvanceId, setSelectedAdvanceId] = useState<string>("");
  const [method, setMethod] = useState<
    "bKash" | "Nagad" | "Bank Transfer" | "Cash" | "Other"
  >("bKash");
  const [paidDate, setPaidDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [txRef, setTxRef] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isAdvanceMode = !record && advanceOptions.length > 0;
  const activeRecord =
    record ??
    advanceOptions.find((opt) => opt.id === selectedAdvanceId) ??
    advanceOptions[0] ??
    null;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setTxRef("");
    setPaidDate(new Date().toISOString().slice(0, 10));
    if (!record && advanceOptions.length > 0) {
      setSelectedAdvanceId(advanceOptions[0].id);
    }
  }, [isOpen, record, advanceOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !activeRecord) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await onSaveRecord(activeRecord.id, {
        method,
        paidDate: paidDate || new Date().toISOString().slice(0, 10),
        txRef:
          txRef.trim() ||
          `${method === "Cash" ? "CASH" : "TXN"}-${Date.now().toString().slice(-6)}`,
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
          className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <h3 className="font-serif font-semibold text-xl text-[#14231f] flex items-center gap-2">
                {isAdvanceMode && (
                  <CalendarPlus className="w-5 h-5 text-[#0e6b57]" />
                )}
                {isAdvanceMode ? "Record advance payment" : "Record rent payment"}
              </h3>
              <p className="text-xs text-[#52625c] mt-0.5">
                {activeRecord.month} · ৳ {activeRecord.amount.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-[#dcebe4]/60 border border-[#c9d9d1] rounded-2xl p-4 text-xs text-[#3b4a45] leading-relaxed mb-5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0e6b57] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#0e6b57]">Ledger Record Only:</strong>{" "}
              Rent_A_Basa never holds or moves money. Record your direct
              transaction (including Cash or Advance payment) here for landlord
              confirmation.
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isAdvanceMode && (
              <div>
                <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                  Select future month
                </label>
                <select
                  value={activeRecord.id}
                  onChange={(e) => setSelectedAdvanceId(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
                >
                  {advanceOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.month} — ৳ {opt.amount.toLocaleString()} (Due{" "}
                      {opt.dueDate})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-2">
                Payment method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  ["bKash", "Nagad", "Bank Transfer", "Cash", "Other"] as const
                ).map((m) => (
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
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Payment date
              </label>
              <input
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Transaction ID / cash voucher ref
              </label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder={
                  method === "Cash"
                    ? "e.g. Cash handed to landlord / Receipt #12"
                    : "e.g. BK91A72F04 or Bank Deposit Slip #41"
                }
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
              />
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-[#fbe3da] text-[#9b3a1e] px-3.5 py-2.5 text-xs font-medium">
                {errorMessage}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-[#efeadd] mt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="px-5 py-2.5 rounded-full text-sm font-medium text-[#52625c] hover:bg-[#f6f3ec] transition-colors cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#0e6b57] hover:bg-[#0b5a49] text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSaving
                  ? "Saving..."
                  : isAdvanceMode
                    ? "Record Advance Payment"
                    : "Save Payment Record"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
