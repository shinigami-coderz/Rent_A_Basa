"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { FileText, ChevronDown, ChevronUp, PlusCircle } from "lucide-react";
import type { PaymentMonthRecord } from "@/data/mockProfile";

interface ProfilePaymentHistoryProps {
  paymentRecords: PaymentMonthRecord[];
  onOpenRecordPayment: (record: PaymentMonthRecord) => void;
  onViewReceipt: (record: PaymentMonthRecord) => void;
  onConfirmPayment?: (record: PaymentMonthRecord) => void;
  onDisputePayment?: (record: PaymentMonthRecord) => void;
}

export function ProfilePaymentHistory({
  paymentRecords,
  onOpenRecordPayment,
  onViewReceipt,
  onConfirmPayment,
  onDisputePayment,
}: ProfilePaymentHistoryProps) {
  const [showFullHistory, setShowFullHistory] = useState(false);

  const displayedRecords = showFullHistory
    ? paymentRecords
    : paymentRecords.slice(0, 5);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-[#e8e3d6] rounded-[32px] p-6 sm:p-10 shadow-[0_24px_60px_rgba(20,35,31,0.05)] text-left"
    >
      {/* Header & Status Legend */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <h3 className="font-serif font-semibold text-2xl sm:text-[26px] text-[#14231f]">
          Rent payments
        </h3>

        {/* Legend */}
        <div className="flex items-center gap-4 sm:gap-5 flex-wrap text-xs sm:text-[13px] text-[#52625c]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-[#0e6b57]" />
            <span>Paid</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-[#e0a030]" />
            <span>Paid late</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-white border-2 border-dashed border-[#e0a030]" />
            <span>Upcoming</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-[#9b3a1e]" />
            <span>Overdue</span>
          </div>
        </div>
      </div>

      {/* 12-Month Payment Strip (driven by real paymentRecords) */}
      {paymentRecords.length === 0 ? (
        <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-6 text-center text-sm text-[#52625c]">
          No rent schedule yet. Monthly rent records are generated automatically once a rental agreement is locked.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 mb-8">
            {paymentRecords.slice(0, 12).map((item) => {
              const isPaid = item.status === "paid";
              const isLate = item.status === "paid_late";
              const isOverdue = item.status === "overdue";
              const isUpcoming = item.status === "upcoming";

              return (
                <div key={item.id} className="flex flex-col items-center">
                  <div
                    className={`w-full h-11 sm:h-12 rounded-xl flex items-center justify-center text-xs font-bold transition-transform hover:scale-105 cursor-default ${
                      isPaid
                        ? "bg-[#0e6b57] text-white shadow-2xs"
                        : isLate
                          ? "bg-[#e0a030] text-white shadow-2xs"
                          : isOverdue
                            ? "bg-[#9b3a1e] text-white shadow-2xs"
                            : "bg-white text-[#7a4e00] border-2 border-dashed border-[#e0a030]"
                    }`}
                  >
                    {isUpcoming ? "·" : isOverdue ? "!" : "✓"}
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
          const isOverdue = record.status === "overdue";
          const isUpcoming = record.status === "upcoming";
          const canRecord = isUpcoming || isOverdue;

          return (
            <div
              key={record.id}
              className="py-4 sm:py-5 flex flex-wrap items-center justify-between gap-4 group"
            >
              {/* Month & Date Info */}
              <div className="min-w-[140px] sm:min-w-[170px]">
                <div className="font-semibold text-base text-[#14231f]">
                  {record.month}
                </div>
                <div className="text-xs sm:text-[13px] text-[#52625c] mt-0.5">
                  {record.paidDate || record.dueDate}
                </div>
              </div>

              {/* Amount */}
              <div className="font-semibold text-base text-[#14231f] min-w-[90px]">
                ৳ {record.amount.toLocaleString()}
              </div>

              {/* Status Badge */}
              <div className="min-w-[100px]">
                {isPaid && (
                  <span className="inline-flex items-center text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] px-3 py-1 rounded-full">
                    Paid
                  </span>
                )}
                {isLate && (
                  <span className="inline-flex items-center text-xs font-semibold bg-[#f1e4c8] text-[#7a4e00] px-3 py-1 rounded-full">
                    Paid late
                  </span>
                )}
                {isUpcoming && (
                  <span className="inline-flex items-center text-xs font-semibold bg-[#fff8e8] border border-[#f1e4c8] text-[#7a4e00] px-3 py-1 rounded-full">
                    Upcoming
                  </span>
                )}
                {isOverdue && (
                  <span className="inline-flex items-center text-xs font-semibold bg-[#fbe3da] text-[#9b3a1e] px-3 py-1 rounded-full">
                    Overdue
                  </span>
                )}
              </div>

              {/* Action Button */}
              <div className="min-w-[110px] text-right">
                {canRecord ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onOpenRecordPayment(record)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#0e6b57] hover:bg-[#0b5a49] text-white px-4 py-2 rounded-full transition-all shadow-2xs cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Record payment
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
                    {onConfirmPayment && (
                      <button
                        type="button"
                        onClick={() => onConfirmPayment(record)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#dcebe4] text-[#0b5a49] hover:bg-[#c8e0d4] cursor-pointer"
                      >
                        Confirm
                      </button>
                    )}
                    {onDisputePayment && (
                      <button
                        type="button"
                        onClick={() => onDisputePayment(record)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#fbe3da] text-[#9b3a1e] hover:bg-[#f7d2c4] cursor-pointer"
                      >
                        Dispute
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* View full history link */}
      {paymentRecords.length > 5 && (
        <div className="pt-6 border-t border-[#efeadd] text-center">
          <button
            type="button"
            onClick={() => setShowFullHistory(!showFullHistory)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0e6b57] hover:text-[#0b5a49] transition-colors cursor-pointer"
          >
            <span>{showFullHistory ? "Show less" : "View full history"}</span>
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
