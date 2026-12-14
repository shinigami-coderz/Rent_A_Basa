'use client';

import { useState, useEffect, useMemo } from 'react';
import { Navbar, Footer } from '@/components/layout';
import {
  ListingsHeroHeader,
  ListingsFilterPanel,
  ListingsSearchSortBar,
  ActiveFilterChips,
  ListingsGrid,
  CreateListingDialog,
} from '@/components/listings';

import { listingService } from '@/services/listingService';
import { authService, type NidVerificationStatus } from '@/services/authService';
import { mockListings } from '@/data/mockData';
import { Listing, PropertyType } from '@/types';

export default function ListingsPage() {
  // Master state retrieved via Service Layer
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const [isCreateListingOpen, setIsCreateListingOpen] = useState(false);
  const [isLandlord, setIsLandlord] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [listingScope, setListingScope] = useState<'all' | 'mine'>('all');
  const [nidVerified, setNidVerified] = useState(false);
  const [nidStatus, setNidStatus] = useState<NidVerificationStatus>('unverified');

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'rent-asc' | 'rent-desc'>('newest');
  const [locationFilter, setLocationFilter] = useState('');
  const [minRent, setMinRent] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [selectedType, setSelectedType] = useState<PropertyType>('Any');
  const [selectedBedrooms, setSelectedBedrooms] = useState<string>('Any');
  const [selectedBathrooms, setSelectedBathrooms] = useState<string>('Any');
  const [amenities, setAmenities] = useState({
    lift: false,
    parking: false,
    generator: false,
    gasSupply: false,
    furnished: false,
  });
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Pagination State: 3 cards in a row and 3 in a column = 9 items per page
  const ITEMS_PER_PAGE = 9;
  const [currentPage, setCurrentPage] = useState(1);
  const [isPageChanging, setIsPageChanging] = useState(false);

  // Fetch initial listing data, saved IDs, and current user role
  useEffect(() => {
    let isMounted = true;
    try {
      const storedSaved = localStorage.getItem('rent_a_basa_saved_listings');
      if (storedSaved) {
        const parsed = JSON.parse(storedSaved) as string[];
        if (Array.isArray(parsed)) setSavedIds(new Set(parsed));
      }
    } catch {
      // Ignore storage errors
    }
    listingService.getListings().then((data) => {
      if (isMounted) {
        setListings(data);
        setLoading(false);
      }
    });
    authService
      .getCurrentUser()
      .then(async (user) => {
        if (isMounted && user?.role === 'landlord') {
          setIsLandlord(true);
          setCurrentUserId(user.id);
          const status = await authService.getVerificationStatus();
          if (isMounted && status) {
            setNidVerified(Boolean(status.nidVerified));
            setNidStatus(status.nidVerificationStatus);
          }
        }
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, []);

  // Pagination change with smooth skeleton feedback and auto-scroll
  const handlePageChange = (newPage: number) => {
    setIsPageChanging(true);
    setCurrentPage(newPage);
    const gridElement = document.getElementById('listings-grid');
    if (gridElement) {
      gridElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      setIsPageChanging(false);
    }, 280);
  };

  // Reset all filters to default state
  const handleResetFilters = () => {
    setSearchQuery('');
    setSortBy('newest');
    setLocationFilter('');
    setMinRent('');
    setMaxRent('');
    setSelectedType('Any');
    setSelectedBedrooms('Any');
    setSelectedBathrooms('Any');
    setAmenities({
      lift: false,
      parking: false,
      generator: false,
      gasSupply: false,
      furnished: false,
    });
    setVerifiedOnly(false);
    setCurrentPage(1);
  };

  // Toggle favorite / saved listing (persisted to localStorage)
  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        localStorage.setItem(
          'rent_a_basa_saved_listings',
          JSON.stringify(Array.from(next))
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Check active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (locationFilter.trim()) count++;
    if (minRent) count++;
    if (maxRent) count++;
    if (selectedType !== 'Any') count++;
    if (selectedBedrooms !== 'Any') count++;
    if (selectedBathrooms !== 'Any') count++;
    if (amenities.lift) count++;
    if (amenities.parking) count++;
    if (amenities.generator) count++;
    if (amenities.gasSupply) count++;
    if (amenities.furnished) count++;
    if (verifiedOnly) count++;
    return count;
  }, [
    locationFilter,
    minRent,
    maxRent,
    selectedType,
    selectedBedrooms,
    selectedBathrooms,
    amenities,
    verifiedOnly,
    listingScope,
    currentUserId,
  ]);

  // Client-side computation with memoization for snappy instant responses
  const filteredListings = useMemo(() => {
    return listings
      .filter((item) => {
        if (listingScope === 'mine' && currentUserId && item.landlordId !== currentUserId) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchLocation = item.location.toLowerCase().includes(q);
          const matchArea = item.area.toLowerCase().includes(q);
          if (!matchTitle && !matchLocation && !matchArea) return false;
        }

        if (locationFilter.trim()) {
          const loc = locationFilter.toLowerCase();
          if (!item.location.toLowerCase().includes(loc) && !item.area.toLowerCase().includes(loc)) {
            return false;
          }
        }

        if (minRent) {
          const min = Number(minRent);
          if (!isNaN(min) && item.rent < min) return false;
        }

        if (maxRent) {
          const max = Number(maxRent);
          if (!isNaN(max) && item.rent > max) return false;
        }

        if (selectedType !== 'Any' && item.propertyType !== selectedType) {
          return false;
        }

        if (selectedBedrooms !== 'Any') {
          if (selectedBedrooms === '4+') {
            if (item.beds < 4) return false;
          } else {
            if (item.beds !== Number(selectedBedrooms)) return false;
          }
        }

        if (selectedBathrooms !== 'Any') {
          if (selectedBathrooms === '3+') {
            if (item.baths < 3) return false;
          } else {
            if (item.baths !== Number(selectedBathrooms)) return false;
          }
        }

        if (amenities.lift && !item.amenities.lift) return false;
        if (amenities.parking && !item.amenities.parking) return false;
        if (amenities.generator && !item.amenities.generator) return false;
        if (amenities.gasSupply && !item.amenities.gasSupply) return false;
        if (amenities.furnished && !item.amenities.furnished) return false;

        if (verifiedOnly && !item.verified) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rent-asc') return a.rent - b.rent;
        if (sortBy === 'rent-desc') return b.rent - a.rent;
        return 0;
      });
  }, [
    listings,
    searchQuery,
    sortBy,
    locationFilter,
    minRent,
    maxRent,
    selectedType,
    selectedBedrooms,
    selectedBathrooms,
    amenities,
    verifiedOnly,
    listingScope,
    currentUserId,
  ]);

  // Total pages calculation (9 items per page: 3 columns x 3 rows)
  const totalPages = Math.max(1, Math.ceil(filteredListings.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  // Current page listings slice (always 3 in a row and 3 in a column = 9 items max per page)
  const paginatedListings = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredListings.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredListings, safeCurrentPage]);

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      {/* High-priority browser preload for above-the-fold images to avoid delay on window reload */}
      {listings.slice(0, 3).map((item) => {
        const url = item.images?.[0] || item.imageUrl;
        if (!url) return null;
        return (
            <link
              key={`preload-${item.id}`}
              rel="preload"
              as="image"
              href={url}
              fetchPriority="high"
            />
        );
      })}

      <Navbar authAction="signIn" />

      {/* Main Container */}
      <main className="max-w-310 w-full mx-auto px-6 sm:px-10 pt-8 pb-24 flex flex-col flex-1">
        {/* Modular Hero Header */}
        <ListingsHeroHeader
          onOpenCreateListing={
            isLandlord ? () => setIsCreateListingOpen(true) : undefined
          }
        />

        {/* Landlord Listing Scope Switcher */}
        {isLandlord && (
          <div className="flex items-center gap-2 mb-6 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setListingScope('all');
                setCurrentPage(1);
              }}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                listingScope === 'all'
                  ? 'bg-[#14231f] text-[#f6f3ec]'
                  : 'bg-white border border-[#e8e3d6] text-[#14231f] hover:bg-[#efeadd]'
              }`}
            >
              All Listings ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setListingScope('mine');
                setCurrentPage(1);
              }}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                listingScope === 'mine'
                  ? 'bg-[#0e6b57] text-white'
                  : 'bg-white border border-[#e8e3d6] text-[#14231f] hover:bg-[#efeadd]'
              }`}
            >
              My Listings (
              {currentUserId
                ? listings.filter((l) => l.landlordId === currentUserId).length
                : 0}
              )
            </button>
          </div>
        )}

        {/* Modular Top Filter Panel (Above search box) */}
        <ListingsFilterPanel
          isExpanded={isFilterExpanded}
          onToggleExpand={() => setIsFilterExpanded(!isFilterExpanded)}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          locationFilter={locationFilter}
          onChangeLocation={setLocationFilter}
          minRent={minRent}
          onChangeMinRent={setMinRent}
          maxRent={maxRent}
          onChangeMaxRent={setMaxRent}
          selectedType={selectedType}
          onChangeType={setSelectedType}
          selectedBedrooms={selectedBedrooms}
          onChangeBedrooms={setSelectedBedrooms}
          selectedBathrooms={selectedBathrooms}
          onChangeBathrooms={setSelectedBathrooms}
          amenities={amenities}
          onChangeAmenities={(key, checked) =>
            setAmenities((prev) => ({ ...prev, [key]: checked }))
          }
          verifiedOnly={verifiedOnly}
          onChangeVerifiedOnly={setVerifiedOnly}
        />

        {/* Modular Search Box & Sort Controls Bar */}
        <ListingsSearchSortBar
          filteredCount={filteredListings.length}
          startIndex={(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}
          endIndex={Math.min(safeCurrentPage * ITEMS_PER_PAGE, filteredListings.length)}
          verifiedOnly={verifiedOnly}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />

        {/* Modular Active Filter Dismissal Chips */}
        <ActiveFilterChips
          activeFilterCount={activeFilterCount}
          locationFilter={locationFilter}
          onClearLocation={() => setLocationFilter('')}
          minRent={minRent}
          onClearMinRent={() => setMinRent('')}
          maxRent={maxRent}
          onClearMaxRent={() => setMaxRent('')}
          selectedType={selectedType}
          onClearType={() => setSelectedType('Any')}
          selectedBedrooms={selectedBedrooms}
          onClearBedrooms={() => setSelectedBedrooms('Any')}
          selectedBathrooms={selectedBathrooms}
          onClearBathrooms={() => setSelectedBathrooms('Any')}
          verifiedOnly={verifiedOnly}
          onClearVerifiedOnly={() => setVerifiedOnly(false)}
          onResetAll={handleResetFilters}
        />

        {/* Modular 3x3 Grid, Skeletons, and Wheel Pagination */}
        <ListingsGrid
          loading={loading}
          isPageChanging={isPageChanging}
          filteredListings={filteredListings}
          paginatedListings={paginatedListings}
          totalPages={totalPages}
          currentPage={safeCurrentPage}
          onPageChange={handlePageChange}
          onResetFilters={handleResetFilters}
          savedIds={savedIds}
          onToggleSave={toggleSave}
        />
      </main>

      {isLandlord && (
        <CreateListingDialog
          isOpen={isCreateListingOpen}
          nidVerified={nidVerified}
          nidStatus={nidStatus}
          onClose={() => setIsCreateListingOpen(false)}
          onCreated={(created) => setListings((prev) => [created, ...prev])}
        />
      )}

      <Footer />
    </div>
  );
}
