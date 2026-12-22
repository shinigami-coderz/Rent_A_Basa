"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  CalendarPlus,
} from "lucide-react";
import type { PaymentMonthRecord } from "@/data/mockProfile";

interface ProfilePaymentHistoryProps {
  userRole?: "tenant" | "landlord" | "admin";
  tenantName?: string;
  paymentRecords: PaymentMonthRecord[];
  onOpenRecordPayment: (record: PaymentMonthRecord) => void;
  onOpenAdvancePayment?: () => void;
  onViewReceipt: (record: PaymentMonthRecord) => void;
  onConfirmPayment?: (record: PaymentMonthRecord) => Promise<void> | void;
  onDisputePayment?: (record: PaymentMonthRecord) => Promise<void> | void;
}

export function isMonthCrossedOrCurrent(dueDateStr: string): boolean {
  if (!dueDateStr || dueDateStr === "—") return true;
  const match = dueDateStr.match(/^(\d{4})-(\d{2})/);
  if (!match) return true;
  const dueYear = Number(match[1]);
  const dueMonth = Number(match[2]);
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return dueYear < curYear || (dueYear === curYear && dueMonth <= curMonth);
}

export function ProfilePaymentHistory({
  userRole = "tenant",
  tenantName,
  paymentRecords,
  onOpenRecordPayment,
  onOpenAdvancePayment,
  onViewReceipt,
  onConfirmPayment,
  onDisputePayment,
}: ProfilePaymentHistoryProps) {
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"accept" | "dispute" | null>(
    null
  );

  const isLandlord = userRole === "landlord";

  const futureUnpaidRecords = paymentRecords.filter(
    (r) =>
      (r.status === "upcoming" ||
        r.status === "overdue" ||
        r.status === "disputed") &&
      !isMonthCrossedOrCurrent(r.dueDate)
  );

  // Tenant sees crossed/current months + any already paid/pending/advance months.
  // Landlord sees ONLY months the tenant has paid/submitted (including Pending, Cash & Advance).
  const filteredRecords = isLandlord
    ? paymentRecords.filter(
        (r) =>
          r.status === "paid" ||
          r.status === "paid_late" ||
          r.status === "pending"
      )
    : paymentRecords.filter(
        (r) =>
          r.status === "paid" ||
          r.status === "paid_late" ||
          r.status === "pending" ||
          r.status === "disputed" ||
          isMonthCrossedOrCurrent(r.dueDate)
      );

  const displayedRecords = showFullHistory
    ? filteredRecords
    : filteredRecords.slice(0, 6);

  const handleConfirmClick = async (record: PaymentMonthRecord) => {
    if (!onConfirmPayment) return;
    setBusyPaymentId(record.id);
    setBusyAction("accept");
    try {
      await onConfirmPayment(record);
    } finally {
      setBusyPaymentId(null);
      setBusyAction(null);
    }
  };

  const handleDisputeClick = async (record: PaymentMonthRecord) => {
    if (!onDisputePayment) return;
    setBusyPaymentId(record.id);
    setBusyAction("dispute");
    try {
      await onDisputePayment(record);
    } finally {
      setBusyPaymentId(null);
      setBusyAction(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-[#e8e3d6] rounded-[32px] p-6 sm:p-10 shadow-[0_24px_60px_rgba(20,35,31,0.05)] text-left"
    >
      {/* Header & Advance Payment / Status Legend */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <div>
          <h3 className="font-serif font-semibold text-2xl sm:text-[26px] text-[#14231f]">
            {isLandlord && tenantName
              ? `Rent payments · ${tenantName}`
              : "Rent payments"}
          </h3>
          <p className="text-xs text-[#52625c] mt-1">
            {isLandlord
              ? "Accept tenant submissions to mark them Paid, or Dispute if details do not match."
              : "Submitted payments remain Pending until your landlord accepts them."}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {!isLandlord &&
            futureUnpaidRecords.length > 0 &&
            onOpenAdvancePayment && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenAdvancePayment}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#14231f] hover:bg-[#233832] text-[#f6f3ec] px-4 py-2 rounded-full transition-all shadow-xs cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#e0a030]" />
                Advance Payment
              </motion.button>
            )}

          <div className="flex items-center gap-4 text-xs sm:text-[13px] text-[#52625c]">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#0e6b57]" />
              <span>Paid</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#e0a030]" />
              <span>Pending</span>
            </div>
            {!isLandlord && (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-white border-2 border-dashed border-[#e0a030]" />
                  <span>Due</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-[#9b3a1e]" />
                  <span>Overdue</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-6 text-center text-sm text-[#52625c]">
          {isLandlord
            ? "This tenant has not recorded any rent payments yet."
            : paymentRecords.length === 0
              ? "No rent schedule yet. Monthly rent records are generated automatically once a rental agreement is locked."
              : "No months have reached their billing period yet. You can still pay early using Advance Payment above."}
        </div>
      ) : (
        <>
          {/* Compact Month Strip */}
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 mb-8">
            {filteredRecords.slice(0, 12).map((item) => {
              const isPaid =
                item.status === "paid" || item.status === "paid_late";
              const isPending = item.status === "pending";
              const isOverdue =
                item.status === "overdue" || item.status === "disputed";
              const isUpcoming = item.status === "upcoming";

              return (
                <div key={item.id} className="flex flex-col items-center">
                  <div
                    className={`w-full h-11 sm:h-12 rounded-xl flex items-center justify-center text-xs font-bold transition-transform hover:scale-105 cursor-default ${
                      isPaid
                        ? "bg-[#0e6b57] text-white shadow-2xs"
                        : isPending
                          ? "bg-[#e0a030] text-white shadow-2xs"
                          : isOverdue
                            ? "bg-[#9b3a1e] text-white shadow-2xs"
                            : "bg-white text-[#7a4e00] border-2 border-dashed border-[#e0a030]"
                    }`}
                  >
                    {isUpcoming
                      ? "·"
                      : isOverdue
                        ? "!"
                        : isPending
                          ? "…"
                          : "✓"}
                  </div>
                  <span className="text-[11px] sm:text-xs text-[#52625c] mt-2 font-medium">
                    {item.monthShort}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Payment List Rows */}
          <div className="flex flex-col divide-y divide-[#efeadd]">
            {displayedRecords.map((record) => {
              const isPaid = record.status === "paid";
              const isLate = record.status === "paid_late";
              const isPending = record.status === "pending";
              const isDisputed = record.status === "disputed";
              const isOverdue = record.status === "overdue";
              const isUpcoming = record.status === "upcoming";
              const canRecord =
                !isLandlord && (isUpcoming || isOverdue || isDisputed);
              const isBusy = busyPaymentId === record.id;

              return (
                <div
                  key={record.id}
                  className="py-4 sm:py-5 flex flex-wrap items-center justify-between gap-4 group"
                >
                  {/* Month & Date Info */}
                  <div className="min-w-[160px] sm:min-w-[190px]">
                    <div className="font-semibold text-base text-[#14231f] flex items-center gap-2 flex-wrap">
                      <span>{record.month}</span>
                      {record.isAdvance && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#e6f0ff] text-[#1d4ed8] px-2 py-0.5 rounded-full">
                          Advance
                        </span>
                      )}
                      {record.paymentMethod && (
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                            record.paymentMethod === "Cash"
                              ? "bg-[#fff4d9] text-[#8a5700]"
                              : "bg-[#f6f3ec] text-[#52625c]"
                          }`}
                        >
                          {record.paymentMethod}
                        </span>
                      )}
                    </div>
                    <div className="text-xs sm:text-[13px] text-[#52625c] mt-0.5">
                      {record.paidDate
                        ? `Submitted ${record.paidDate}`
                        : `Due ${record.dueDate}`}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="font-semibold text-base text-[#14231f] min-w-[90px]">
                    ৳ {record.amount.toLocaleString()}
                  </div>

                  {/* Status Badge */}
                  <div className="min-w-[115px]">
                    {isPaid && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] px-3 py-1 rounded-full">
                        Paid
                      </span>
                    )}
                    {isLate && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] px-3 py-1 rounded-full">
                        Paid (Late)
                      </span>
                    )}
                    {isPending && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#f1e4c8] text-[#7a4e00] px-3 py-1 rounded-full">
                        Pending
                      </span>
                    )}
                    {isDisputed && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#fbe3da] text-[#9b3a1e] px-3 py-1 rounded-full">
                        Disputed
                      </span>
                    )}
                    {isUpcoming && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#fff8e8] border border-[#f1e4c8] text-[#7a4e00] px-3 py-1 rounded-full">
                        Due
                      </span>
                    )}
                    {isOverdue && (
                      <span className="inline-flex items-center text-xs font-semibold bg-[#fbe3da] text-[#9b3a1e] px-3 py-1 rounded-full">
                        Overdue
                      </span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="min-w-[120px] text-right">
                    {canRecord ? (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onOpenRecordPayment(record)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#0e6b57] hover:bg-[#0b5a49] text-white px-4 py-2 rounded-full transition-all shadow-2xs cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        {isDisputed ? "Re-submit" : "Record payment"}
                      </motion.button>
                    ) : (
                      <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(record)}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#0e6b57] hover:text-[#0b5a49] hover:underline cursor-pointer transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Receipt
                        </button>
                        {onConfirmPayment && isPending && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmClick(record)}
                            className="text-xs font-semibold px-3 py-1 rounded-full bg-[#0e6b57] text-white hover:bg-[#0b5a49] disabled:opacity-60 cursor-pointer"
                          >
                            {isBusy && busyAction === "accept"
                              ? "Accepting..."
                              : "Accept"}
                          </button>
                        )}
                        {onDisputePayment && isPending && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDisputeClick(record)}
                            className="text-xs font-semibold px-3 py-1 rounded-full bg-[#fbe3da] text-[#9b3a1e] hover:bg-[#f7d2c4] disabled:opacity-60 cursor-pointer"
                          >
                            {isBusy && busyAction === "dispute"
                              ? "Disputing..."
                              : "Dispute"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredRecords.length > 6 && (
            <div className="pt-6 border-t border-[#efeadd] text-center">
              <button
                type="button"
                onClick={() => setShowFullHistory(!showFullHistory)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0e6b57] hover:text-[#0b5a49] transition-colors cursor-pointer"
              >
                <span>
                  {showFullHistory ? "Show less" : "View full history"}
                </span>
                {showFullHistory ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
