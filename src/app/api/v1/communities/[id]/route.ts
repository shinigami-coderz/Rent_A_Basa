/**
 * Rent_A_Basa - Single Community Details Endpoint
 * File: src/app/api/v1/communities/[id]/route.ts
 *
 * Description:
 *   Handles GET /api/v1/communities/[id] to fetch community overview and channels.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { getCommunityOverview } from "@/server/services/services.community";

/**
 * Handles GET /api/v1/communities/[id]
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: communityId } = await params;
    if (!communityId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Community ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const overview = await getCommunityOverview(communityId);

    return NextResponse.json(
      {
        success: true,
        data: overview,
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

    console.error("[GET /api/v1/communities/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve community details",
        },
      },
      { status: 500 }
    );
  }
}
