'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { PropertyType } from '@/types';

export interface ListingsFilterPanelProps {
  isExpanded: boolean;
  onToggleExpand: () => void;
  activeFilterCount: number;
  onResetFilters: () => void;
  locationFilter: string;
  onChangeLocation: (val: string) => void;
  minRent: string;
  onChangeMinRent: (val: string) => void;
  maxRent: string;
  onChangeMaxRent: (val: string) => void;
  selectedType: PropertyType;
  onChangeType: (type: PropertyType) => void;
  selectedBedrooms: string;
  onChangeBedrooms: (beds: string) => void;
  selectedBathrooms: string;
  onChangeBathrooms: (baths: string) => void;
  amenities: {
    lift: boolean;
    parking: boolean;
    generator: boolean;
    gasSupply: boolean;
    furnished: boolean;
  };
  onChangeAmenities: (key: 'lift' | 'parking' | 'generator' | 'gasSupply' | 'furnished', checked: boolean) => void;
  verifiedOnly: boolean;
  onChangeVerifiedOnly: (checked: boolean) => void;
}

export function ListingsFilterPanel({
  isExpanded,
  onToggleExpand,
  activeFilterCount,
  onResetFilters,
  locationFilter,
  onChangeLocation,
  minRent,
  onChangeMinRent,
  maxRent,
  onChangeMaxRent,
  selectedType,
  onChangeType,
  selectedBedrooms,
  onChangeBedrooms,
  selectedBathrooms,
  onChangeBathrooms,
  amenities,
  onChangeAmenities,
  verifiedOnly,
  onChangeVerifiedOnly,
}: ListingsFilterPanelProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8"
      aria-label="Filter parameters"
    >
      {/* Filter Header with Toggle & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#efeadd]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#0e6b57]/10 flex items-center justify-center text-[#0e6b57]">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-[20px] font-semibold text-[#14231f] leading-tight">
              Filters
            </h2>
            <p className="text-[12px] text-[#52625c]">
              Refine your search parameters across Dhaka neighborhoods
            </p>
          </div>
          {activeFilterCount > 0 && (
            <Badge variant="verified" className="ml-2 text-xs py-0.5 px-2 bg-[#0e6b57] text-white">
              {activeFilterCount} active
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[13px] text-[#0e6b57] font-semibold hover:underline bg-transparent border-0 cursor-pointer p-0 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset filters</span>
            </button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleExpand}
            className="rounded-full text-xs font-semibold gap-1.5 h-8 border-[#e1dbc9]"
          >
            <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>

      {/* Filter Form Controls (Collapsible with smooth animation) */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            {/* Row 1: Location, Rent Range, Property Type */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5 pb-5 border-b border-[#efeadd]">
              {/* Location Filter */}
              <div>
                <label
                  htmlFor="loc-filter"
                  className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2"
                >
                  Location / Neighborhood
                </label>
                <Input
                  id="loc-filter"
                  type="text"
                  value={locationFilter}
                  onChange={(e) => onChangeLocation(e.target.value)}
                  placeholder="e.g. Dhanmondi, Gulshan, Uttara"
                  className="w-full h-11 text-[14px] bg-[#faf8f5] border-[#e1dbc9]"
                />
              </div>

              {/* Monthly Rent Range */}
              <div>
                <label
                  htmlFor="min-rent-input"
                  className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2"
                >
                  Monthly Rent (৳)
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    id="min-rent-input"
                    type="number"
                    placeholder="Min ৳"
                    value={minRent}
                    onChange={(e) => onChangeMinRent(e.target.value)}
                    className="h-11 text-[14px] bg-[#faf8f5] border-[#e1dbc9]"
                  />
                  <span className="text-[#52625c] text-xs font-medium">to</span>
                  <Input
                    aria-label="Maximum monthly rent"
                    type="number"
                    placeholder="Max ৳"
                    value={maxRent}
                    onChange={(e) => onChangeMaxRent(e.target.value)}
                    className="h-11 text-[14px] bg-[#faf8f5] border-[#e1dbc9]"
                  />
                </div>
              </div>

              {/* Property Type Chips */}
              <div>
                <span className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2">
                  Property Type
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['Any', 'Flat', 'Room', 'Duplex', 'Sublet'] as PropertyType[]).map((type) => {
                    const isSelected = selectedType === type;
                    return (
                      <motion.button
                        key={type}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => onChangeType(type)}
                        className={`text-[12px] px-3 py-1.5 rounded-full font-medium cursor-pointer transition-colors ${
                          isSelected
                            ? 'border border-[#0e6b57] bg-[#0e6b57] text-white shadow-2xs'
                            : 'border border-[#e1dbc9] bg-[#faf8f5] text-[#14231f] hover:border-[#0e6b57]'
                        }`}
                      >
                        {type}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Row 2: Bedrooms, Bathrooms, Amenities, Verified Only */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-5 items-start">
              {/* Bedrooms */}
              <div className="md:col-span-3">
                <span className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2">
                  Bedrooms
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['Any', '1', '2', '3', '4+'].map((beds) => {
                    const isSelected = selectedBedrooms === beds;
                    return (
                      <motion.button
                        key={beds}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => onChangeBedrooms(beds)}
                        className={`text-[12px] px-3 py-1.5 rounded-full font-medium cursor-pointer transition-colors ${
                          isSelected
                            ? 'border border-[#0e6b57] bg-[#0e6b57] text-white shadow-2xs'
                            : 'border border-[#e1dbc9] bg-[#faf8f5] text-[#14231f] hover:border-[#0e6b57]'
                        }`}
                      >
                        {beds}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Bathrooms */}
              <div className="md:col-span-3">
                <span className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2">
                  Bathrooms
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['Any', '1', '2', '3+'].map((baths) => {
                    const isSelected = selectedBathrooms === baths;
                    return (
                      <motion.button
                        key={baths}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => onChangeBathrooms(baths)}
                        className={`text-[12px] px-3 py-1.5 rounded-full font-medium cursor-pointer transition-colors ${
                          isSelected
                            ? 'border border-[#0e6b57] bg-[#0e6b57] text-white shadow-2xs'
                            : 'border border-[#e1dbc9] bg-[#faf8f5] text-[#14231f] hover:border-[#0e6b57]'
                        }`}
                      >
                        {baths}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Amenities */}
              <div className="md:col-span-4">
                <span className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-[#52625c] mb-2">
                  Amenities
                </span>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {[
                    { key: 'lift', label: 'Lift' },
                    { key: 'parking', label: 'Parking' },
                    { key: 'generator', label: 'Generator' },
                    { key: 'gasSupply', label: 'Gas' },
                    { key: 'furnished', label: 'Furnished' },
                  ].map(({ key, label }) => (
                    <Checkbox
                      key={key}
                      id={`amenity-${key}`}
                      label={label}
                      checked={amenities[key as keyof typeof amenities]}
                      onChange={(e) =>
                        onChangeAmenities(key as keyof typeof amenities, e.target.checked)
                      }
                      className="text-xs"
                    />
                  ))}
                </div>
              </div>

              {/* Verified Checkbox */}
              <div className="md:col-span-2 pt-1 md:pt-6">
                <Checkbox
                  id="verified-only"
                  label="Verified only"
                  sublabel="Admin reviewed"
                  checked={verifiedOnly}
                  onChange={(e) => onChangeVerifiedOnly(e.target.checked)}
                  className="text-xs"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

export default ListingsFilterPanel;
