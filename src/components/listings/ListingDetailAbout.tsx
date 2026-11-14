'use client';

import React from 'react';
import { Sparkles, Info } from 'lucide-react';
import { Listing } from '@/types';

export interface ListingDetailAboutProps {
  listing: Listing;
}

/**
 * ListingDetailAbout Component
 * Highlights description, property tags, and overview narrative.
 */
export function ListingDetailAbout({ listing }: ListingDetailAboutProps) {
  const defaultDescription =
    listing.description ||
    `This bright and well-ventilated ${listing.beds}-bedroom ${listing.propertyType.toLowerCase()} is situated in the desirable residential area of ${listing.area}, Dhaka. Designed with an open floor plan, spacious drawing-dining space, modern tiled kitchen with full cabinet readiness, and wide balconies providing ample fresh air and natural daylight throughout the day. Conveniently located near neighborhood supermarkets, schools, hospitals, and primary public transit avenues.`;

  return (
    <section className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-[#0e6b57]" />
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#14231f]">
          About this home
        </h2>
      </div>

      <p className="text-sm sm:text-base leading-relaxed text-[#52625c] mb-6">
        {defaultDescription}
      </p>

      {/* Property Tags */}
      {listing.tags && listing.tags.length > 0 && (
        <div className="pt-4 border-t border-[#efeadd]">
          <h3 className="text-xs font-semibold text-[#52625c] uppercase tracking-wider mb-3">
            Property Highlights
          </h3>
          <div className="flex flex-wrap gap-2">
            {listing.tags.map((tag, idx) => (
              <span
                key={idx}
                className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#f6f3ec] text-[#14231f] border border-[#efeadd]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tenancy Suitability Note */}
      <div className="mt-5 p-3.5 rounded-2xl bg-[#0e6b57]/5 border border-[#0e6b57]/15 flex items-start gap-2.5 text-xs text-[#0e6b57]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Suitable for families, working professionals, and long-term tenants. Tenancy agreements generated through Rent_A_Basa include standardized condition inspections and deposit protection.
        </span>
      </div>
    </section>
  );
}

export default ListingDetailAbout;
