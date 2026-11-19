'use client';

import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PropertyType } from '@/types';

export interface ActiveFilterChipsProps {
  activeFilterCount: number;
  locationFilter: string;
  onClearLocation: () => void;
  minRent: string;
  onClearMinRent: () => void;
  maxRent: string;
  onClearMaxRent: () => void;
  selectedType: PropertyType;
  onClearType: () => void;
  selectedBedrooms: string;
  onClearBedrooms: () => void;
  selectedBathrooms: string;
  onClearBathrooms: () => void;
  verifiedOnly: boolean;
  onClearVerifiedOnly: () => void;
  onResetAll: () => void;
}

export function ActiveFilterChips({
  activeFilterCount,
  locationFilter,
  onClearLocation,
  minRent,
  onClearMinRent,
  maxRent,
  onClearMaxRent,
  selectedType,
  onClearType,
  selectedBedrooms,
  onClearBedrooms,
  selectedBathrooms,
  onClearBathrooms,
  verifiedOnly,
  onClearVerifiedOnly,
  onResetAll,
}: ActiveFilterChipsProps) {
  if (activeFilterCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mb-6 -mt-2">
      <span className="text-[12px] font-semibold text-[#52625c] uppercase tracking-wider mr-1">
        Active filters:
      </span>
      {locationFilter.trim() && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>Location: {locationFilter}</span>
          <button
            type="button"
            aria-label="Remove location filter"
            onClick={onClearLocation}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {minRent && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>Min ৳{Number(minRent).toLocaleString()}</span>
          <button
            type="button"
            aria-label="Remove min rent filter"
            onClick={onClearMinRent}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {maxRent && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>Max ৳{Number(maxRent).toLocaleString()}</span>
          <button
            type="button"
            aria-label="Remove max rent filter"
            onClick={onClearMaxRent}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {selectedType !== 'Any' && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>Type: {selectedType}</span>
          <button
            type="button"
            aria-label="Remove property type filter"
            onClick={onClearType}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {selectedBedrooms !== 'Any' && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>{selectedBedrooms} Beds</span>
          <button
            type="button"
            aria-label="Remove bedrooms filter"
            onClick={onClearBedrooms}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {selectedBathrooms !== 'Any' && (
        <Badge
          variant="outline"
          className="bg-white border-[#e1dbc9] text-[#14231f] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full hover:border-[#0e6b57]"
        >
          <span>{selectedBathrooms} Baths</span>
          <button
            type="button"
            aria-label="Remove bathrooms filter"
            onClick={onClearBathrooms}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#52625c]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      {verifiedOnly && (
        <Badge
          variant="outline"
          className="bg-white border-[#0e6b57]/40 text-[#0e6b57] gap-1 pl-2.5 pr-1.5 py-1 text-xs rounded-full font-semibold"
        >
          <span>Verified only</span>
          <button
            type="button"
            aria-label="Remove verified only filter"
            onClick={onClearVerifiedOnly}
            className="w-4 h-4 rounded-full hover:bg-[#efeadd] inline-flex items-center justify-center border-0 cursor-pointer p-0 text-[#0e6b57]"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}
      <button
        type="button"
        onClick={onResetAll}
        className="text-[12px] text-[#0e6b57] font-semibold hover:underline bg-transparent border-0 cursor-pointer px-1 py-0.5"
      >
        Clear all
      </button>
    </div>
  );
}

export default ActiveFilterChips;
