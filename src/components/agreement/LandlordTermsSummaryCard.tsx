'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Home,
  Calendar,
  TrendingUp,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { RentalAgreementState } from '@/types';

export interface LandlordTermsSummaryCardProps {
  agreement: RentalAgreementState;
  incrementExplanation: string;
  isLocked: boolean;
  onChangeTenantField: (field: 'tenantName' | 'tenantPhone' | 'tenantEmail', value: string) => void;
}

/**
 * Formatted read-only contract summary of the Landlord's drafted terms for Tenants,
 * paired with editable Tenant party details (when unlocked).
 */
export function LandlordTermsSummaryCard({
  agreement,
  incrementExplanation,
  isLocked,
  onChangeTenantField,
}: LandlordTermsSummaryCardProps) {
  const utilitiesList = [
    { label: 'Water', included: agreement.utilities.water },
    { label: 'Gas', included: agreement.utilities.gas },
    { label: 'Electricity', included: agreement.utilities.electricity },
    { label: 'Internet', included: agreement.utilities.internet },
    { label: 'Service Charge', included: agreement.utilities.serviceCharge },
  ];

  const rulesList = [
    { label: 'Pets allowed', allowed: agreement.houseRules.petsAllowed },
    { label: 'Subletting allowed', allowed: agreement.houseRules.sublettingAllowed },
    { label: 'Overnight visitors', allowed: agreement.houseRules.visitorsOvernight },
    { label: 'Smoking allowed', allowed: agreement.houseRules.smokingAllowed },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Formatted Landlord & Lease Terms Document */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs space-y-7">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#efeadd]">
            <div>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0e6b57] mb-1">
                Prepared by Landlord
              </span>
              <h2 className="font-serif text-[26px] font-semibold leading-[1.2] text-[#14231f]">
                Landlord &amp; Lease Terms
              </h2>
              <p className="text-[14px] text-[#52625c] mt-1">
                Review all property, rent, and house-rule terms set by the landlord before accepting conditions below.
              </p>
            </div>
          </div>

          {/* Landlord & Property */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-3">
                <User className="w-4 h-4" />
                <span>Landlord Details</span>
              </div>
              <p className="font-semibold text-[15px] text-[#14231f]">
                {agreement.landlordName || 'Not specified'}
              </p>
              <p className="text-xs text-[#52625c] mt-1 font-mono">
                Phone: {agreement.landlordPhone || '—'}
              </p>
              <p className="text-xs text-[#52625c] mt-0.5">
                Email: {agreement.landlordEmail || '—'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-3">
                <Home className="w-4 h-4" />
                <span>Property Details</span>
              </div>
              <p className="font-semibold text-[15px] text-[#14231f]">
                {agreement.propertyAddress || 'Not specified'}
              </p>
              <p className="text-xs text-[#52625c] mt-1">
                Floor / Unit: <strong className="text-[#14231f]">{agreement.floorUnit || '—'}</strong> · Type:{' '}
                <strong className="text-[#14231f]">{agreement.propertyType || '—'}</strong> · Bedrooms:{' '}
                <strong className="text-[#14231f]">{agreement.bedrooms || '—'}</strong>
              </p>
            </div>
          </div>

          {/* Term & Financial Breakdown */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-3">
              <Calendar className="w-4 h-4" />
              <span>Lease Term &amp; Financials</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
                <span className="text-[11px] text-[#52625c] block">Monthly Rent</span>
                <span className="text-base font-bold text-[#14231f]">
                  ৳ {agreement.monthlyRent.toLocaleString()}
                </span>
              </div>
              <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
                <span className="text-[11px] text-[#52625c] block">Security Deposit</span>
                <span className="text-base font-bold text-[#14231f]">
                  ৳ {agreement.securityDeposit.toLocaleString()}
                </span>
              </div>
              <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
                <span className="text-[11px] text-[#52625c] block">Start &amp; Duration</span>
                <span className="text-sm font-bold text-[#14231f]">
                  {agreement.startDate || '—'} ({agreement.durationMonths} mo)
                </span>
              </div>
              <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
                <span className="text-[11px] text-[#52625c] block">Due Day &amp; Notice</span>
                <span className="text-sm font-bold text-[#14231f]">
                  Day {agreement.rentDueDay} · {agreement.noticePeriodDays}d notice
                </span>
              </div>
            </div>
            <div className="mt-3 text-xs text-[#52625c] flex flex-wrap gap-x-5 gap-y-1">
              <span>
                Payment Method: <strong className="text-[#14231f]">{agreement.paymentMethod}</strong>
              </span>
              <span>
                Late Fee: <strong className="text-[#14231f]">৳ {agreement.lateFeePerDay}/day</strong>
              </span>
            </div>
          </div>

          {/* Rent Increment Policy */}
          <div className="rounded-2xl bg-[#dcebe4]/45 border border-[#c9d9d1] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0b5a49] mb-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>Rent Increment Policy</span>
            </div>
            <p className="text-xs sm:text-sm text-[#14231f] leading-relaxed">
              {incrementExplanation}
            </p>
          </div>

          {/* Utilities & House Rules */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-2.5">
                Utilities Included in Rent
              </div>
              <div className="flex flex-wrap gap-2">
                {utilitiesList.map((u) => (
                  <span
                    key={u.label}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                      u.included
                        ? 'bg-[#dcebe4] text-[#0b5a49]'
                        : 'bg-white text-[#52625c] border border-[#e8e3d6]'
                    }`}
                  >
                    {u.included ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3 opacity-60" />
                    )}
                    {u.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#52625c] mb-2.5">
                House Rules
              </div>
              <div className="flex flex-wrap gap-2">
                {rulesList.map((r) => (
                  <span
                    key={r.label}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                      r.allowed
                        ? 'bg-[#dcebe4] text-[#0b5a49]'
                        : 'bg-[#fbe3da]/70 text-[#9b3a1e]'
                    }`}
                  >
                    {r.allowed ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    {r.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {agreement.additionalNotes && (
            <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-4 text-xs text-[#52625c]">
              <strong className="text-[#14231f] block mb-1">Additional Notes from Landlord</strong>
              <p className="leading-relaxed">{agreement.additionalNotes}</p>
            </div>
          )}
        </Card>
      </motion.div>

      {/* Tenant's Own Editable Details */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
      >
        <Card className="rounded-[32px] border border-[#e8e3d6] bg-white p-6 sm:p-10 shadow-xs">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0 text-base">
              1
            </div>
            <div>
              <h2 className="font-serif text-[24px] font-semibold leading-[1.2] text-[#14231f]">
                Your Tenant Details
              </h2>
              <div className="text-[14px] text-[#52625c]">
                Verify your contact information for the tenancy record
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="tenant-only-name"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
                Full name
              </label>
              <Input
                id="tenant-only-name"
                disabled={isLocked}
                value={agreement.tenantName}
                onChange={(e) => onChangeTenantField('tenantName', e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="tenant-only-phone"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
                Phone number
              </label>
              <Input
                id="tenant-only-phone"
                disabled={isLocked}
                value={agreement.tenantPhone}
                onChange={(e) => onChangeTenantField('tenantPhone', e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="tenant-only-email"
                className="block text-[13px] font-semibold text-[#3b4a45] mb-2"
              >
                Email address
              </label>
              <Input
                id="tenant-only-email"
                type="email"
                disabled={isLocked}
                value={agreement.tenantEmail}
                onChange={(e) => onChangeTenantField('tenantEmail', e.target.value)}
              />
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}

export default LandlordTermsSummaryCard;
