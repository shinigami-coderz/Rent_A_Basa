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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Listing ID is required",
          },
        },
        { status: 400 }
      );
    }

    const listing = await getListingDetails(id);

    return NextResponse.json(
      {
        success: true,
        data: {
          listing,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: error.message,
          },
        },
        { status: 404 }
      );
    }

    console.error("[GET /api/v1/listings/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve listing details",
        },
      },
      { status: 500 }
    );
  }
}
