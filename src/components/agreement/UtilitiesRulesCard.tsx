'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
      <Card className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0">
            5
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2]">
              Utilities and house rules
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Other details both sides agree on
            </div>
          </div>
        </div>

        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          Utilities included in rent
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-3 mb-7">
          {[
            { key: 'water', label: 'Water' },
            { key: 'gas', label: 'Gas Supply' },
            { key: 'electricity', label: 'Electricity' },
            { key: 'internet', label: 'High-speed Internet' },
            { key: 'serviceCharge', label: 'Building Service Charge' },
          ].map(({ key, label }) => (
            <Checkbox
              key={key}
              id={`util-${key}`}
              label={label}
              disabled={isLocked}
              checked={utilities[key as keyof typeof utilities]}
              onChange={() => onToggleUtility(key as keyof typeof utilities)}
            />
          ))}
        </div>

        <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-3.5">
          House rules
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-3 mb-7">
          {[
            { key: 'petsAllowed', label: 'Pets allowed' },
            { key: 'sublettingAllowed', label: 'Subletting allowed' },
            { key: 'visitorsOvernight', label: 'Visitors overnight' },
            { key: 'smokingAllowed', label: 'Smoking allowed' },
          ].map(({ key, label }) => (
            <Checkbox
              key={key}
              id={`rule-${key}`}
              label={label}
              disabled={isLocked}
              checked={houseRules[key as keyof typeof houseRules]}
              onChange={() => onToggleRule(key as keyof typeof houseRules)}
            />
          ))}
        </div>

        <div>
          <label htmlFor="n1" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
            Additional notes
          </label>
          <Textarea
            id="n1"
            rows={3}
            disabled={isLocked}
            placeholder="Anything else both sides agree on"
            value={additionalNotes}
            onChange={(e) => onChangeNotes(e.target.value)}
          />
        </div>
      </Card>
    </motion.div>
  );
}

export default UtilitiesRulesCard;
