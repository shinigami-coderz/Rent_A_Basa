'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Clock, Check, Printer, AlertCircle, Wallet } from 'lucide-react';
import { RentalAgreementState } from '@/types';
import { formatShortAddress } from '@/lib/web3';

export interface AgreementSummaryCardProps {
  agreement: RentalAgreementState;
  userRole?: 'tenant' | 'landlord' | 'admin';
  isLocked: boolean;
  tenantSigned: boolean;
  isAcknowledged: boolean;
  allRequiredConditionsAccepted?: boolean;
  walletAddress?: string | null;
  isConnectingWallet?: boolean;
  onConnectWallet?: () => void;
  onToggleAcknowledged: (checked: boolean) => void;
  isFinalizing: boolean;
  onFinalize: () => void;
  onSaveDraft: () => void;
  onPreviewPdf?: () => void;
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
  userRole = 'tenant',
  isLocked,
  tenantSigned,
  isAcknowledged,
  allRequiredConditionsAccepted = true,
  walletAddress,
  isConnectingWallet = false,
  onConnectWallet,
  onToggleAcknowledged,
  isFinalizing,
  onFinalize,
  onSaveDraft,
  onPreviewPdf,
  saveStatusMessage,
}: AgreementSummaryCardProps) {
  const currentUserSigned =
    userRole === 'landlord' ? agreement.landlordSigned : tenantSigned;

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
          <span
            className={`text-[12px] font-semibold px-3 py-1 rounded-full ${
              isLocked
                ? 'bg-[#dcebe4] text-[#0b5a49]'
                : agreement.landlordSigned || tenantSigned
                  ? 'bg-[#e6f0ff] text-[#1d4ed8]'
                  : 'bg-[#f1e4c8] text-[#7a4e00]'
            }`}
          >
            {isLocked
              ? 'Locked'
              : agreement.landlordSigned || tenantSigned
                ? 'Signed'
                : 'Draft'}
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
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-[#C98A1B]" />
            <h3 className="font-serif text-[20px] font-semibold text-[#14231f]">
              Finalize and lock
            </h3>
          </div>
          <span className="text-[11px] font-semibold bg-[#dcebe4] text-[#0b5a49] px-2.5 py-0.5 rounded-full capitalize">
            {userRole}
          </span>
        </div>

        <p className="text-[14px] text-[#3b4a45] mb-5 leading-normal">
          Once both parties sign, the terms are locked and recorded on the blockchain. They cannot be edited afterward.
        </p>

        {/* Signature States */}
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex justify-between items-center text-[14px] gap-2">
            <span className="text-[#14231f] truncate">
              Landlord{agreement.landlordName ? ` (${agreement.landlordName})` : ''}
            </span>
            <span
              className={`font-semibold flex items-center gap-1.5 ${
                agreement.landlordSigned ? 'text-[#0b5a49]' : 'text-[#8a5a00]'
              }`}
            >
              {agreement.landlordSigned ? (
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
          <div className="flex justify-between items-center text-[14px] gap-2">
            <span className="text-[#14231f] truncate">
              Tenant{agreement.tenantName ? ` (${agreement.tenantName})` : ''}
            </span>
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

        {/* Signing Wallet Connection (Profile Default or MetaMask) */}
        {!isLocked && !currentUserSigned && onConnectWallet && (
          <div className="mb-4 rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-semibold text-[#14231f] flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#0e6b57]" />
                Signing Wallet
              </span>
              {walletAddress && (
                <span className="font-mono text-[11px] bg-[#dcebe4] text-[#0b5a49] px-2 py-0.5 rounded-full">
                  {formatShortAddress(walletAddress)}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={isConnectingWallet}
              onClick={onConnectWallet}
              className="w-full py-2 px-3 rounded-full border border-[#0e6b57] text-[#0e6b57] hover:bg-[#dcebe4]/60 font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isConnectingWallet
                ? 'Connecting MetaMask...'
                : walletAddress
                  ? 'Switch to / Change MetaMask'
                  : 'Connect MetaMask'}
            </button>
            <p className="text-[11px] text-[#52625c] mt-1.5">
              No MetaMask? Your unique profile wallet signs automatically.
            </p>
          </div>
        )}

        {/* Conditions Gate Notice */}
        {!isLocked && !currentUserSigned && !allRequiredConditionsAccepted && (
          <div className="mb-4 rounded-2xl bg-[#f1e4c8]/65 border border-[#e5d2a7] px-3.5 py-2.5 text-xs text-[#7a4e00] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Check all required conditions first to unlock signing and finalization.
            </span>
          </div>
        )}

        {/* Acknowledgement Checkbox */}
        {!isLocked && !currentUserSigned && (
          <div className="mb-5">
            <label
              htmlFor="ack-checkbox"
              className={`flex items-start gap-3 text-[15px] text-[#14231f] select-none leading-snug ${
                allRequiredConditionsAccepted ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <input
                id="ack-checkbox"
                type="checkbox"
                disabled={!allRequiredConditionsAccepted}
                checked={isAcknowledged}
                onChange={(e) => onToggleAcknowledged(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#0e6b57] mt-0.5 shrink-0 cursor-pointer rounded disabled:cursor-not-allowed"
              />
              <span>I have read every term and understand it is final</span>
            </label>
          </div>
        )}

        {/* Waiting for tenant notice (Landlord before tenant initiates) */}
        {!isLocked && userRole === 'landlord' && !agreement.agreementId && (
          <div className="mb-4 rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] p-3.5 text-xs text-[#52625c]">
            No tenant has initiated this agreement yet. Save your draft terms now; signing unlocks once a tenant starts the agreement.
          </div>
        )}

        {/* Finalize Button */}
        {!isLocked ? (
          currentUserSigned ? (
            <button
              type="button"
              disabled
              className="w-full text-center font-semibold text-[15px] bg-[#f1e4c8] text-[#7a4e00] border-0 rounded-full py-4 px-6 cursor-not-allowed"
            >
              Signed by You · Awaiting Counterparty
            </button>
          ) : (
            <button
              type="button"
              disabled={
                isFinalizing ||
                !allRequiredConditionsAccepted ||
                (userRole === 'landlord' && !agreement.agreementId)
              }
              onClick={onFinalize}
              className="w-full text-center font-semibold text-[16px] bg-[#0e6b57] hover:bg-[#0b5a49] active:scale-98 text-white border-0 rounded-full py-4 px-6 cursor-pointer transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isFinalizing ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Signing Agreement...
                </span>
              ) : userRole === 'landlord' ? (
                'Sign as Landlord'
              ) : (
                'Sign as Tenant'
              )}
            </button>
          )
        ) : (
          <button
            type="button"
            disabled
            className="w-full text-center font-semibold text-[16px] bg-[#14231f] text-white/90 border-0 rounded-full py-4 px-6 cursor-not-allowed opacity-90"
          >
            Locked & Immutable
          </button>
        )}

        {/* Print / PDF Preview Action */}
        {onPreviewPdf && (
          <button
            type="button"
            onClick={onPreviewPdf}
            className="w-full text-center font-semibold text-[14px] text-[#14231f] hover:bg-[#f6f3ec] mt-3 py-3 px-4 rounded-full border border-[#e1dbc9] cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4 text-[#0e6b57]" />
            Print / PDF View
          </button>
        )}

        {/* Save Draft Action */}
        {!isLocked && !currentUserSigned && (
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
