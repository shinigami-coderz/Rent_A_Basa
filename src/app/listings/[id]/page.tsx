'use client';

// design-gap: Listing detail screen designed in Rent_A_Basa brand language per docs/09-UI-DESIGN-SPEC.md §4

import React, { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';
import { Navbar, Footer } from '@/components/layout';
import {
  ListingDetailHeader,
  ListingDetailGallery,
  ListingDetailSpecs,
  ListingDetailAbout,
  ListingDetailAmenities,
  ListingDetailFinancials,
  ListingDetailSidebar,
  ListingDetailSkeleton,
} from '@/components/listings';
import { listingService } from '@/services/listingService';
import { authService, type AuthUser } from '@/services/authService';
import { Listing } from '@/types';

interface ListingPageProps {
  params: Promise<{ id: string }>;
}

export default function ListingViewPage({ params }: ListingPageProps) {
  const resolvedParams = use(params);
  const { id } = resolvedParams;

  const [listing, setListing] = useState<Listing | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchListing() {
      setLoading(true);
      const [data, user] = await Promise.all([
        listingService.getListingById(id),
        authService.getCurrentUser().catch(() => null),
      ]);
      if (isMounted) {
        setListing(data);
        setCurrentUser(user);
        setIsSaved(Boolean(data?.saved));
        setLoading(false);
      }
    }
    fetchListing();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleToggleSave = () => {
    setIsSaved((prev) => !prev);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signIn" />
        <main className="max-w-310 w-full mx-auto px-6 sm:px-10 pt-8 pb-24 flex-1">
          <ListingDetailSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signIn" />
        <main className="max-w-310 w-full mx-auto px-6 sm:px-10 pt-20 pb-28 flex flex-col items-center justify-center text-center flex-1">
          <div className="w-16 h-16 rounded-full bg-[#efeadd] flex items-center justify-center text-[#52625c] mb-4">
            <Home className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#14231f] mb-2">
            Property Not Found
          </h1>
          <p className="text-sm text-[#52625c] max-w-md mb-6">
            The rental property you are looking for does not exist or may have been unlisted by the landlord.
          </p>
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0e6b57] text-white text-sm font-semibold hover:bg-[#0b5a49] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse All Listings</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      <Navbar authAction="signIn" />

      {/* Main Detail Container */}
      <main className="max-w-310 w-full mx-auto px-6 sm:px-10 pt-8 pb-24 flex-1">
        {/* Header Breadcrumbs & Title */}
        <ListingDetailHeader listing={listing} />

        {/* Gallery Showcase */}
        <ListingDetailGallery
          images={listing.images}
          title={listing.title}
          isSaved={isSaved}
          onToggleSave={handleToggleSave}
        />

        {/* 2-Column Content Grid: Left Details + Right Sticky Sidebar */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Column (Specs, About, Amenities, Financials) */}
          <div className="flex-1 w-full min-w-0">
            <ListingDetailSpecs listing={listing} />
            <ListingDetailAbout listing={listing} />
            <ListingDetailAmenities amenities={listing.amenities} />
            <ListingDetailFinancials listing={listing} />
          </div>

          {/* Right Sticky Column (Action Sidebar & Host Profile) */}
          <ListingDetailSidebar listing={listing} currentUser={currentUser} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
