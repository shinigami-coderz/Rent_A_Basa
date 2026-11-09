'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { IncrementType } from '@/types';

export interface RentIncrementCardProps {
  isLocked: boolean;
  incrementType: IncrementType;
  increaseAmount: number;
  increasePercentage: number;
  repeatEveryMonths: number;
  firstIncreaseDate: string;
  rentCap: number | null;
  incrementExplanation: string;
  onChangeIncrementType: (type: IncrementType) => void;
  onChangeField: (field: string, value: string | number | null) => void;
}

export function RentIncrementCard({
  isLocked,
  incrementType,
  increaseAmount,
  increasePercentage,
  repeatEveryMonths,
  firstIncreaseDate,
  rentCap,
  incrementExplanation,
  onChangeIncrementType,
  onChangeField,
}: RentIncrementCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <Card className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0">
            4
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2]">Rent increment</h2>
            <div className="text-[14px] text-[#52625c]">Set it to never, or to any amount</div>
          </div>
        </div>

        {/* Segmented Control with Framer Motion spring tab */}
        <div
          className="flex gap-1 bg-[#f6f3ec] rounded-full p-1.5 max-w-[460px] mb-6 select-none relative"
          role="radiogroup"
          aria-label="Rent increment type"
        >
          {[
            { type: 'never', label: 'Never' },
            { type: 'fixed', label: 'Fixed amount' },
            { type: 'percentage', label: 'Percentage' },
          ].map(({ type, label }) => {
            const isActive = incrementType === type;
            return (
              <button
                key={type}
                type="button"
                disabled={isLocked}
                onClick={() => onChangeIncrementType(type as IncrementType)}
                className={`relative flex-1 py-3 px-2 rounded-full text-[14px] font-semibold transition-colors border-0 cursor-pointer z-10 ${
                  isActive ? 'text-white' : 'text-[#14231f] hover:text-[#0e6b57]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeIncrementPill"
                    className="absolute inset-0 bg-[#0e6b57] rounded-full shadow-sm -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>

        {/* Conditional Inputs */}
        {incrementType !== 'never' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
            {incrementType === 'fixed' ? (
              <div>
                <label htmlFor="i1" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                  Increase amount (৳)
                </label>
                <Input
                  id="i1"
                  type="number"
                  disabled={isLocked}
                  value={increaseAmount}
                  onChange={(e) => onChangeField('increaseAmount', Number(e.target.value))}
                />
              </div>
            ) : (
              <div>
                <label htmlFor="i1-pct" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                  Increase percentage (%)
                </label>
                <Input
                  id="i1-pct"
                  type="number"
                  disabled={isLocked}
                  value={increasePercentage}
                  onChange={(e) => onChangeField('increasePercentage', Number(e.target.value))}
                />
              </div>
            )}

            <div>
              <label htmlFor="i2" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                Repeat every
              </label>
              <select
                id="i2"
                disabled={isLocked}
                value={repeatEveryMonths}
                onChange={(e) => onChangeField('repeatEveryMonths', Number(e.target.value))}
                className="w-full text-[15px] px-4 py-3 h-[48px] rounded-[14px] border border-[#e1dbc9] bg-white text-[#14231f] disabled:bg-[#f6f3ec] focus:outline-none focus:border-[#0e6b57] cursor-pointer"
              >
                <option value={6}>6 months</option>
                <option value={12}>12 months</option>
                <option value={24}>24 months</option>
              </select>
            </div>

            <div>
              <label htmlFor="i3" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                First increase on
              </label>
              <Input
                id="i3"
                type="date"
                disabled={isLocked}
                value={firstIncreaseDate}
                onChange={(e) => onChangeField('firstIncreaseDate', e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="i4" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                Maximum rent cap (৳)
              </label>
              <Input
                id="i4"
                type="number"
                disabled={isLocked}
                placeholder="Optional"
                value={rentCap ?? ''}
                onChange={(e) =>
                  onChangeField('rentCap', e.target.value ? Number(e.target.value) : null)
                }
              />
            </div>
          </div>
        )}

        {/* Live schedule explanation callout box */}
        <div className="bg-[#dcebe4] rounded-[18px] p-4 sm:p-5 text-[14px] text-[#1f342d] leading-relaxed">
          {incrementExplanation}
        </div>
      </Card>
    </motion.div>
  );
}

export default RentIncrementCard;
