'use client';

import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
    <aside className="w-full md:w-[340px] shrink-0 sticky top-24 flex flex-col gap-5">
      {/* Summary Overview Card */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-[#14231f] text-[#f6f3ec] rounded-[32px] p-8 shadow-sm"
      >
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-serif text-[22px] font-semibold text-[#f6f3ec]">Summary</h3>
          <Badge
            variant={isLocked ? 'default' : 'draft'}
            className="text-[12px] px-3 py-0.5"
          >
            {isLocked ? 'Locked' : 'Draft'}
          </Badge>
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
          <span className="font-semibold text-right">{agreement.durationMonths} months</span>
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
          <span className="font-semibold text-right">{agreement.noticePeriodDays} days</span>
        </div>

        <div className="flex justify-between gap-3 py-3 border-t border-[#2a3f38] text-[14px]">
          <span className="text-[#b9c7c1]">Conditions</span>
          <span className="font-semibold text-right">
            {agreement.conditions.filter((c) => c.required).length} required
          </span>
        </div>
      </motion.div>

      {/* Finalize and lock Card */}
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
          Once both parties sign, the terms are locked and recorded on the blockchain. They
          cannot be edited afterward.
        </p>

        {/* Signatures status */}
        <div className="flex flex-col gap-3 mb-6 bg-[#f6f3ec] p-4 rounded-2xl">
          <div className="flex justify-between items-center text-[14px]">
            <span className="font-medium">Landlord</span>
            <span className="text-[#0b5a49] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              Signed
            </span>
          </div>
          <div className="flex justify-between items-center text-[14px]">
            <span className="font-medium">Tenant</span>
            <span
              className={`font-semibold flex items-center gap-1 ${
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
            <Checkbox
              id="ack-checkbox"
              label="I have read every term and understand it is final"
              checked={isAcknowledged}
              onChange={(e) => onToggleAcknowledged(e.target.checked)}
            />
          </div>
        )}

        {/* Finalize Button */}
        {!isLocked ? (
          <Button
            variant="default"
            size="lg"
            disabled={isFinalizing}
            onClick={onFinalize}
            className="w-full text-base font-semibold py-6 shadow-md"
          >
            {isFinalizing ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Recording on-chain...
              </span>
            ) : (
              'Finalize agreement'
            )}
          </Button>
        ) : (
          <Button
            variant="dark"
            size="lg"
            disabled
            className="w-full text-base font-semibold py-6 opacity-90 cursor-not-allowed"
          >
            Locked & Immutable
          </Button>
        )}

        {/* Save Draft Button */}
        {!isLocked && (
          <Button
            variant="ghost"
            onClick={onSaveDraft}
            className="w-full text-center font-semibold text-[14px] text-[#14231f] mt-3 hover:bg-transparent hover:underline"
          >
            Save draft
          </Button>
        )}

        {saveStatusMessage && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center text-[13px] text-[#0b5a49] font-medium mt-3 bg-[#dcebe4] py-2 px-3 rounded-xl"
          >
            {saveStatusMessage}
          </motion.div>
        )}
      </motion.div>
    </aside>
  );
}

export default AgreementSummaryCard;
