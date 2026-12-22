'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Listing } from '@/types';
import type { AuthUser } from '@/services/authService';
import { listingService } from '@/services/listingService';
import { agreementService } from '@/services/agreementService';

export interface ListingDetailSidebarProps {
  listing: Listing;
  currentUser?: AuthUser | null;
}

/**
 * ListingDetailSidebar Component
 * Sticky action sidebar card for drafting agreements, landlord inquiry, and trust assurances.
 */
export function ListingDetailSidebar({
  listing,
  currentUser,
}: ListingDetailSidebarProps) {
  const router = useRouter();
  const [showContact, setShowContact] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [hasOtherActiveTenancy, setHasOtherActiveTenancy] = useState(false);

  useEffect(() => {
    if (currentUser?.role !== 'tenant') {
      setHasOtherActiveTenancy(false);
      return;
    }
    let mounted = true;
    agreementService.getActiveTenantTenancy().then((active) => {
      if (!mounted) return;
      setHasOtherActiveTenancy(
        Boolean(active && active.propertyId !== listing.id)
      );
    });
    return () => {
      mounted = false;
    };
  }, [currentUser?.role, listing.id]);
  const deposit = listing.securityDeposit || listing.rent * 2;
  const landlordName = listing.landlordName || 'Mr. Karim Chowdhury';
  const landlordPhone = listing.landlordPhone || '+880 1711-XXXXXX';
  const landlordEmail = listing.landlordEmail || 'landlord@rentabasa.com';

  const isRented = listing.status === 'rented';
  const isOwnerLandlord =
    currentUser?.role === 'landlord' &&
    Boolean(listing.landlordId && listing.landlordId === currentUser.id);
  const isOtherLandlord =
    currentUser?.role === 'landlord' && !isOwnerLandlord;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <aside className="w-full lg:w-[380px] shrink-0">
      <div className="sticky top-24 bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-sm">
        {/* Price Header */}
        <div className="pb-5 border-b border-[#efeadd]">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-serif text-3xl sm:text-4xl font-bold text-[#14231f]">
                ৳ {listing.rent.toLocaleString()}
              </span>
              <span className="text-sm text-[#52625c] ml-1.5 font-medium">/ month</span>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                isRented
                  ? 'bg-[#fbe3da] text-[#9b3a1e] border-[#efc4b4]'
                  : 'bg-[#f6f3ec] text-[#0e6b57] border-[#efeadd]'
              }`}
            >
              {isRented ? 'Rented' : 'Available'}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-[#52625c]">
            <span>Security deposit</span>
            <span className="font-semibold text-[#14231f]">
              ৳ {deposit.toLocaleString()} (Refundable)
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="py-5 flex flex-col gap-3 border-b border-[#efeadd]">
          {/* Primary Action: Role & Availability Gated */}
          {isRented ? (
            <div className="w-full text-center px-5 py-3.5 rounded-full bg-[#efeadd] text-[#52625c] font-semibold text-sm">
              Already Rented · Agreement Locked
            </div>
          ) : isOtherLandlord || isAdmin ? (
            <div className="rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] px-4 py-3 text-xs text-[#52625c] text-center">
              {isOtherLandlord
                ? 'Landlord accounts cannot rent properties. Sign in with a Tenant account to draft a rental agreement.'
                : 'Administrator accounts cannot rent properties.'}
            </div>
          ) : hasOtherActiveTenancy ? (
            <div className="rounded-2xl bg-[#fbe3da]/70 border border-[#efc4b4] px-4 py-3.5 text-xs text-[#9b3a1e] text-center space-y-2">
              <p className="font-medium">
                You already have an active or signed tenancy. Complete move-out settlement on your current home before renting another property.
              </p>
              <Link
                href="/profile"
                className="inline-block font-semibold underline text-[#0e6b57]"
              >
                Go to Profile &amp; Settlement
              </Link>
            </div>
          ) : (
            <Link
              href={`/agreement?propertyId=${listing.id}`}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0e6b57] text-white font-semibold text-sm hover:bg-[#0b5a49] active:scale-98 transition-all shadow-xs"
            >
              <FileText className="w-4 h-4" />
              <span>
                {isOwnerLandlord ? 'Manage Property Agreement' : 'Draft Rental Agreement'}
              </span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          )}

          {/* Owner Landlord: Remove Unsigned Listing */}
          {isOwnerLandlord && !isRented && (
            <div className="pt-1">
              {!confirmRemove ? (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveError(null);
                    setConfirmRemove(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#efc4b4] text-[#9b3a1e] hover:bg-[#fbe3da]/60 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Listing</span>
                </button>
              ) : (
                <div className="rounded-2xl bg-[#fbe3da]/70 border border-[#efc4b4] p-3.5 space-y-2.5">
                  <p className="text-xs text-[#9b3a1e] font-medium">
                    Remove this listing? This is only allowed when no party has signed an agreement.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={async () => {
                        setRemoveError(null);
                        setIsRemoving(true);
                        try {
                          await listingService.deleteListing(listing.id);
                          router.push('/listings');
                          router.refresh();
                        } catch (err) {
                          setRemoveError(
                            err instanceof Error
                              ? err.message
                              : 'Failed to remove listing.'
                          );
                          setIsRemoving(false);
                        }
                      }}
                      className="flex-1 py-2 px-3 rounded-full bg-[#9b3a1e] text-white text-xs font-semibold hover:bg-[#7d2e17] disabled:opacity-60 cursor-pointer"
                    >
                      {isRemoving ? 'Removing...' : 'Confirm Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={() => setConfirmRemove(false)}
                      className="flex-1 py-2 px-3 rounded-full bg-white border border-[#e1dbc9] text-[#14231f] text-xs font-semibold hover:bg-[#f6f3ec] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {removeError && (
                <p className="text-xs text-[#9b3a1e] mt-2">{removeError}</p>
              )}
            </div>
          )}

          {/* Secondary Action: Contact Landlord */}
          <Button
            variant="outline"
            size="default"
            onClick={() => setShowContact(!showContact)}
            className="w-full rounded-full font-semibold text-sm py-3 h-auto border-[#e1dbc9] hover:bg-[#f6f3ec]"
          >
            <Phone className="w-4 h-4 mr-1 text-[#0e6b57]" />
            <span>{showContact ? 'Hide Landlord Contact' : 'Contact Landlord'}</span>
          </Button>

          {/* Expandable Contact Information */}
          {showContact && (
            <div className="p-3.5 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] text-xs flex flex-col gap-2 mt-1">
              {landlordPhone && !landlordPhone.includes('XXXX') && (
                <div className="flex items-center justify-between">
                  <span className="text-[#52625c] font-medium inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#0e6b57]" />
                    Direct Phone:
                  </span>
                  <a
                    href={`tel:${landlordPhone}`}
                    className="font-bold text-[#0e6b57] hover:underline"
                  >
                    {landlordPhone}
                  </a>
                </div>
              )}
              {landlordEmail && landlordEmail !== 'landlord@rentabasa.com' && (
                <div className="flex items-center justify-between">
                  <span className="text-[#52625c] font-medium inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#0e6b57]" />
                    Email:
                  </span>
                  <a
                    href={`mailto:${landlordEmail}`}
                    className="font-bold text-[#0e6b57] hover:underline"
                  >
                    {landlordEmail}
                  </a>
                </div>
              )}
              {(!landlordPhone || landlordPhone.includes('XXXX')) &&
                (!landlordEmail || landlordEmail === 'landlord@rentabasa.com') && (
                  <p className="text-[#52625c]">
                    Use &ldquo;Draft Rental Agreement&rdquo; above to initiate contact with the landlord.
                  </p>
                )}
              <p className="text-[11px] text-[#52625c] mt-1 border-t border-[#efeadd] pt-1">
                Please mention you discovered this listing on Rent_A_Basa.
              </p>
            </div>
          )}
        </div>

        {/* Host / Landlord Profile Strip */}
        <div className="py-5 border-b border-[#efeadd]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#0e6b57]/10 text-[#0e6b57] flex items-center justify-center font-bold text-base border border-[#0e6b57]/20">
              {landlordName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-bold text-[#14231f]">{landlordName}</h4>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0e6b57]" />
              </div>
              <p className="text-xs text-[#52625c] mt-0.5">Verified Property Landlord</p>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-4 text-xs text-[#52625c]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#0e6b57]" />
              <span>Responds in 2 hours</span>
            </span>
            <span className="flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#0e6b57]" />
              <span>Member since 2024</span>
            </span>
          </div>
        </div>

        {/* Trust Points */}
        <div className="pt-5 flex flex-col gap-2.5 text-xs text-[#52625c]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0e6b57] shrink-0" />
            <span>Standardized Bangladesh rental agreement templates</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0e6b57] shrink-0" />
            <span>Digital stamp duty compliant contract flow</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0e6b57] shrink-0" />
            <span>Tamper-evident blockchain anchored condition logs</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default ListingDetailSidebar;
