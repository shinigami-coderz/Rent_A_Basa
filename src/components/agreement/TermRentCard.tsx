'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export interface TermRentCardProps {
  isLocked: boolean;
  startDate: string;
  durationMonths: number;
  monthlyRent: number;
  securityDeposit: number;
  rentDueDay: number;
  paymentMethod: string;
  lateFeePerDay: number;
  noticePeriodDays: number;
  onChangeField: (field: string, value: string | number) => void;
}

/**
 * Term Card 3: Term and rent
 * Matches Agreement.dc.html step 3
 */
export function TermRentCard({
  isLocked,
  startDate,
  durationMonths,
  monthlyRent,
  securityDeposit,
  rentDueDay,
  paymentMethod,
  lateFeePerDay,
  noticePeriodDays,
  onChangeField,
}: TermRentCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            3
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Term and rent
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Dates, rent and payment rules
            </div>
          </div>
        </div>

        {/* 2-Column Responsive Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="r1"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Start date
            </label>
            <Input
              id="r1"
              type="date"
              disabled={isLocked}
              value={startDate}
              onChange={(e) => onChangeField('startDate', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="r2"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Duration
            </label>
            <select
              id="r2"
              disabled={isLocked}
              value={`${durationMonths} months`}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10) || 12;
                onChangeField('durationMonths', val);
              }}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="12 months">12 months</option>
              <option value="24 months">24 months</option>
              <option value="36 months">36 months</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="r3"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Monthly rent (৳)
            </label>
            <Input
              id="r3"
              type="number"
              disabled={isLocked}
              value={monthlyRent || ''}
              placeholder="e.g. 28000"
              onChange={(e) => onChangeField('monthlyRent', Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label
              htmlFor="r4"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Security deposit (৳)
            </label>
            <Input
              id="r4"
              type="number"
              disabled={isLocked}
              value={securityDeposit || ''}
              placeholder="e.g. 56000"
              onChange={(e) => onChangeField('securityDeposit', Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label
              htmlFor="r5"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Rent due on
            </label>
            <select
              id="r5"
              disabled={isLocked}
              value={
                rentDueDay === 1
                  ? '1st of month'
                  : rentDueDay === 10
                  ? '10th of month'
                  : '5th of month'
              }
              onChange={(e) => {
                const day = e.target.value.startsWith('1st')
                  ? 1
                  : e.target.value.startsWith('10th')
                  ? 10
                  : 5;
                onChangeField('rentDueDay', day);
              }}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="1st of month">1st of month</option>
              <option value="5th of month">5th of month</option>
              <option value="10th of month">10th of month</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="r6"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Payment method
            </label>
            <select
              id="r6"
              disabled={isLocked}
              value={paymentMethod}
              onChange={(e) => onChangeField('paymentMethod', e.target.value)}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="Bank transfer">Bank transfer</option>
              <option value="bKash">bKash</option>
              <option value="Cash with receipt">Cash with receipt</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="r7"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Late fee (৳ per day)
            </label>
            <Input
              id="r7"
              type="number"
              disabled={isLocked}
              value={lateFeePerDay || ''}
              placeholder="e.g. 100"
              onChange={(e) => onChangeField('lateFeePerDay', Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label
              htmlFor="r8"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Notice period to vacate
            </label>
            <select
              id="r8"
              disabled={isLocked}
              value={`${noticePeriodDays} days`}
              onChange={(e) => {
                const days = parseInt(e.target.value, 10) || 60;
                onChangeField('noticePeriodDays', days);
              }}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="30 days">30 days</option>
              <option value="60 days">60 days</option>
              <option value="90 days">90 days</option>
            </select>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default TermRentCard;
