'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Clock, Check } from 'lucide-react';
import { RentalAgreementState } from '@/types';

export interface AgreementSummaryCardProps {
  agreement: RentalAgreementState;
  isLocked: boolean;
  tenantSigned: boolean;
  isAcknowledged: boolean;
  onToggleAcknowledged: (checked: boolean) => void;
  isFinalizing: boolean;
  onFinalize: () => void;
  onSaveDraft: () => void;
  saveStatusMessage: string | null;
}

/**
 * AgreementSummaryCard Component
 * Matches Agreement.dc.html right aside:
 * 1. Dark Summary card (#14231f)
 * 2. White Finalize and lock card (#fff)
 */
export function AgreementSummaryCard({
  agreement,
  isLocked,
  tenantSigned,
  isAcknowledged,
  onToggleAcknowledged,
  isFinalizing,
  onFinalize,
  onSaveDraft,
  saveStatusMessage,
}: AgreementSummaryCardProps) {
  return (
    <aside className="w-full lg:w-[340px] shrink-0 sticky top-24 flex flex-col gap-5">
      {/* 1. Dark Summary Overview Card */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-[#14231f] text-[#f6f3ec] rounded-[32px] p-8 shadow-sm"
      >
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-serif text-[22px] font-semibold text-[#f6f3ec]">
            Summary
          </h3>
          <span className="text-[12px] font-semibold bg-[#f1e4c8] text-[#7a4e00] px-3 py-1 rounded-full">
            {isLocked ? 'Locked' : 'Draft'}
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Monthly rent</span>
          <span className="font-semibold text-right">
            ৳ {agreement.monthlyRent.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Deposit</span>
          <span className="font-semibold text-right">
            ৳ {agreement.securityDeposit.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Term</span>
          <span className="font-semibold text-right">
            {agreement.durationMonths} months
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Rent increase</span>
          <span className="font-semibold text-right">
            {agreement.incrementType === 'never'
              ? 'Never'
              : agreement.incrementType === 'fixed'
              ? `৳ ${Number(agreement.increaseAmount || 0).toLocaleString()} / ${agreement.repeatEveryMonths} mo`
              : `${agreement.increasePercentage}% / ${agreement.repeatEveryMonths} mo`}
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Notice period</span>
          <span className="font-semibold text-right">
            {agreement.noticePeriodDays} days
          </span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Conditions</span>
          <span className="font-semibold text-right">
            {agreement.conditions.filter((c) => c.required).length} required
          </span>
        </div>
      </motion.div>

      {/* 2. Finalize and lock Card */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.25 }}
        className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 shadow-sm"
      >
        <div className="flex items-center gap-3 mb-3.5">
          <Lock className="w-5 h-5 text-[#C98A1B]" />
          <h3 className="font-serif text-[20px] font-semibold text-[#14231f]">
            Finalize and lock
          </h3>
        </div>

        <p className="text-[14px] text-[#3b4a45] mb-5 leading-normal">
          Once both parties sign, the terms are locked and recorded on the blockchain. They cannot be edited afterward.
        </p>

        {/* Signature States */}
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex justify-between items-center text-[14px]">
            <span className="text-[#14231f]">Landlord</span>
            <span className="text-[#0b5a49] font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Signed
            </span>
          </div>
          <div className="flex justify-between items-center text-[14px]">
            <span className="text-[#14231f]">Tenant</span>
            <span
              className={`font-semibold flex items-center gap-1.5 ${
                tenantSigned ? 'text-[#0b5a49]' : 'text-[#8a5a00]'
              }`}
            >
              {tenantSigned ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Signed
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  Awaiting
                </>
              )}
            </span>
          </div>
        </div>

        {/* Acknowledgement Checkbox */}
        {!isLocked && (
          <div className="mb-5">
            <label
              htmlFor="ack-checkbox"
              className="flex items-start gap-3 text-[15px] text-[#14231f] cursor-pointer select-none leading-snug"
            >
              <input
                id="ack-checkbox"
                type="checkbox"
                checked={isAcknowledged}
                onChange={(e) => onToggleAcknowledged(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#0e6b57] mt-0.5 shrink-0 cursor-pointer rounded"
              />
              <span>I have read every term and understand it is final</span>
            </label>
          </div>
        )}

        {/* Finalize Button */}
        {!isLocked ? (
          <button
            type="button"
            disabled={isFinalizing}
            onClick={onFinalize}
            className="w-full text-center font-semibold text-[16px] bg-[#0e6b57] hover:bg-[#0b5a49] active:scale-98 text-white border-0 rounded-full py-4 px-6 cursor-pointer transition-all shadow-xs"
          >
            {isFinalizing ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Recording on-chain...
              </span>
            ) : (
              'Finalize agreement'
            )}
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full text-center font-semibold text-[16px] bg-[#14231f] text-white/90 border-0 rounded-full py-4 px-6 cursor-not-allowed opacity-90"
          >
            Locked & Immutable
          </button>
        )}

        {/* Save Draft Action */}
        {!isLocked && (
          <button
            type="button"
            onClick={onSaveDraft}
            className="w-full text-center font-semibold text-[14px] text-[#14231f] hover:text-[#0e6b57] mt-4 bg-transparent border-0 cursor-pointer transition-colors flex items-center justify-center gap-1.5"
          >
            {saveStatusMessage ? (
              <span className="inline-flex items-center gap-1.5 text-[#0b5a49]">
                <Check className="w-4 h-4 text-[#0b5a49]" />
                <span>Draft saved</span>
              </span>
            ) : (
              'Save draft'
            )}
          </button>
        )}
      </motion.div>
    </aside>
  );
}

export default AgreementSummaryCard;
