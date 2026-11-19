'use client';

import React from 'react';
import { Bed, Bath, Maximize2, Layers, Home, Compass } from 'lucide-react';
import { Listing } from '@/types';

export interface ListingDetailSpecsProps {
  listing: Listing;
}

/**
 * ListingDetailSpecs Component
 * Displays a clean grid of property specifications with icons and values.
 */
export function ListingDetailSpecs({ listing }: ListingDetailSpecsProps) {
  const specs = [
    {
      label: 'Bedrooms',
      value: `${listing.beds} Bedrooms`,
      sub: listing.beds === 1 ? 'Single Bedroom' : 'Master & Secondary',
      icon: Bed,
    },
    {
      label: 'Bathrooms',
      value: `${listing.baths} Bathrooms`,
      sub: listing.baths > 1 ? 'Attached & Common' : 'Attached Bath',
      icon: Bath,
    },
    {
      label: 'Total Area',
      value: `${listing.sqft.toLocaleString()} sqft`,
      sub: 'Super Built-up Area',
      icon: Maximize2,
    },
    {
      label: 'Floor / Unit',
      value: listing.floor || '4th Floor (Unit 4B)',
      sub: `Total ${listing.totalFloors || 7} Floors`,
      icon: Layers,
    },
    {
      label: 'Property Type',
      value: listing.propertyType,
      sub: 'Residential Unit',
      icon: Home,
    },
    {
      label: 'Balcony & Facing',
      value: `${listing.balconies || (listing.beds >= 3 ? 2 : 1)} Balconies`,
      sub: listing.facing || 'South-East Facing',
      icon: Compass,
    },
  ];

  return (
    <section className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#14231f] mb-5">
        Property Specifications
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {specs.map((spec, idx) => {
          const Icon = spec.icon;
          return (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 text-[#0e6b57] mb-2">
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#52625c]">
                  {spec.label}
                </span>
              </div>
              <div>
                <p className="text-base sm:text-lg font-bold text-[#14231f] leading-snug">
                  {spec.value}
                </p>
                <p className="text-xs text-[#52625c] mt-0.5">{spec.sub}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ListingDetailSpecs;
