/**
 * Rent_A_Basa - Listing Domain Services
 * File: src/server/services/services.listing.ts
 *
 * Description:
 *   Domain service managing rental listings and search workflows.
 *   Enforces input validation, ownership authorization, audit logging,
 *   and photo metadata verification.
 *
 * Follows naming convention: foldername.filename.extension
 */

import {
  createListing,
  findListingById,
  findListings,
  updateListingStatus,
  hasSignedAgreementForListing,
  deleteUnsignedListing,
} from "../db/repositories/repositories.listing";
import { findUserById, recordAuditLog } from "../db/repositories/repositories.user";
import { ensureCommunityForListing } from "../db/repositories/repositories.community";
import {
  CreateListingInput,
  createListingSchema,
  ListingFilterInput,
  listingFilterSchema,
} from "../validators/validators.listing";
import { ListingStatus, ListingWithPhotos } from "../types/types.listing";

/**
 * Publishes a new rental listing and records an audit log entry.
 *
 * @param userId - ID of the creating user
 * @param input - Validated listing details and photos
 * @param auditContext - IP and user agent for audit logging
 * @returns The newly created ListingWithPhotos
 */
export async function publishListing(
  userId: string,
  input: CreateListingInput,
  auditContext?: { ipAddress?: string; userAgent?: string }
): Promise<ListingWithPhotos> {
  const author = await findUserById(userId);
  if (!author || author.role !== "landlord") {
    throw new Error("Unauthorized: Only landlords can create property listings");
  }
  if (!author.nid_verified) {
    throw new Error("Unauthorized: National ID (NID) verification is required to create property listings");
  }

  // Validate input schema
  const validated = createListingSchema.parse(input);

  const { photos, ...listingData } = validated;

  // Persist listing and photos atomically via repository
  const created = await createListing(
    {
      ...listingData,
      authorId: userId,
    },
    photos
  );

  // Commit audit trail for listing creation
  await recordAuditLog({
    userId,
    action: "LISTING_CREATED",
    entityType: "listing",
    entityId: created.id,
    payload: {
      title: created.title,
      propertyType: created.property_type,
      area: created.area,
      monthlyRentBdt: created.monthly_rent_bdt,
      photoCount: photos.length,
    },
    ipAddress: auditContext?.ipAddress,
  });

  // Ensure a dedicated apartment community exists for this listing with the landlord enrolled
  await ensureCommunityForListing({
    listingId: created.id,
    name: created.title,
    address: created.address,
    area: created.area,
    landlordId: userId,
  });

  return created;
}

/**
 * Retrieves a listing by ID.
 *
 * @param id - UUID of the listing
 * @returns ListingWithPhotos
 * @throws Error if listing not found
 */
export async function getListingDetails(id: string): Promise<ListingWithPhotos> {
  const listing = await findListingById(id);
  if (!listing) {
    throw new Error(`Listing with ID '${id}' not found`);
  }
  return listing;
}

/**
 * Searches and paginates listings using filter parameters.
 *
 * @param rawFilters - Query parameters from HTTP request
 * @returns Paginated listings list with total count
 */
export async function searchListings(rawFilters: ListingFilterInput) {
  const validatedFilters = listingFilterSchema.parse(rawFilters);
  return findListings(validatedFilters);
}

/**
 * Changes a listing's lifecycle status (e.g. active, rented, paused).
 *
 * @param userId - Requesting user ID (must be the original author)
 * @param listingId - Target listing UUID
 * @param status - Target status
 * @param auditContext - IP for audit logging
 * @returns Updated DbListing
 */
export async function changeListingStatus(
  userId: string,
  listingId: string,
  status: ListingStatus,
  auditContext?: { ipAddress?: string }
) {
  // Retrieve existing listing to verify ownership
  const existing = await findListingById(listingId);
  if (!existing) {
    throw new Error(`Listing with ID '${listingId}' not found`);
  }

  if (existing.author_id !== userId) {
    throw new Error("Unauthorized: Only the listing author can update its status");
  }

  const updated = await updateListingStatus(listingId, userId, status);
  if (!updated) {
    throw new Error("Failed to update listing status");
  }

  // Audit log mutation
  await recordAuditLog({
    userId,
    action: "LISTING_STATUS_UPDATED",
    entityType: "listing",
    entityId: listingId,
    payload: {
      previousStatus: existing.status,
      newStatus: status,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Removes a listing only if no agreement for it has been signed by any party.
 */
export async function removeUnsignedListing(
  userId: string,
  userRole: string,
  listingId: string,
  auditContext?: { ipAddress?: string }
): Promise<void> {
  const existing = await findListingById(listingId);
  if (!existing) {
    throw new Error(`Listing with ID '${listingId}' not found`);
  }

  if (existing.author_id !== userId && userRole !== "admin") {
    throw new Error("Unauthorized: Only the listing landlord can remove this listing");
  }

  if (existing.status === "rented") {
    throw new Error(
      "Cannot remove listing: this property is currently rented under a signed agreement."
    );
  }

  const hasSigned = await hasSignedAgreementForListing(listingId);
  if (hasSigned) {
    throw new Error(
      "Cannot remove listing: an agreement for this property has already been signed by a party."
    );
  }

  const deleted = await deleteUnsignedListing(listingId);
  if (!deleted) {
    throw new Error("Failed to remove listing");
  }

  await recordAuditLog({
    userId,
    action: "LISTING_REMOVED",
    entityType: "listing",
    entityId: listingId,
    payload: {
      title: existing.title,
      previousStatus: existing.status,
    },
    ipAddress: auditContext?.ipAddress,
  });
}
