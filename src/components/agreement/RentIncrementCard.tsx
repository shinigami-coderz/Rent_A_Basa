'use client';

import React from 'react';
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

/**
 * Term Card 4: Rent increment
 * Matches Agreement.dc.html step 4
 */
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
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            4
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Rent increment
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Set it to never, or to any amount
            </div>
          </div>
        </div>

        {/* Segmented Control Pill matching Agreement.dc.html */}
        <div
          className="flex gap-1 bg-[#f6f3ec] rounded-full p-1 max-w-[460px] mb-6 select-none relative"
          role="radiogroup"
          aria-label="Rent increment type"
        >
          {(
            [
              { type: 'never', label: 'Never' },
              { type: 'fixed', label: 'Fixed amount' },
              { type: 'percentage', label: 'Percentage' },
            ] as const
          ).map(({ type, label }) => {
            const isActive = incrementType === type;
            return (
              <button
                key={type}
                type="button"
                disabled={isLocked}
                onClick={() => onChangeIncrementType(type)}
                className={`relative flex-1 text-center py-3 px-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer border-0 z-10 ${
                  isActive ? 'text-white' : 'text-[#14231f] hover:text-[#0e6b57]'
                } ${isLocked ? 'cursor-not-allowed opacity-75' : ''}`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-increment-tab"
                    className="absolute inset-0 rounded-full bg-[#0e6b57] shadow-sm -z-10"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Fields when Increment is configured */}
        {incrementType !== 'never' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
            {incrementType === 'fixed' ? (
              <div>
                <label
                  htmlFor="i1"
                  className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
                >
                  Increase amount (৳)
                </label>
                <Input
                  id="i1"
                  type="number"
                  disabled={isLocked}
                  value={increaseAmount || ''}
                  placeholder="e.g. 1500"
                  onChange={(e) =>
                    onChangeField('increaseAmount', Number(e.target.value) || 0)
                  }
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="i1p"
                  className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
                >
                  Increase percentage (%)
                </label>
                <Input
                  id="i1p"
                  type="number"
                  disabled={isLocked}
                  value={increasePercentage || ''}
                  placeholder="e.g. 5"
                  onChange={(e) =>
                    onChangeField('increasePercentage', Number(e.target.value) || 0)
                  }
                />
              </div>
            )}

            <div>
              <label
                htmlFor="i2"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
                Repeat every
              </label>
              <select
                id="i2"
                disabled={isLocked}
                value={`${repeatEveryMonths} months`}
                onChange={(e) => {
                  const m = parseInt(e.target.value, 10) || 12;
                  onChangeField('repeatEveryMonths', m);
                }}
                className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
              >
                <option value="6 months">6 months</option>
                <option value="12 months">12 months</option>
                <option value="24 months">24 months</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="i3"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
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
              <label
                htmlFor="i4"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
                Maximum rent cap (৳)
              </label>
              <Input
                id="i4"
                type="number"
                disabled={isLocked}
                value={rentCap ?? ''}
                placeholder="Optional"
                onChange={(e) =>
                  onChangeField(
                    'rentCap',
                    e.target.value ? Number(e.target.value) : null
                  )
                }
              />
            </div>
          </div>
        )}

        {/* Live Explanation Sentence Box matching Agreement.dc.html */}
        <div className="bg-[#dcebe4] rounded-[18px] p-4 sm:p-5 text-sm text-[#1f342d] leading-relaxed">
          {incrementExplanation ||
            'Choose "Never" to keep the rent fixed for the whole term.'}
        </div>
      </Card>
    </motion.div>
  );
}

export default RentIncrementCard;
