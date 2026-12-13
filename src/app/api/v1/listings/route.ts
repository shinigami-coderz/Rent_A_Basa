/**
 * Rent_A_Basa - Listings Collection Endpoint
 * File: src/app/api/v1/listings/route.ts
 *
 * Endpoints:
 *   GET  /api/v1/listings: Search and paginate active rental listings (public).
 *   POST /api/v1/listings: Create a new listing with photos (requires authentication).
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { findUserById } from "@/server/db/repositories/repositories.user";
import {
  searchListings,
  publishListing,
} from "@/server/services/services.listing";
import { createListingSchema } from "@/server/validators/validators.listing";
import {
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/listings
 * Searches, filters, and paginates property listings.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedStatus = searchParams.get("status");

    let statusFilter: "active" | "rented" | "paused" | "archived" = "active";
    if (requestedStatus && requestedStatus !== "active") {
      const authUser = await authenticateRequest(req);
      if (!authUser || authUser.role !== "admin") {
        return apiForbidden("Only administrators can query non-active property listings");
      }
      statusFilter = requestedStatus as any;
    }

    const queryFilters = {
      q: searchParams.get("q") || undefined,
      area: searchParams.get("area") || undefined,
      propertyType: (searchParams.get("propertyType") as any) || undefined,
      minRent: searchParams.get("minRent") || undefined,
      maxRent: searchParams.get("maxRent") || undefined,
      bedrooms: searchParams.get("bedrooms") || undefined,
      status: statusFilter,
      page: searchParams.get("page") || 1,
      limit: searchParams.get("limit") || 12,
    };

    const results = await searchListings(queryFilters as any);

    return NextResponse.json(
      {
        success: true,
        message: "Listings retrieved successfully",
        data: results,
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return apiValidationError(error, "Invalid listing query parameters");
    }
    console.error("[GET /api/v1/listings] Error:", error);
    return apiBadRequest(
      error.message || "Failed to search listings due to invalid query parameters",
      "BAD_REQUEST"
    );
  }
}

/**
 * Handles POST /api/v1/listings
 * Publishes a new property listing with attached photos.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to publish a property listing");
    }

    // 2. Enforce landlord role and NID verification requirement for listing creation
    const user = await findUserById(authUser.userId);
    if (!user || user.role !== "landlord") {
      return apiForbidden("Only landlords can create property listings.");
    }
    if (!user.nid_verified) {
      return apiForbidden(
        "National ID (NID) verification is required to create property listings. Please submit your NID for verification first."
      );
    }

    // 2. Parse and validate JSON body
    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validationResult = createListingSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(
        validationResult.error,
        "Listing creation validation failed",
        422
      );
    }

    // 3. Extract IP for audit logging
    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 4. Publish listing via domain service
    const createdListing = await publishListing(
      authUser.userId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Listing published successfully",
        data: {
          listing: createdListing,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(
        error,
        "Listing creation validation failed",
        422
      );
    }

    console.error("[POST /api/v1/listings] Error:", error);
    return apiInternalError(
      error,
      "Failed to publish listing due to an internal server error"
    );
  }
}
