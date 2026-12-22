/**
 * Rent_A_Basa - Single Listing Endpoint
 * File: src/app/api/v1/listings/[id]/route.ts
 *
 * Endpoint: GET /api/v1/listings/[id]
 *
 * Retrieves comprehensive details for a specific listing, including attached photos
 * and author contact information.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  getListingDetails,
  removeUnsignedListing,
} from "@/server/services/services.listing";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiNotFound,
  apiInternalError,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Listing UUID is required");
    }

    const authUser = await authenticateRequest(req);
    const listing = await getListingDetails(id);

    // Hide non-active listings from public visitors and non-owners
    if (
      listing.status !== "active" &&
      authUser?.role !== "admin" &&
      authUser?.userId !== listing.author_id
    ) {
      return apiNotFound("Listing not found");
    }

    // Protect author contact PII from unauthenticated scrapers
    const safeListing =
      authUser && authUser.emailVerified
        ? listing
        : {
            ...listing,
            author_phone: undefined,
          };

    return NextResponse.json(
      {
        success: true,
        message: "Listing details retrieved successfully",
        data: {
          listing: safeListing,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(`Listing not found: ${error.message}`);
    }

    console.error("[GET /api/v1/listings/[id]] Error:", error);
    return apiInternalError(
      error,
      "Failed to retrieve listing details"
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to remove a listing");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Listing UUID is required");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    await removeUnsignedListing(authUser.userId, authUser.role, id, {
      ipAddress,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Listing removed successfully",
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (error.message?.includes("Cannot remove listing")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    console.error("[DELETE /api/v1/listings/[id]] Error:", error);
    return apiInternalError(error, "Failed to remove listing");
  }
}
