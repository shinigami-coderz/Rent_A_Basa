'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export interface ListingsSearchSortBarProps {
  filteredCount: number;
  startIndex: number;
  endIndex: number;
  verifiedOnly: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: 'newest' | 'rent-asc' | 'rent-desc';
  onSortChange: (sort: 'newest' | 'rent-asc' | 'rent-desc') => void;
}

export function ListingsSearchSortBar({
  filteredCount,
  startIndex,
  endIndex,
  verifiedOnly,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
}: ListingsSearchSortBarProps) {
  return (
    <section className="flex flex-wrap gap-4 items-center justify-between mb-8">
      {/* Result Count Subtitle */}
      <div className="flex items-center gap-2">
        <h2 className="text-[#14231f] font-semibold text-[18px]">
          Available Properties
        </h2>
        <span className="text-[#52625c] text-[15px]">
          {filteredCount === 0
            ? '(0 homes)'
            : `(${startIndex}–${endIndex} of ${filteredCount} ${
                filteredCount === 1 ? 'home' : 'homes'
              })`}
        </span>
        {verifiedOnly && (
          <Badge variant="verified" className="text-xs py-0.5 ml-1">
            Verified only
          </Badge>
        )}
      </div>

      {/* Search Box & Sort Controls */}
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        {/* Search Input Box */}
        <div className="relative flex-1 sm:w-[320px]">
          <Search className="w-4 h-4 text-[#52625c] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            aria-label="Search listings"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by area or keyword"
            className="text-[14px] pl-11 pr-5 py-3 h-11.5 rounded-full border-[#e1dbc9] bg-white shadow-2xs w-full"
          />
        </div>

        {/* Sort Dropdown */}
        <div className="relative">
          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as 'newest' | 'rent-asc' | 'rent-desc')
            }
            className="text-[14px] px-4 py-2.5 h-11.5 rounded-full border border-[#e1dbc9] bg-white text-[#14231f] focus:outline-none focus:border-[#0e6b57] cursor-pointer shadow-2xs font-medium"
          >
            <option value="newest">Newest first</option>
            <option value="rent-asc">Rent: low to high</option>
            <option value="rent-desc">Rent: high to low</option>
          </select>
        </div>
      </div>
    </section>
  );
}

export default ListingsSearchSortBar;
