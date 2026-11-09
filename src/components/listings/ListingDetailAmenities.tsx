'use client';

import React from 'react';
import {
  ArrowUpDown,
  Car,
  Zap,
  Flame,
  Armchair,
  ShieldCheck,
  UserCheck,
  PhoneCall,
  Check,
  X,
} from 'lucide-react';
import { Listing } from '@/types';

export interface ListingDetailAmenitiesProps {
  amenities: Listing['amenities'];
}

/**
 * ListingDetailAmenities Component
 * Displays available utilities, security facilities, and amenities for the listing.
 */
export function ListingDetailAmenities({ amenities }: ListingDetailAmenitiesProps) {
  const items = [
    {
      label: 'Lift / Elevator',
      available: Boolean(amenities.lift),
      icon: ArrowUpDown,
      desc: 'High-speed passenger lift with standby backup',
    },
    {
      label: 'Car Parking',
      available: Boolean(amenities.parking),
      icon: Car,
      desc: 'Dedicated covered basement or ground parking',
    },
    {
      label: 'Standby Generator',
      available: Boolean(amenities.generator),
      icon: Zap,
      desc: '24/7 automatic generator for fans and lights',
    },
    {
      label: 'Gas Supply',
      available: Boolean(amenities.gasSupply),
      icon: Flame,
      desc: 'Piped gas line or organized cylinder system',
    },
    {
      label: 'Furnished Status',
      available: Boolean(amenities.furnished),
      icon: Armchair,
      desc: amenities.furnished ? 'Furnished interior' : 'Unfurnished standard finish',
    },
    {
      label: '24/7 CCTV Security',
      available: amenities.cctv ?? true,
      icon: ShieldCheck,
      desc: 'Continuous surveillance on entry and common areas',
    },
    {
      label: 'Security Guard',
      available: amenities.securityGuard ?? true,
      icon: UserCheck,
      desc: 'Trained guard on duty 24/7 at main entrance',
    },
    {
      label: 'Intercom Facility',
      available: amenities.intercom ?? true,
      icon: PhoneCall,
      desc: 'Direct audio connection to reception and guard post',
    },
  ];

  return (
    <section className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#14231f] mb-1.5">
        Amenities & Facilities
      </h2>
      <p className="text-sm text-[#52625c] mb-6">
        Verified building and apartment facilities included with this rental.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className={`p-4 rounded-2xl border flex items-start gap-3.5 transition-colors ${
                item.available
                  ? 'bg-[#f6f3ec] border-[#efeadd]'
                  : 'bg-white border-[#efeadd]/60 opacity-60'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  item.available
                    ? 'bg-[#0e6b57]/10 text-[#0e6b57]'
                    : 'bg-[#52625c]/10 text-[#52625c]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#14231f] truncate">
                    {item.label}
                  </h3>
                  {item.available ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0e6b57] bg-[#0e6b57]/10 px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" />
                      Available
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52625c] bg-gray-100 px-2 py-0.5 rounded-full">
                      <X className="w-3 h-3" />
                      Not included
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#52625c] mt-0.5">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ListingDetailAmenities;
