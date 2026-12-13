'use client';

import React from 'react';
import { DollarSign, ShieldCheck } from 'lucide-react';
import { Listing } from '@/types';

export interface ListingDetailFinancialsProps {
  listing: Listing;
}

/**
 * ListingDetailFinancials Component
 * Outlines monthly rent, security deposit terms, notice period, and tamper-evident ledger notices.
 */
export function ListingDetailFinancials({ listing }: ListingDetailFinancialsProps) {
  const deposit = listing.securityDeposit || listing.rent * 2;

  const financialItems = [
    {
      label: 'Monthly Rent',
      amount: `৳ ${listing.rent.toLocaleString()}`,
      period: '/ month',
      description: 'Payable by the due day of each calendar month directly to the landlord.',
    },
    {
      label: 'Security Deposit',
      amount: `৳ ${deposit.toLocaleString()}`,
      period: 'refundable',
      description: 'Held directly by landlord; settlement condition log recorded on blockchain.',
    },
    ...(listing.serviceCharge !== undefined
      ? [
          {
            label: 'Service Charge',
            amount: `৳ ${listing.serviceCharge.toLocaleString()}`,
            period: '/ month',
            description: 'Building maintenance, lift operation, common lighting, and trash service.',
          },
        ]
      : []),
    {
      label: 'Standard Lease Term',
      amount: '12 Months',
      period: 'renewable',
      description: 'Configurable on the rental agreement page with mutual consent.',
    },
  ];

  return (
    <section className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
      <div className="flex items-center gap-2 mb-2">
        <DollarSign className="w-5 h-5 text-[#0e6b57]" />
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#14231f]">
          Rental & Deposit Terms
        </h2>
      </div>
      <p className="text-sm text-[#52625c] mb-6">
        All financial terms are recorded on a shared, tamper-evident ledger for transparent move-in and move-out settlement.
      </p>

      {/* Financial Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {financialItems.map((item, idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] flex flex-col justify-between"
          >
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#52625c]">
                {item.label}
              </span>
              <div className="flex items-baseline gap-1.5 mt-1 mb-1.5">
                <span className="text-xl sm:text-2xl font-bold text-[#14231f]">
                  {item.amount}
                </span>
                <span className="text-xs text-[#52625c] font-medium">
                  {item.period}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#52625c] leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Compliance / Records Disclaimer Callout */}
      <div className="p-4 rounded-2xl bg-[#0e6b57]/5 border border-[#0e6b57]/20 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0e6b57] shrink-0 mt-0.5" />
        <div className="text-xs text-[#14231f] leading-relaxed">
          <p className="font-bold text-[#0e6b57] mb-1">
            Deposit Tracking & Non-Custodial Record
          </p>
          <p className="text-[#52625c]">
            Rent_A_Basa does not hold funds or act as an escrow agent. Tenancy agreements, security deposits, and move-in condition photos are cryptographically anchored on an EVM blockchain test network to prevent arbitrary deductions.
          </p>
        </div>
      </div>
    </section>
  );
}

export default ListingDetailFinancials;
