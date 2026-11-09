'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { RentalAgreementState } from '@/types';

export interface UtilitiesRulesCardProps {
  isLocked: boolean;
  utilities: RentalAgreementState['utilities'];
  houseRules: RentalAgreementState['houseRules'];
  additionalNotes: string;
  onToggleUtility: (key: keyof RentalAgreementState['utilities']) => void;
  onToggleRule: (key: keyof RentalAgreementState['houseRules']) => void;
  onChangeNotes: (notes: string) => void;
}

/**
 * Term Card 5: Utilities and house rules
 * Matches Agreement.dc.html step 5
 */
export function UtilitiesRulesCard({
  isLocked,
  utilities,
  houseRules,
  additionalNotes,
  onToggleUtility,
  onToggleRule,
  onChangeNotes,
}: UtilitiesRulesCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
    >
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            5
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Utilities and house rules
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Other details both sides agree on
            </div>
          </div>
        </div>

        {/* Section 1: Utilities Included */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          Utilities included in rent
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3.5 mb-7">
          {[
            { key: 'water', label: 'Water' },
            { key: 'gas', label: 'Gas' },
            { key: 'electricity', label: 'Electricity' },
            { key: 'internet', label: 'Internet' },
            { key: 'serviceCharge', label: 'Service charge' },
          ].map(({ key, label }) => {
            const k = key as keyof RentalAgreementState['utilities'];
            return (
              <label
                key={key}
                className="flex items-center gap-3 text-[15px] font-medium text-[#14231f] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={Boolean(utilities[k])}
                  onChange={() => onToggleUtility(k)}
                  className="w-[18px] h-[18px] accent-[#0e6b57] cursor-pointer rounded"
                />
                <span>{label}</span>
              </label>
            );
          })}
        </div>

        {/* Section 2: House Rules */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          House rules
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3.5 mb-7">
          {[
            { key: 'petsAllowed', label: 'Pets allowed' },
            { key: 'sublettingAllowed', label: 'Subletting allowed' },
            { key: 'visitorsOvernight', label: 'Visitors overnight' },
            { key: 'smokingAllowed', label: 'Smoking allowed' },
          ].map(({ key, label }) => {
            const k = key as keyof RentalAgreementState['houseRules'];
            return (
              <label
                key={key}
                className="flex items-center gap-3 text-[15px] font-medium text-[#14231f] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={Boolean(houseRules[k])}
                  onChange={() => onToggleRule(k)}
                  className="w-[18px] h-[18px] accent-[#0e6b57] cursor-pointer rounded"
                />
                <span>{label}</span>
              </label>
            );
          })}
        </div>

        {/* Section 3: Additional Notes */}
        <div>
          <label
            htmlFor="n1"
            className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
          >
            Additional notes
          </label>
          <Textarea
            id="n1"
            rows={3}
            disabled={isLocked}
            value={additionalNotes}
            placeholder="Anything else both sides agree on"
            onChange={(e) => onChangeNotes(e.target.value)}
            className="rounded-[14px] border border-[#e1dbc9] bg-white text-[15px] p-4 text-[#14231f] resize-none"
          />
        </div>
      </Card>
    </motion.div>
  );
}

export default UtilitiesRulesCard;
