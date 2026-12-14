"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, Printer } from "lucide-react";
import { PaymentMonthRecord, UserProfile, TenancyDetails } from "@/data/mockProfile";

interface ReceiptDialogProps {
  isOpen: boolean;
  record: PaymentMonthRecord | null;
  profile: UserProfile;
  tenancy: TenancyDetails;
  onClose: () => void;
}

export function ReceiptDialog({
  isOpen,
  record,
  profile,
  tenancy,
  onClose,
}: ReceiptDialogProps) {
  if (!isOpen || !record) return null;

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
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg font-semibold text-[#0e6b57]">
                Rent_A_Basa
              </span>
              <span className="text-xs text-[#52625c]">· Official Receipt</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Receipt Card Content */}
          <div className="bg-[#f6f3ec] rounded-2xl p-6 border border-[#e1dbc9]/70 space-y-4 mb-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-xs text-[#52625c] uppercase tracking-wider font-semibold">
                  Tenancy Rent Receipt
                </div>
                <div className="font-serif text-xl font-semibold text-[#14231f] mt-0.5">
                  {record.month}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full ${
                  record.status === "pending"
                    ? "bg-[#f1e4c8] text-[#7a4e00]"
                    : "bg-[#dcebe4] text-[#0b5a49]"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {record.status === "pending" ? "Pending Confirmation" : "Confirmed"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#e8e3d6] text-xs">
              <div>
                <span className="text-[#52625c]">Tenant:</span>
                <div className="font-semibold text-sm text-[#14231f]">
                  {profile.name}
                </div>
              </div>
              <div>
                <span className="text-[#52625c]">Landlord:</span>
                <div className="font-semibold text-sm text-[#14231f]">
                  {profile.landlordName}
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-[#52625c]">Premises:</span>
                <div className="font-medium text-[#14231f]">
                  {tenancy.propertyTitle} · {profile.currentAddress}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e8e3d6] flex justify-between items-end">
              <div>
                <div className="text-xs text-[#52625c]">Amount Recorded</div>
                <div className="font-serif text-2xl font-bold text-[#0e6b57]">
                  ৳ {record.amount.toLocaleString()} BDT
                </div>
              </div>
              <div className="text-right text-xs text-[#52625c]">
                <div>Method: <strong>{record.paymentMethod || "bKash"}</strong></div>
                <div className="font-mono mt-0.5">Ref: {record.txReference || "BK91A72F04"}</div>
              </div>
            </div>

            {/* Fingerprint */}
            <div className="pt-3 border-t border-dashed border-[#e8e3d6] text-[11px] font-mono text-[#52625c] flex items-center justify-between">
              <span>Fingerprint: {record.receiptFingerprint || "0x4b72...89a1"}</span>
              <span className="text-[#0e6b57] font-sans font-semibold">anchored on-chain</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#e1dbc9] hover:bg-[#f6f3ec] text-sm font-semibold text-[#14231f] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#52625c]" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] hover:bg-[#233832] text-sm font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
