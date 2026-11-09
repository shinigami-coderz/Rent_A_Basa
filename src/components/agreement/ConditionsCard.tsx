'use client';

import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RentalAgreementState } from '@/types';

export interface ConditionsCardProps {
  isLocked: boolean;
  conditions: RentalAgreementState['conditions'];
  onToggleCondition: (id: string) => void;
  onAddCondition: () => void;
}

export function ConditionsCard({
  isLocked,
  conditions,
  onToggleCondition,
  onAddCondition,
}: ConditionsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <Card className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0">
            6
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2]">
              Conditions to follow
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Each must be accepted by both parties
            </div>
          </div>
        </div>

        {/* Before Move-in */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          Before move-in
        </div>

        <div className="flex flex-col gap-3 mb-7">
          {conditions
            .filter((c) => c.stage === 'before_move_in')
            .map((condition) => (
              <label
                key={condition.id}
                className="flex gap-4 items-start p-4 sm:p-5 rounded-[20px] bg-[#f6f3ec] cursor-pointer select-none border border-[#efeadd]/60 hover:border-[#0e6b57]/40 transition-colors"
              >
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={condition.accepted}
                  onChange={() => onToggleCondition(condition.id)}
                  className="w-5 h-5 accent-[#0e6b57] mt-0.5 shrink-0 rounded"
                />
                <div className="flex-1">
                  <span className="block font-semibold text-[15px] text-[#14231f]">
                    {condition.title}
                  </span>
                  <span className="block text-[13px] text-[#52625c] mt-0.5">
                    {condition.description}
                  </span>
                </div>
                {condition.required && (
                  <Badge variant="amber" className="text-[11px] py-0.5">
                    Required
                  </Badge>
                )}
              </label>
            ))}
        </div>

        {/* During the Tenancy */}
        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          During the tenancy
        </div>

        <div className="flex flex-col gap-3 mb-5">
          {conditions
            .filter((c) => c.stage === 'during_tenancy')
            .map((condition) => (
              <label
                key={condition.id}
                className="flex gap-4 items-start p-4 sm:p-5 rounded-[20px] bg-[#f6f3ec] cursor-pointer select-none border border-[#efeadd]/60 hover:border-[#0e6b57]/40 transition-colors"
              >
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={condition.accepted}
                  onChange={() => onToggleCondition(condition.id)}
                  className="w-5 h-5 accent-[#0e6b57] mt-0.5 shrink-0 rounded"
                />
                <div className="flex-1">
                  <span className="block font-semibold text-[15px] text-[#14231f]">
                    {condition.title}
                  </span>
                  <span className="block text-[13px] text-[#52625c] mt-0.5">
                    {condition.description}
                  </span>
                </div>
                {condition.required && (
                  <Badge variant="amber" className="text-[11px] py-0.5">
                    Required
                  </Badge>
                )}
              </label>
            ))}
        </div>

        {!isLocked && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onAddCondition}
            className="text-[#0e6b57] font-semibold gap-1.5 p-0 hover:bg-transparent"
          >
            <Plus className="w-4 h-4" />
            Add a condition
          </Button>
        )}
      </Card>
    </motion.div>
  );
}

export default ConditionsCard;
