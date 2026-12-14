'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, MapPin, Star, CheckCircle2, Calendar, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Listing } from '@/types';

export interface ListingDetailHeaderProps {
  listing: Listing;
}

/**
 * ListingDetailHeader Component
 * Displays breadcrumbs, title in Fraunces serif, location, verified badge, and status tags.
 */
export function ListingDetailHeader({ listing }: ListingDetailHeaderProps) {
  return (
    <section className="mb-6">
      {/* Top Navigation & Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0e6b57] hover:text-[#0b5a49] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Homes for rent</span>
        </Link>

        <div className="flex items-center gap-2 text-xs text-[#52625c]">
          <span>Dhaka</span>
          <span>/</span>
          <span className="font-medium text-[#14231f]">{listing.area}</span>
          <span>/</span>
          <span>{listing.propertyType}</span>
        </div>
      </div>

      {/* Title & Badges Bar */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <span className="text-xs font-semibold bg-[#efeadd] text-[#14231f] px-3 py-1 rounded-full">
              {listing.propertyType}
            </span>

            {listing.verified && (
              <Badge
                variant="verified"
                className="bg-[#0e6b57]/10 text-[#0e6b57] border border-[#0e6b57]/20 gap-1.5 px-3 py-1 font-semibold text-xs rounded-full"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0e6b57]" />
                <span>Verified by Rent_A_Basa</span>
              </Badge>
            )}

            {listing.rating && (
              <div className="flex items-center gap-1 text-xs font-semibold text-[#14231f] bg-white border border-[#efeadd] px-2.5 py-1 rounded-full shadow-2xs">
                <Star className="w-3.5 h-3.5 fill-[#e0a030] text-[#e0a030]" />
                <span>{listing.rating}</span>
              </div>
            )}
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-[#14231f] leading-tight mb-2">
            {listing.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-[#52625c]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="w-4 h-4 text-[#0e6b57]" />
              <span>{listing.location}</span>
            </span>

            {listing.availableFrom && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0e6b57]">
                <Calendar className="w-4 h-4" />
                <span>
                  Available from{" "}
                  {(() => {
                    const parsed = new Date(listing.availableFrom);
                    return Number.isNaN(parsed.getTime())
                      ? listing.availableFrom.slice(0, 10)
                      : parsed.toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Dhaka",
                        });
                  })()}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Tamper-Evident Ledger Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0e6b57]/5 border border-[#0e6b57]/15 text-xs text-[#0e6b57] font-medium self-start">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Blockchain-Ready Rental Record</span>
        </div>
      </div>
    </section>
  );
}
export default ListingDetailHeader;
