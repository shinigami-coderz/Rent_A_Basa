'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pencil, Trash2, AlertTriangle, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { RentalAgreementState } from '@/types';

export interface ConditionsCardProps {
  isLocked: boolean;
  canAddCondition?: boolean;
  conditions: RentalAgreementState['conditions'];
  onToggleCondition: (id: string) => void;
  onAddCondition: () => void;
  onEditCondition?: (condition: RentalAgreementState['conditions'][number]) => void;
  onDeleteCondition?: (id: string) => void;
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
  onEditCondition,
  onDeleteCondition,
}: ConditionsCardProps) {
  const [pendingDeleteCondition, setPendingDeleteCondition] = useState<
    RentalAgreementState['conditions'][number] | null
  >(null);

  useEffect(() => {
    if (!pendingDeleteCondition) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [pendingDeleteCondition]);

  const beforeMoveIn = conditions.filter((c) => c.stage === 'before_move_in');
  const duringTenancy = conditions.filter((c) => c.stage === 'during_tenancy');

  const renderConditionRow = (
    condition: RentalAgreementState['conditions'][number]
  ) => (
    <div
      key={condition.id}
      className="flex gap-3 sm:gap-4 items-start p-4 sm:p-5 rounded-[20px] bg-[#f6f3ec] border border-transparent hover:border-[#e1dbc9] transition-colors"
    >
      <label className="flex gap-4 items-start flex-1 min-w-0 cursor-pointer select-none">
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
      </label>

      <div className="flex items-center gap-1.5 shrink-0">
        {condition.required && (
          <span className="text-[11px] font-semibold bg-[#f1e4c8] text-[#7a4e00] px-2.5 py-1 rounded-full whitespace-nowrap">
            Required
          </span>
        )}
        {!isLocked && canAddCondition && onEditCondition && (
          <button
            type="button"
            title="Edit condition"
            onClick={() => onEditCondition(condition)}
            className="p-1.5 rounded-full text-[#52625c] hover:text-[#0e6b57] hover:bg-white transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        {!isLocked && canAddCondition && onDeleteCondition && (
          <button
            type="button"
            title="Delete condition"
            onClick={() => setPendingDeleteCondition(condition)}
            className="p-1.5 rounded-full text-[#52625c] hover:text-[#9b3a1e] hover:bg-[#fbe3da] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );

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
          {beforeMoveIn.map(renderConditionRow)}
        </div>

        {/* Group 2: During the tenancy */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          During the tenancy
        </div>
        <div className="flex flex-col gap-3 mb-5">
          {duringTenancy.map(renderConditionRow)}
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

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {pendingDeleteCondition && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPendingDeleteCondition(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-md max-h-[90vh] flex flex-col bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-7 shadow-xl z-10 text-left"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#efeadd] mb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#fbe3da] text-[#9b3a1e] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#14231f]">
                      Delete condition?
                    </h3>
                    <p className="text-xs text-[#52625c]">
                      This will remove the condition from the draft agreement.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close delete confirmation"
                  onClick={() => setPendingDeleteCondition(null)}
                  className="p-1.5 rounded-full text-[#52625c] hover:bg-[#efeadd] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-3.5 mb-5 overflow-y-auto flex-1 min-h-0">
                <div className="text-sm font-semibold text-[#14231f]">
                  {pendingDeleteCondition.title}
                </div>
                {pendingDeleteCondition.description && (
                  <div className="text-xs text-[#52625c] mt-1 whitespace-pre-wrap break-words">
                    {pendingDeleteCondition.description}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingDeleteCondition(null)}
                  className="px-5 py-2.5 rounded-full border border-[#e1dbc9] text-xs font-semibold text-[#14231f] hover:bg-[#f6f3ec] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = pendingDeleteCondition.id;
                    setPendingDeleteCondition(null);
                    onDeleteCondition?.(targetId);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#9b3a1e] hover:bg-[#7d2e17] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default ConditionsCard;
