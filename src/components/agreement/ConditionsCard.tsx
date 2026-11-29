'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { RentalAgreementState } from '@/types';

export interface ConditionsCardProps {
  isLocked: boolean;
  canAddCondition?: boolean;
  conditions: RentalAgreementState['conditions'];
  onToggleCondition: (id: string) => void;
  onAddCondition: () => void;
}

/**
 * Term Card 6: Conditions to follow
 * Matches Agreement.dc.html step 6
 */
export function ConditionsCard({
  isLocked,
  canAddCondition = true,
  conditions,
  onToggleCondition,
  onAddCondition,
}: ConditionsCardProps) {
  const beforeMoveIn = conditions.filter((c) => c.stage === 'before_move_in');
  const duringTenancy = conditions.filter((c) => c.stage === 'during_tenancy');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            6
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Conditions to follow
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Each must be accepted by both parties
            </div>
          </div>
        </div>

        {/* Group 1: Before move-in */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          Before move-in
        </div>
        <div className="flex flex-col gap-3 mb-7">
          {beforeMoveIn.map((condition) => (
            <label
              key={condition.id}
              className="flex gap-4 items-start p-4 sm:p-5 rounded-[20px] bg-[#f6f3ec] border border-transparent hover:border-[#e1dbc9] transition-colors cursor-pointer select-none"
            >
              <input
                type="checkbox"
                disabled={isLocked}
                checked={condition.accepted}
                onChange={() => onToggleCondition(condition.id)}
                className="w-5 h-5 accent-[#0e6b57] mt-0.5 shrink-0 cursor-pointer rounded"
              />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-[15px] text-[#14231f]">
                  {condition.title}
                </span>
                <span className="block text-[13px] text-[#52625c] mt-0.5">
                  {condition.description}
                </span>
              </span>
              {condition.required && (
                <span className="text-[11px] font-semibold bg-[#f1e4c8] text-[#7a4e00] px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                  Required
                </span>
              )}
            </label>
          ))}
        </div>

        {/* Group 2: During the tenancy */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          During the tenancy
        </div>
        <div className="flex flex-col gap-3 mb-5">
          {duringTenancy.map((condition) => (
            <label
              key={condition.id}
              className="flex gap-4 items-start p-4 sm:p-5 rounded-[20px] bg-[#f6f3ec] border border-transparent hover:border-[#e1dbc9] transition-colors cursor-pointer select-none"
            >
              <input
                type="checkbox"
                disabled={isLocked}
                checked={condition.accepted}
                onChange={() => onToggleCondition(condition.id)}
                className="w-5 h-5 accent-[#0e6b57] mt-0.5 shrink-0 cursor-pointer rounded"
              />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-[15px] text-[#14231f]">
                  {condition.title}
                </span>
                <span className="block text-[13px] text-[#52625c] mt-0.5">
                  {condition.description}
                </span>
              </span>
              {condition.required && (
                <span className="text-[11px] font-semibold bg-[#f1e4c8] text-[#7a4e00] px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                  Required
                </span>
              )}
            </label>
          ))}
        </div>

        {/* Add Condition Action (Landlord / Admin only) */}
        {!isLocked && canAddCondition && (
          <button
            type="button"
            onClick={onAddCondition}
            className="inline-block text-sm font-semibold text-[#0e6b57] hover:text-[#0b5a49] py-2 cursor-pointer bg-transparent border-0 transition-colors"
          >
            + Add a condition
          </button>
        )}
      </Card>
    </motion.div>
  );
}

export default ConditionsCard;
