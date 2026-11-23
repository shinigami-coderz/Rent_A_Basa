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
import { getListingDetails } from "@/server/services/services.listing";
import {
  apiBadRequest,
  apiNotFound,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return apiBadRequest("Listing ID is required");
    }

    const listing = await getListingDetails(id);

    return NextResponse.json(
      {
        success: true,
        message: "Listing details retrieved successfully",
        data: {
          listing,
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
