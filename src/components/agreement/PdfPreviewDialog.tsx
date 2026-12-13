'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Printer, Download, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RentalAgreementState } from '@/types';

export interface PdfPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  agreement: RentalAgreementState;
  isLocked: boolean;
  blockchainHash: string | null;
  pdfDownloadUrl?: string | null;
}

/**
 * PdfPreviewDialog Component
 * Modern contract document preview replacing native JS alert() for previewing the agreement.
 */
export function PdfPreviewDialog({
  isOpen,
  onClose,
  agreement,
  isLocked,
  blockchainHash,
  pdfDownloadUrl,
}: PdfPreviewDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto print:static print:inset-auto print:block print:p-0 print:overflow-visible">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs print:hidden"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-3xl bg-white rounded-[32px] border border-[#e8e3d6] shadow-2xl z-10 my-8 overflow-hidden flex flex-col max-h-[90vh] print:static print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-0 print:my-0 print:rounded-none"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-6 py-4 bg-[#f6f3ec] border-b border-[#efeadd] shrink-0 print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0e6b57] text-white flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#14231f]">
                  Rental Agreement Preview
                </h3>
                <p className="text-xs text-[#52625c]">
                  Template #RB-2026-V1 · Bangladesh Tenancy Records
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {pdfDownloadUrl && (
                <a
                  href={pdfDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download Official PDF</span>
                </a>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="rounded-full text-xs font-semibold gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print / Save PDF</span>
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#52625c] hover:bg-[#efeadd] border-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Document Content Scroll Body */}
          <div className="p-6 sm:p-10 overflow-y-auto space-y-6 text-[#14231f] font-sans print:overflow-visible print:p-4">
            {/* Document Header */}
            <div className="text-center pb-6 border-b border-[#efeadd]">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#14231f] mb-1">
                RESIDENTIAL TENANCY AGREEMENT
              </h2>
              <p className="text-xs text-[#52625c] uppercase tracking-wider">
                Rent_A_Basa Digital Record Standard
              </p>
              {isLocked && (
                <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-[#dcebe4] text-[#0b5a49] text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Anchored on Blockchain: {blockchainHash?.slice(0, 16)}...</span>
                </div>
              )}
            </div>

            {/* Section 1: The Parties */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                1. The Contracting Parties
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#f6f3ec] p-4 rounded-2xl border border-[#efeadd]">
                <div>
                  <span className="font-bold block text-sm mb-1">Landlord:</span>
                  <p className="font-semibold text-[#14231f]">{agreement.landlordName}</p>
                  <p className="text-[#52625c]">Phone: {agreement.landlordPhone}</p>
                  <p className="text-[#52625c]">Email: {agreement.landlordEmail}</p>
                </div>
                <div>
                  <span className="font-bold block text-sm mb-1">Tenant:</span>
                  <p className="font-semibold text-[#14231f]">{agreement.tenantName}</p>
                  <p className="text-[#52625c]">Phone: {agreement.tenantPhone}</p>
                  <p className="text-[#52625c]">Email: {agreement.tenantEmail}</p>
                </div>
              </div>
            </div>

            {/* Section 2: Property */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                2. Demised Premises
              </h4>
              <div className="text-xs bg-[#f6f3ec] p-4 rounded-2xl border border-[#efeadd] space-y-1">
                <p>
                  <span className="font-semibold">Address:</span> {agreement.propertyAddress}
                </p>
                <p>
                  <span className="font-semibold">Floor / Unit:</span> {agreement.floorUnit} ·{' '}
                  <span className="font-semibold">Type:</span> {agreement.propertyType} ·{' '}
                  <span className="font-semibold">Bedrooms:</span> {agreement.bedrooms}
                </p>
              </div>
            </div>

            {/* Section 3: Financial Terms */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                3. Financial & Lease Terms
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Monthly Rent</span>
                  <span className="text-sm font-bold text-[#14231f]">
                    ৳ {agreement.monthlyRent.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Security Deposit</span>
                  <span className="text-sm font-bold text-[#14231f]">
                    ৳ {agreement.securityDeposit.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Tenancy Duration</span>
                  <span className="text-sm font-bold text-[#14231f]">
                    {agreement.durationMonths} Months
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Rent Due On</span>
                  <span className="text-sm font-bold text-[#14231f]">
                    Day {agreement.rentDueDay} of month
                  </span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Payment Method</span>
                  <span className="font-semibold text-[#14231f]">{agreement.paymentMethod}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Late Fee</span>
                  <span className="font-semibold text-[#14231f]">৳ {agreement.lateFeePerDay}/day</span>
                </div>
                <div className="p-3 rounded-xl bg-[#f6f3ec] border border-[#efeadd]">
                  <span className="text-[#52625c] block">Notice Period</span>
                  <span className="font-semibold text-[#14231f]">{agreement.noticePeriodDays} days</span>
                </div>
              </div>
            </div>

            {/* Section 4b: Utilities & House Rules */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                4b. Utilities &amp; House Rules
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#f6f3ec] p-4 rounded-2xl border border-[#efeadd]">
                <div>
                  <span className="font-semibold text-[#14231f] block mb-1">Utilities Included:</span>
                  <span className="text-[#52625c]">
                    {Object.entries(agreement.utilities)
                      .filter(([, v]) => v)
                      .map(([k]) => k.replace(/([A-Z])/g, ' $1'))
                      .join(', ') || 'None (paid separately by tenant)'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#14231f] block mb-1">House Rules:</span>
                  <span className="text-[#52625c]">
                    Pets: {agreement.houseRules.petsAllowed ? 'Allowed' : 'No'} · Subletting:{' '}
                    {agreement.houseRules.sublettingAllowed ? 'Allowed' : 'No'} · Overnight visitors:{' '}
                    {agreement.houseRules.visitorsOvernight ? 'Allowed' : 'No'} · Smoking:{' '}
                    {agreement.houseRules.smokingAllowed ? 'Allowed' : 'No'}
                  </span>
                </div>
              </div>
              {agreement.additionalNotes && (
                <p className="mt-2 text-xs text-[#52625c] bg-[#f6f3ec] p-3.5 rounded-2xl border border-[#efeadd]">
                  <span className="font-semibold text-[#14231f]">Additional Notes: </span>
                  {agreement.additionalNotes}
                </p>
              )}
            </div>

            {/* Section 4: Rent Increment Schedule */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                4. Rent Increment Policy
              </h4>
              <p className="text-xs text-[#52625c] bg-[#f6f3ec] p-3.5 rounded-2xl border border-[#efeadd]">
                {agreement.incrementType === 'never'
                  ? `The monthly rent shall remain constant at ৳ ${agreement.monthlyRent.toLocaleString()} for the entire ${agreement.durationMonths}-month term without increment.`
                  : agreement.incrementType === 'fixed'
                  ? `Rent shall start at ৳ ${agreement.monthlyRent.toLocaleString()} and increase by ৳ ${Number(agreement.increaseAmount || 0).toLocaleString()} effective ${agreement.firstIncreaseDate}, recurring every ${agreement.repeatEveryMonths} months.`
                  : `Rent shall start at ৳ ${agreement.monthlyRent.toLocaleString()} and increase by ${agreement.increasePercentage}% effective ${agreement.firstIncreaseDate}, recurring every ${agreement.repeatEveryMonths} months.`}
              </p>
            </div>

            {/* Section 5: Conditions */}
            <div>
              <h4 className="text-xs font-bold text-[#0e6b57] uppercase tracking-wider mb-2">
                5. Mandatory Conditions & Rules
              </h4>
              <ul className="text-xs space-y-1.5 list-disc list-inside bg-[#f6f3ec] p-4 rounded-2xl border border-[#efeadd] text-[#52625c]">
                {agreement.conditions.map((c) => (
                  <li key={c.id}>
                    <span className="font-semibold text-[#14231f]">{c.title}</span> — {c.description}
                  </li>
                ))}
              </ul>
            </div>

            {/* Statutory Non-Custodial Disclaimer */}
            <div className="p-4 rounded-2xl bg-[#0e6b57]/5 border border-[#0e6b57]/20 text-xs text-[#52625c] leading-relaxed">
              <p className="font-bold text-[#0e6b57] mb-0.5">
                Statutory Notice & Record-Only Compliance
              </p>
              <p>
                Rent_A_Basa operates strictly as a recordkeeping and evidence documentation platform. It does not hold, transfer, or escrow rental funds or security deposits. All funds are paid directly between Landlord and Tenant.
              </p>
            </div>

            {/* Signatures */}
            <div className="pt-6 border-t border-[#efeadd] grid grid-cols-2 gap-8 text-xs">
              <div className="border-t border-[#52625c]/40 pt-2">
                <p className="font-bold">{agreement.landlordName || 'Landlord'}</p>
                <p className="text-[#52625c]">Landlord Signature (Digital Record)</p>
                <p className={`font-medium flex items-center gap-1 mt-1 ${agreement.landlordSigned ? 'text-[#0b5a49]' : 'text-[#8a5a00]'}`}>
                  {agreement.landlordSigned ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified Digital Key
                    </>
                  ) : (
                    'Pending Final Sign-off'
                  )}
                </p>
              </div>
              <div className="border-t border-[#52625c]/40 pt-2">
                <p className="font-bold">{agreement.tenantName}</p>
                <p className="text-[#52625c]">Tenant Signature (Digital Record)</p>
                <p className={`font-medium flex items-center gap-1 mt-1 ${isLocked ? 'text-[#0b5a49]' : 'text-[#8a5a00]'}`}>
                  {isLocked ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Signed & Anchored
                    </>
                  ) : (
                    'Pending Final Sign-off'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Footer Bar */}
          <div className="flex items-center justify-between px-6 py-4 bg-[#f6f3ec] border-t border-[#efeadd] shrink-0">
            <span className="text-xs text-[#52625c]">
              Generated by Rent_A_Basa Platform
            </span>
            <Button
              variant="default"
              size="sm"
              onClick={onClose}
              className="rounded-full px-5 text-xs font-semibold bg-[#0e6b57] hover:bg-[#0b5a49]"
            >
              Close Preview
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default PdfPreviewDialog;
