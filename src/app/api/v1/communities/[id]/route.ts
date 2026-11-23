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
import {
  apiBadRequest,
  apiInternalError,
  apiNotFound,
} from "@/server/lib/lib.response";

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
      return apiBadRequest("Community ID parameter is required");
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
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/communities/[id]] Error:", error);
    return apiInternalError(error, "Failed to retrieve community details");
  }
}
