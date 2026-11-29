'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export interface PartiesCardProps {
  isLocked: boolean;
  userRole?: 'tenant' | 'landlord' | 'admin';
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;
  onChangeField: (field: string, value: string) => void;
}

/**
 * Term Card 1: Parties
 * Matches Agreement.dc.html step 1
 */
export function PartiesCard({
  isLocked,
  userRole = 'tenant',
  landlordName,
  landlordPhone,
  landlordEmail,
  tenantName,
  tenantPhone,
  tenantEmail,
  onChangeField,
}: PartiesCardProps) {
  const landlordDisabled = isLocked || userRole === 'tenant';
  const tenantDisabled = isLocked || userRole === 'landlord';
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
    >
      <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
        {/* Step Header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
            1
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
              Parties
            </h2>
            <div className="text-[14px] text-[#52625c]">
              Who is signing this agreement (you can only edit your own details)
            </div>
          </div>
        </div>

        {/* 2-Column Responsive Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="l1"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Landlord name
            </label>
            <Input
              id="l1"
              disabled={landlordDisabled}
              value={landlordName}
              placeholder="e.g. Mr. Karim"
              onChange={(e) => onChangeField('landlordName', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="l2"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Landlord phone
            </label>
            <Input
              id="l2"
              disabled={landlordDisabled}
              value={landlordPhone}
              placeholder="+880 1XXX-XXXXXX"
              onChange={(e) => onChangeField('landlordPhone', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="t1"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Tenant name
            </label>
            <Input
              id="t1"
              disabled={tenantDisabled}
              value={tenantName}
              placeholder="e.g. Rafiq Hasan"
              onChange={(e) => onChangeField('tenantName', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="t2"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Tenant phone
            </label>
            <Input
              id="t2"
              disabled={tenantDisabled}
              value={tenantPhone}
              placeholder="+880 1XXX-XXXXXX"
              onChange={(e) => onChangeField('tenantPhone', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="l3"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Landlord email
            </label>
            <Input
              id="l3"
              type="email"
              disabled={landlordDisabled}
              value={landlordEmail}
              placeholder="karim@example.com"
              onChange={(e) => onChangeField('landlordEmail', e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="t3"
              className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
            >
              Tenant email
            </label>
            <Input
              id="t3"
              type="email"
              disabled={tenantDisabled}
              value={tenantEmail}
              placeholder="rafiq@example.com"
              onChange={(e) => onChangeField('tenantEmail', e.target.value)}
            />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default PartiesCard;
