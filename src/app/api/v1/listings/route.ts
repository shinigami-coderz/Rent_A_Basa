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
import {
  searchListings,
  publishListing,
} from "@/server/services/services.listing";
import { createListingSchema } from "@/server/validators/validators.listing";

/**
 * Handles GET /api/v1/listings
 * Searches, filters, and paginates property listings.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const queryFilters = {
      q: searchParams.get("q") || undefined,
      area: searchParams.get("area") || undefined,
      propertyType: (searchParams.get("propertyType") as any) || undefined,
      minRent: searchParams.get("minRent") || undefined,
      maxRent: searchParams.get("maxRent") || undefined,
      bedrooms: searchParams.get("bedrooms") || undefined,
      status: (searchParams.get("status") as any) || "active",
      page: searchParams.get("page") || 1,
      limit: searchParams.get("limit") || 12,
    };

    const results = await searchListings(queryFilters as any);

    return NextResponse.json(
      {
        success: true,
        data: results,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/listings] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BAD_REQUEST",
          message: error.message || "Failed to search listings",
        },
      },
      { status: 400 }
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to publish a listing",
          },
        },
        { status: 401 }
      );
    }

    // 2. Parse and validate JSON body
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body must be valid JSON",
          },
        },
        { status: 400 }
      );
    }

    const validationResult = createListingSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid listing details",
            details: validationResult.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    // 3. Extract IP for audit logging
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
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
        data: {
          listing: createdListing,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[POST /api/v1/listings] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to publish listing",
        },
      },
      { status: 500 }
    );
  }
}
