'use client';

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
      <Card className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0">
            3
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2]">Term and rent</h2>
            <div className="text-[14px] text-[#52625c]">Dates, rent and payment rules</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="r1" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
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
            <label htmlFor="r2" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Duration
            </label>
            <select
              id="r2"
              disabled={isLocked}
              value={durationMonths}
              onChange={(e) => onChangeField('durationMonths', Number(e.target.value))}
              className="w-full text-[15px] px-4 py-3 h-[48px] rounded-[14px] border border-[#e1dbc9] bg-white text-[#14231f] disabled:bg-[#f6f3ec] focus:outline-none focus:border-[#0e6b57] cursor-pointer"
            >
              <option value={12}>12 months</option>
              <option value={24}>24 months</option>
              <option value={36}>36 months</option>
            </select>
          </div>

          <div>
            <label htmlFor="r3" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Monthly rent (৳)
            </label>
            <Input
              id="r3"
              type="number"
              disabled={isLocked}
              value={monthlyRent}
              onChange={(e) => onChangeField('monthlyRent', Number(e.target.value))}
            />
          </div>

          <div>
            <label htmlFor="r4" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Security deposit (৳)
            </label>
            <Input
              id="r4"
              type="number"
              disabled={isLocked}
              value={securityDeposit}
              onChange={(e) => onChangeField('securityDeposit', Number(e.target.value))}
            />
          </div>

          <div>
            <label htmlFor="r5" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Rent due on
            </label>
            <select
              id="r5"
              disabled={isLocked}
              value={`${rentDueDay}th of month`}
              onChange={(e) =>
                onChangeField('rentDueDay', Number(e.target.value.replace(/\D/g, '')) || 5)
              }
              className="w-full text-[15px] px-4 py-3 h-[48px] rounded-[14px] border border-[#e1dbc9] bg-white text-[#14231f] disabled:bg-[#f6f3ec] focus:outline-none focus:border-[#0e6b57] cursor-pointer"
            >
              <option value="1st of month">1st of month</option>
              <option value="5th of month">5th of month</option>
              <option value="10th of month">10th of month</option>
            </select>
          </div>

          <div>
            <label htmlFor="r6" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Payment method
            </label>
            <select
              id="r6"
              disabled={isLocked}
              value={paymentMethod}
              onChange={(e) => onChangeField('paymentMethod', e.target.value)}
              className="w-full text-[15px] px-4 py-3 h-[48px] rounded-[14px] border border-[#e1dbc9] bg-white text-[#14231f] disabled:bg-[#f6f3ec] focus:outline-none focus:border-[#0e6b57] cursor-pointer"
            >
              <option>Bank transfer</option>
              <option>bKash</option>
              <option>Cash with receipt</option>
            </select>
          </div>

          <div>
            <label htmlFor="r7" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Late fee (৳ per day)
            </label>
            <Input
              id="r7"
              type="number"
              disabled={isLocked}
              value={lateFeePerDay}
              onChange={(e) => onChangeField('lateFeePerDay', Number(e.target.value))}
            />
          </div>

          <div>
            <label htmlFor="r8" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Notice period to vacate
            </label>
            <select
              id="r8"
              disabled={isLocked}
              value={`${noticePeriodDays} days`}
              onChange={(e) =>
                onChangeField('noticePeriodDays', Number(e.target.value.replace(/\D/g, '')) || 60)
              }
              className="w-full text-[15px] px-4 py-3 h-[48px] rounded-[14px] border border-[#e1dbc9] bg-white text-[#14231f] disabled:bg-[#f6f3ec] focus:outline-none focus:border-[#0e6b57] cursor-pointer"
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
