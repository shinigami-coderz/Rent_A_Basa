'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { PlaceCardSkeleton } from '@/components/ui/card-22';
import { ViewportCard } from '@/components/ViewportCard';
import { WheelPagination } from '@/components/ui/wheel-pagination';
import { Listing } from '@/types';

export interface ListingsGridProps {
  loading: boolean;
  isPageChanging: boolean;
  filteredListings: Listing[];
  paginatedListings: Listing[];
  totalPages: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  savedIds: Set<string>;
  onToggleSave: (id: string) => void;
}

export function ListingsGrid({
  loading,
  isPageChanging,
  filteredListings,
  paginatedListings,
  totalPages,
  currentPage,
  onPageChange,
  onResetFilters,
  savedIds,
  onToggleSave,
}: ListingsGridProps) {
  if (loading || isPageChanging) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6.5">
        {Array.from({ length: 9 }).map((_, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: (idx % 3) * 0.05 }}
            className="h-full"
          >
            <PlaceCardSkeleton />
          </motion.div>
        ))}
      </div>
    );
  }

  if (filteredListings.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white border border-[#e8e3d6] rounded-[28px] p-12 text-center shadow-xs"
      >
        <h3 className="font-serif text-[24px] font-semibold mb-2">
          No homes match your filters
        </h3>
        <p className="text-[#52625c] mb-6 max-w-md mx-auto text-[15px]">
          Try widening your price range, clearing some amenities, or clicking reset to browse all available Dhaka listings.
        </p>
        <Button variant="default" size="default" onClick={onResetFilters}>
          Reset all filters
        </Button>
      </motion.div>
    );
  }

  return (
    <>
      {/* Viewport-Aware Grid: 3 in a row, 3 in a column = 9 cards per page */}
      <div id="listings-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6.5">
        <AnimatePresence mode="popLayout">
          {paginatedListings.map((listing, idx) => (
            <ViewportCard
              key={listing.id}
              index={idx}
              id={listing.id}
              images={
                listing.images && listing.images.length > 0
                  ? listing.images
                  : listing.imageUrl
                  ? [listing.imageUrl]
                  : []
              }
              tags={listing.tags || [listing.propertyType, listing.area]}
              rating={listing.rating ?? 4.9}
              title={listing.title}
              location={listing.location}
              beds={listing.beds}
              baths={listing.baths}
              sqft={listing.sqft}
              pricePerMonth={listing.rent}
              isVerified={listing.verified}
              isSaved={savedIds.has(listing.id)}
              onToggleSave={onToggleSave}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Wheel Pagination (Scrollable wheel with 3D scaling) */}
      {totalPages > 1 && (
        <div className="mt-14 flex justify-center">
          <WheelPagination
            totalPages={totalPages}
            currentPage={currentPage}
            onChange={onPageChange}
          />
        </div>
      )}
    </>
  );
}

export default ListingsGrid;
