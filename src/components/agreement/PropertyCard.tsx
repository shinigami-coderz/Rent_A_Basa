'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export interface PropertyCardProps {
  isLocked: boolean;
  propertyAddress: string;
  floorUnit: string;
  propertyType: string;
  bedrooms: number | string;
  onChangeField: (field: string, value: string | number) => void;
}

/**
 * Term Card 2: Property
 * Matches Agreement.dc.html step 2
 */
export function PropertyCard({
  isLocked,
  propertyAddress,
  floorUnit,
  propertyType,
  bedrooms,
  onChangeField,
}: PropertyCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            2
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Property
            </h2>
            <div className="text-[14px] text-[#52625c]">
              The home being rented
            </div>
          </div>
        </div>

        {/* 2-Column Responsive Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="a1"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Property address
            </label>
            <Input
              id="a1"
              disabled={isLocked}
              value={propertyAddress}
              placeholder="e.g. Flat 4B, House 12, Road 5, Dhanmondi, Dhaka"
              onChange={(e) => onChangeField('propertyAddress', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="a2"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Floor / unit
            </label>
            <Input
              id="a2"
              disabled={isLocked}
              value={floorUnit}
              placeholder="e.g. 4B"
              onChange={(e) => onChangeField('floorUnit', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="a3"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Property type
            </label>
            <select
              id="a3"
              disabled={isLocked}
              value={propertyType}
              onChange={(e) => onChangeField('propertyType', e.target.value)}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="Flat">Flat</option>
              <option value="Room">Room</option>
              <option value="Duplex">Duplex</option>
              <option value="Sublet">Sublet</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="a4"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Bedrooms
            </label>
            <select
              id="a4"
              disabled={isLocked}
              value={String(bedrooms)}
              onChange={(e) => onChangeField('bedrooms', e.target.value)}
              className="w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] focus:outline-none focus:border-[#0e6b57] disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors"
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4+">4+</option>
            </select>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default PropertyCard;
